import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const reader = await readFile(new URL('../../../reading.js', import.meta.url), 'utf8');
const transport = reader.slice(reader.indexOf('  var GDRIVE_MANIFEST_FIELDS='), reader.indexOf('  /* Original PDFs and Word drafts'));
const legacy = 'carrel-library.json';
const manifest = ids => JSON.stringify({ chapters: ids.map(id => ({ id })), deleted: {}, merged: {}, categoryOrder: [], categoryOrderUpdatedAt: 0 });
const digest = value => createHash('sha256').update(value).digest('hex');
const md5 = value => createHash('md5').update(value).digest('hex');

class Drive {
  files = new Map();
  calls = [];
  pageSize = 1000;

  add(name, text) {
    const file = { name, id: 'file-' + (this.files.size + 1), revisions: [] };
    this.files.set(file.id, file);
    return this.write(file, text);
  }

  write(file, text) {
    file.revisions.push(text);
    file.version = String(file.revisions.length);
    file.headRevisionId = 'r' + file.version;
    file.sha256Checksum = digest(text);
    file.md5Checksum = md5(text);
    return file;
  }

  metadata(file) {
    const { id, name, version, headRevisionId, sha256Checksum, md5Checksum } = file;
    return { id, name, version, headRevisionId, sha256Checksum, md5Checksum };
  }

  fetch = async (url, options = {}) => {
    const path = new URL(url);
    const [, fileId, suffix, revisionId] = path.pathname.split('/files')[1].split('/');
    const method = options.method || 'GET';
    const file = this.files.get(fileId);
    this.calls.push([method, file?.name, suffix, revisionId]);
    const forcedError = await this.beforeRequest?.({ method, file, suffix, revisionId, path });
    if (forcedError) return new Response('', { status: forcedError });
    if (method === 'POST') {
      const [, metadata, text] = options.body.match(/charset=UTF-8\r\n\r\n([^\r]+)\r\n--[^\r]+\r\nContent-Type: application\/json\r\n\r\n([^\r]+)\r\n--/);
      return Response.json(this.metadata(this.add(JSON.parse(metadata).name, text)));
    }
    if (method === 'PATCH') return Response.json(this.metadata(this.write(file, options.body)));
    if (!fileId) {
      const files = [...this.files.values()].filter(f => !path.searchParams.get('q').includes('name =') || f.name === legacy || f.name.startsWith('phloem-library-recovery-'));
      const start = Number(path.searchParams.get('pageToken') || 0);
      const next = start + this.pageSize;
      return Response.json({ files: files.slice(start, next).map(f => this.metadata(f)), ...(next < files.length ? { nextPageToken: String(next) } : {}) });
    }
    if (!file) return new Response('', { status: 404 });
    if (suffix === 'revisions' && revisionId) return new Response(file.revisions[Number(revisionId.slice(1)) - 1]);
    if (suffix === 'revisions') return Response.json({ revisions: file.revisions.map((text, i) => ({ id: 'r' + (i + 1), md5Checksum: md5(text) })) });
    if (path.searchParams.get('alt') === 'media') return new Response(file.revisions.at(-1));
    return Response.json(this.metadata(file));
  };
}

function client(drive, ids, storage = new Map(), persist = () => true) {
  const state = { chapters: ids.map(id => ({ id })), deleted: {}, merged: {}, categoryOrder: [], categoryOrderUpdatedAt: 0 };
  const context = vm.createContext({
    state, fetch: drive.fetch, crypto: webcrypto, TextEncoder, AbortController, setTimeout, clearTimeout,
    GDRIVE_FILE: legacy, gdriveQuietUntil: 0, tabMaySync: () => true, persist,
    renderShelf() {}, updateReviewBadge() {}, async repairDuplicateStorage() {},
    chaptersForSync: async () => state.chapters,
    mergeState(incoming) {
      let changed = false;
      for (const entry of incoming.chapters) {
        if (!state.chapters.some(ch => ch.id === entry.id)) { state.chapters.push(entry); changed = true; }
      }
      state.chapters.sort((a, b) => a.id.localeCompare(b.id));
      return changed;
    },
    localStorage: {
      getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k)
    }
  });
  vm.runInContext(transport, context);
  return { sync: () => context.gdriveMergeLibrary('synthetic'), state, storage };
}

function idsOf(file) { return JSON.parse(file.revisions.at(-1)).chapters.map(ch => ch.id).sort(); }

test('simultaneous first devices converge and an old client can read each shared manifest', async () => {
  const drive = new Drive();
  const a = client(drive, ['a']), b = client(drive, ['b']);
  await Promise.all([a.sync(), b.sync()]);
  await a.sync();
  await b.sync();
  const files = [...drive.files.values()];
  assert.equal(files.filter(f => f.name.startsWith('phloem-library-recovery-')).length, 2);
  for (const file of files.filter(f => f.name === legacy)) assert.deepEqual(idsOf(file), ['a', 'b']);
  assert.ok(files.some(f => f.name === legacy));
  assert.deepEqual(a.state.chapters.map(ch => ch.id), ['a', 'b']);
  assert.deepEqual(b.state.chapters.map(ch => ch.id), ['a', 'b']);
  drive.calls = [];
  await a.sync();
  assert.equal(drive.calls.filter(([method]) => method !== 'GET').length, 0);
});

test('duplicates across multiple pages are merged and remain usable by older builds', async () => {
  const drive = new Drive();
  drive.pageSize = 1;
  const first = drive.add(legacy, manifest(['a']));
  drive.add('pdf-unrelated.pdf', 'not a manifest');
  const second = drive.add(legacy, manifest(['b']));
  await client(drive, ['c']).sync();
  assert.deepEqual(idsOf(first), ['a', 'b', 'c']);
  assert.deepEqual(idsOf(second), ['a', 'b', 'c']);
});

test('a media response that races the listing is retried before any incompatible write', async () => {
  const drive = new Drive();
  const file = drive.add(legacy, manifest(['a']));
  let raced = false;
  drive.beforeRequest = ({ file: requestFile, path }) => {
    if (!raced && requestFile === file && path.searchParams.get('alt') === 'media') {
      raced = true;
      drive.write(file, manifest(['a', 'other']));
    }
  };
  await client(drive, ['local']).sync();
  assert.deepEqual(idsOf(file), ['a', 'local', 'other']);
  assert.equal(file.revisions.length, 3);
});

test('a legacy edit between metadata check and PATCH is recovered and republished', async () => {
  const drive = new Drive();
  const file = drive.add(legacy, manifest(['a']));
  let raced = false;
  drive.beforeRequest = ({ method, file: requestFile }) => {
    if (!raced && method === 'PATCH' && requestFile === file) {
      raced = true;
      drive.write(file, manifest(['a', 'legacy-edit']));
    }
  };
  await client(drive, ['mine']).sync();
  assert.deepEqual(idsOf(file), ['a', 'legacy-edit', 'mine']);
  assert.ok(drive.calls.some(([, , suffix, revision]) => suffix === 'revisions' && revision === 'r2'));
});

test('precondition failures retry three times and keep the independent recovery copy', async () => {
  const drive = new Drive();
  const file = drive.add(legacy, manifest(['old']));
  drive.beforeRequest = ({ method, file: requestFile }) => method === 'PATCH' && requestFile === file ? 412 : undefined;
  await assert.rejects(client(drive, ['new']).sync(), /412/);
  assert.equal(drive.calls.filter(([method, name]) => method === 'PATCH' && name === legacy).length, 3);
  assert.deepEqual(idsOf(file), ['old']);
  assert.deepEqual(idsOf([...drive.files.values()].find(f => f.name !== legacy)), ['new', 'old']);
});

test('a missing intervening revision stays pending across a restart without another overwrite', async () => {
  const drive = new Drive();
  const file = drive.add(legacy, manifest(['a']));
  const device = client(drive, ['mine']);
  let raced = false;
  drive.beforeRequest = ({ method, file: requestFile, suffix, revisionId }) => {
    if (!raced && method === 'PATCH' && requestFile === file) {
      raced = true;
      drive.write(file, manifest(['a', 'legacy-edit']));
    }
    if (suffix === 'revisions' && revisionId === 'r2') return 403;
  };
  await assert.rejects(device.sync());
  assert.ok(device.storage.has('readingRoom.drivePendingWrite.v1.' + file.id));
  const before = file.revisions.length;
  await assert.rejects(client(drive, ['mine', 'new-local-edit'], device.storage).sync(), /backed up separately/);
  assert.ok([...drive.files.values()].filter(f => f.name !== legacy).some(f => idsOf(f).includes('new-local-edit')));
  assert.equal(file.revisions.length, before);
  drive.beforeRequest = null;
  await client(drive, ['mine'], device.storage).sync();
  assert.deepEqual(idsOf(file), ['a', 'legacy-edit', 'mine', 'new-local-edit']);
});


test('restart after a lost write response merges the competing head on a single version advance', async () => {
  const drive = new Drive();
  const shared = drive.add(legacy, manifest(['base']));
  const first = client(drive, ['mine']);
  drive.beforeRequest = ({ method, file }) => {
    if (method === 'PATCH' && file === shared) {
      drive.write(shared, manifest(['base', 'other']));
      throw new Error('Connection lost');
    }
  };
  await assert.rejects(first.sync(), /Connection lost/);
  assert.equal(shared.version, '2');
  assert.ok(first.storage.has('readingRoom.drivePendingWrite.v1.' + shared.id));
  drive.beforeRequest = null;
  await client(drive, [], first.storage).sync();
  assert.deepEqual(idsOf(shared), ['base', 'mine', 'other']);
  assert.equal(first.storage.has('readingRoom.drivePendingWrite.v1.' + shared.id), false);
});

test('legacy revision already merged through a recovery file needs no revision download', async () => {
  const drive = new Drive();
  const shared = drive.add(legacy, manifest(['base']));
  const peer = drive.add('phloem-library-recovery-' + 'a'.repeat(32) + '.json', manifest(['peer']));
  let raced = false;
  drive.beforeRequest = ({ method, file, suffix, revisionId }) => {
    if (!raced && method === 'PATCH' && file === shared) {
      raced = true;
      drive.write(shared, peer.revisions.at(-1));
    }
    if (suffix === 'revisions' && revisionId) return 403;
  };
  await client(drive, ['mine']).sync();
  assert.deepEqual(idsOf(shared), ['base', 'mine', 'peer']);
  assert.equal(drive.calls.filter(([, , suffix, id]) => suffix === 'revisions' && id).length, 0);
});

test('local storage failures keep the merge pending before any cloud publication', async () => {
  const drive = new Drive();
  const shared = drive.add(legacy, manifest(['remote']));
  let writable = false;
  const device = client(drive, ['mine'], new Map(), () => writable);
  await assert.rejects(device.sync(), /could not be saved on this device/);
  await assert.rejects(device.sync(), /could not be saved on this device/);
  assert.equal(drive.calls.filter(([method]) => method !== 'GET').length, 0);
  writable = true;
  await device.sync();
  assert.deepEqual(idsOf(shared), ['mine', 'remote']);
});
