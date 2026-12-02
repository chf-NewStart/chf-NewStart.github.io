import { createHash } from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const md5 = value => createHash('md5').update(value).digest('hex');

export class Drive {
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
      const files = [...this.files.values()].filter(f => !path.searchParams.get('q').includes('name =') || f.name === 'carrel-library.json' || f.name.startsWith('phloem-library-recovery-'));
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
