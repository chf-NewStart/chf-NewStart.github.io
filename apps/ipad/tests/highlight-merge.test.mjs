import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const reader = readFileSync(new URL('../../../reading.js', import.meta.url), 'utf8');
function between(first, after) {
  const start = reader.indexOf(first);
  const end = reader.indexOf(after, start + first.length);
  assert.ok(start >= 0 && end > start, 'missing reader source: ' + first);
  return reader.slice(start, end);
}

// Exercise the reader's save, erase, undo and sync paths. The two VMs have
// independent clocks and share only a serialized copy of their library.
const source = [
  between('  var typedNoteWriter;', '  function mergeTags('),
  between('  function normalizedPassage(', '  function reopenExistingHighlight('),
  between('  function savePendingHighlight(', '  function commitPendingHighlight('),
  between("  byId('selectionNote').oninput=", "  byId('selectionNote').onfocus="),
  between('  function highlightListFor(', '  function refreshHighlightViews('),
  between('  function removeHighlight(', '  function pdfHighlightAtPoint('),
  between('  function applyHighlightAction(', '  function undoHighlight('),
  between('  function recolorHighlight(', "  document.querySelectorAll('[data-card-color]')"),
  between('  function mergeState(inc)', '  var syncDecryptBlocked')
].join('\n');

const clone = value => JSON.parse(JSON.stringify(value));
const emptyPaper = () => ({
  id: 'fixture', kind: 'pdf', updatedAt: 1, highlights: {}, textHighlights: [],
  readerHighlights: [], notes: {}, pageNotes: {}, readerNotes: {}
});
const region = x => [{ x, y: 0.2, w: 0.12, h: 0.02 }];

function device(id, clock, initial = emptyPaper()) {
  const state = { chapters: [clone(initial)] };
  const paper = () => state.chapters[0];
  const noop = () => false;
  const actions = [];
  const controls = new Map();
  const ctx = vm.createContext({
    state, currentId: null, now: () => ++clock, uid: prefix => prefix + id + (++clock),
    window: {}, normalize: ch => ch, find: key => state.chapters.find(ch => ch.id === key),
    mergePdfInk: noop, newerPdfPosition: noop, mergeStampedFields: noop, reviewStateStamp: () => 0,
    migrateReviewWorkspaceLabels: noop, duplicateGroups: () => [], mergeDerivedInto: noop,
    derivedData: noop, saveDerivedSoon: noop, touch: ch => { ch.updatedAt = ++clock; },
    clearTimeout: noop, highlightCommitTimer: 0, activeCardRef: null, selectionAnchor: null,
    recordHighlightAction: action => actions.push(action), renderPdfHighlights: noop,
    renderText: noop, clearPendingSelection: noop, renderNoteIndex: noop, refreshHighlightViews: noop,
    showReaderToast: noop, openHighlightCard: noop,
    byId(key) {
      if (!controls.has(key)) controls.set(key, {});
      return controls.get(key);
    },
    ensureSelectionNoteTarget: () => ctx.selectionNoteTarget,
    touchTyping: ch => { ch.updatedAt = ++clock; },
    refreshSelectionNoteThread: noop, placeSelectionCard: noop
  });
  vm.runInContext(source, ctx);
  ctx.typedNoteWriter = id;
  return {
    paper, ctx, actions,
    add(selection, color = 'yellow', note = '') {
      ctx.currentId = paper().id;
      ctx.pendingSelection = selection;
      ctx.highlightColor = color;
      return ctx.savePendingHighlight(note, false).item;
    },
    annotate(ref, value) {
      ctx.currentId = paper().id;
      ctx.selectionNoteTarget = { ...ref, item:ctx.findHighlightRecord(ref) };
      const input = controls.get('selectionNote');
      input.value = value;
      input.oninput();
    },
    sync(remote) {
      // The library is open during this sync.
      ctx.currentId = null;
      ctx.mergeState({ chapters: [clone(remote)] });
      return clone(paper());
    }
  };
}

test('offline highlights of different passages on the same PDF page and notes on different pages survive either sync order', () => {
  const original = emptyPaper();
  original.pageTexts = ['In the sample, the sample was repeated.'];
  const phone = device('phone', 100, original), mac = device('mac', 200, original);
  // Repeated text can appear in two different places on one page.
  const phrase = 'the sample';
  const left = phone.add({kind:'pdf', page:1, text:phrase, rects:region(0.1)}, 'yellow', 'Phone comment');
  const right = mac.add({kind:'pdf', page:1, text:phrase, rects:region(0.6)}, 'blue', 'Mac comment');
  phone.ctx.writeTypedNote(phone.paper(), 'pageNotes', '1', 'Note on the first page');
  mac.ctx.writeTypedNote(mac.paper(), 'pageNotes', '2', 'Note on the second page');
  const a = clone(phone.paper()), b = clone(mac.paper());
  const merged = phone.sync(b);
  assert.deepEqual(mac.sync(a).highlights, merged.highlights);
  const marks = merged.highlights['1'];
  assert.equal(marks.length, 2);
  for (const [original, x, color, note] of [[left, 0.1, 'yellow', 'Phone comment'], [right, 0.6, 'blue', 'Mac comment']]) {
    const mark = marks.find(h => h.id === original.id);
    assert.deepEqual(mark.rects, region(x));
    assert.equal(mark.color, color);
    assert.equal(mark.note, note);
  }
  assert.deepEqual(merged.pageNotes, { 1: 'Note on the first page', 2: 'Note on the second page' });
  const reopened = device('another-launch', 500, merged);
  for (const old of [b, a, merged]) assert.deepEqual(reopened.sync(old).highlights, merged.highlights);
});

test('a color change and a comment on an existing highlight both survive an offline edit', () => {
  const original = emptyPaper();
  original.highlights['2'] = [{id:'old-id', text:'Evidence', rects:region(0.35), at:4, color:'yellow', note:'Initial'}];
  const ref = {kind:'pdf', page:'2', id:'old-id'};
  const phone = device('phone', 100, original), mac = device('mac', 200, original);
  phone.ctx.currentId = original.id;
  assert.equal(phone.ctx.recolorHighlight(ref, 'green'), true);
  mac.annotate(ref, 'Follow up on the methods.');
  const first = clone(phone.paper()), second = clone(mac.paper());
  const merged = phone.sync(second).highlights;
  assert.deepEqual(mac.sync(first).highlights, merged);
  assert.equal(merged['2'].length, 1);
  assert.equal(merged['2'][0].id, ref.id);
  assert.equal(merged['2'][0].color, 'green');
  assert.equal(merged['2'][0].note, 'Follow up on the methods.');
  mac.annotate(ref, '');
  assert.equal(mac.sync(second).highlights['2'][0].note || '', '');
});

test('legacy highlights without identifiers acquire stable identities and replay only once', () => {
  const left = emptyPaper(), right = emptyPaper();
  const legacyMark = {text:'Repeated phrase', rects:region(0.1), color:'green'};
  left.highlights['4'] = [legacyMark];
  right.highlights['4'] = [clone(legacyMark), {...legacyMark, rects:region(0.8)}];
  const mac = device('mac', 100, left);
  const combined = mac.sync(right).highlights;
  assert.equal(combined['4'].length, 2);
  const ids = combined['4'].map(mark => mark.id);
  assert.ok(ids.every(Boolean));
  assert.notEqual(ids[0], ids[1]);
  assert.deepEqual(device('phone', 200, right).sync(left).highlights, combined);
  assert.deepEqual(mac.sync(right).highlights, combined);
});

test('the same PDF text selection at different zoom levels keeps one mark and both comments', () => {
  const devices = [device('phone', 100), device('mac', 200), device('ipad', 300)];
  const selection = {kind:'pdf', page:1, text:'sample', sourceStart:15, sourceEnd:21};
  const comments = ['Check the methods.', 'Compare the controls.', 'Read the appendix.'];
  const colors = ['yellow', 'green', 'blue'];
  const offline = devices.map((client, i) => {
    client.add({...selection, rects:region(0.1 + i * 0.02)}, colors[i], comments[i]);
    return clone(client.paper());
  });
  let expected;
  for (const order of [[0, 2, 1], [2, 1, 0], [1, 0, 2]]) {
    const client = device('reopened', 500, offline[order[0]]);
    for (const i of [...order.slice(1), ...order]) client.sync(offline[i]);
    const marks = client.paper().highlights['1'];
    assert.equal(marks.length, 1);
    for (const comment of comments) assert.equal(marks[0].note.split(comment).length, 2);
    assert.equal(marks[0].color, 'blue');
    if (expected) assert.deepEqual(clone(marks), expected);
    else expected = clone(marks);
  }
});

test('reader and text highlights retain separate paragraph anchors and both sets of independent selections', () => {
  const phone = device('phone', 100), mac = device('mac', 200);
  for (const kind of ['text','reader']) {
    phone.add({kind, para:2, start:1, end:7, text:'sample'});
    mac.add({kind, para:2, start:31, end:37, text:'sample'}, 'green');
  }
  const combined = phone.sync(mac.paper());
  for (const key of ['textHighlights','readerHighlights']) {
    assert.deepEqual(combined[key].map(mark => [mark.para, mark.start, mark.end]).sort((a,b)=>a[1]-b[1]),
      [[2,1,7],[2,31,37]]);
  }
});

test('remove, undo and redo an old PDF mark, including after a stale device syncs again', () => {
  const original = emptyPaper();
  const mark = {id:'h-old', text:'Existing passage', at:5, color:'yellow', rects:region(0.2), note:'Existing annotation'};
  original.highlights['3'] = [mark];
  const phone = device('phone', 100, original), mac = device('mac', 200, original);
  phone.ctx.currentId = original.id;
  assert.equal(phone.ctx.removeHighlight('pdf', '3', mark.id), true);
  const erased = clone(phone.paper());
  mac.add({kind:'pdf', page:3, text:'A second passage', rects:region(0.7)});
  const combined = phone.sync(mac.paper());
  assert.deepEqual(combined.highlights['3'].map(h=>h.text), ['A second passage']);
  phone.ctx.currentId = original.id;
  phone.ctx.applyHighlightAction(phone.actions[0], true);
  const restored = phone.sync(erased).highlights['3'].find(h=>h.id===mark.id);
  assert.ok(restored);
  assert.equal(restored.note, 'Existing annotation');
  assert.deepEqual(restored.rects, mark.rects);
  const beforeRedo = clone(phone.paper());
  phone.ctx.currentId = original.id;
  phone.ctx.applyHighlightAction(phone.actions[0], false);
  for (const remote of [original, beforeRedo]) {
    assert.deepEqual(phone.sync(remote).highlights['3'].map(h=>h.text), ['A second passage']);
  }
});
