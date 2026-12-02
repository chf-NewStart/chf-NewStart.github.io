import { createHash } from 'node:crypto';
import { copyFile, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
export const defaultRepoRoot = path.resolve(path.dirname(scriptPath), '../../..');

// Explicit allowlist: never copy the portfolio, research library, or demo media.
// DOCX parsing lives in reading.js and uses the browser's DecompressionStream.
// The OCR invocation is English + LSTM; both SIMD and non-SIMD cores embed WASM.
export const readerFiles = Object.freeze([
  'reading.js', 'reading-ink.js', 'reading-stickies.js', 'reading-keeps.js', 'reading-excerpts.js', 'reading-excerpts-view.js', 'reading-lists.js', 'reading-lists-view.js', 'reading-shelves.js', 'reading-voice.js', 'reading-workspace.js', 'reading-workspace-viewport.js', 'reading-workspace-view.js', 'reading-workspace-pdf.js', 'reading-workspace.css', 'reading-folds.js', 'reading-pdf-projection.js', 'reading-fold-view.js', 'reading-fold.css', 'reading.css', 'carrel.webmanifest', 'LICENSE',
  'fonts/dm-sans-var-latin.woff2', 'fonts/houfu-hand.woff2',
  'assets/phloem-guide/phloem-field-guide.pdf',
  'favicon_io/phloem-favicon.ico',
  'favicon_io/phloem-book-vine-clean-180.png',
  'favicon_io/phloem-book-vine-clean-192.png',
  'favicon_io/phloem-book-vine-clean-512.png',
  'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.compat.js',
  'vendor/pdfjs/pdf.worker.min.js', 'vendor/pdf-lib/pdf-lib.min.js',
  'vendor/tesseract/tesseract.min.js', 'vendor/tesseract/worker.min.js',
  'vendor/tesseract/tesseract-core-lstm.wasm.js',
  'vendor/tesseract/tesseract-core-simd-lstm.wasm.js',
  'vendor/tesseract/eng.traineddata.gz',
]);
const sampleFolder = 'assets/phloem-sample';
export const nativeFiles = Object.freeze(['environment.js', 'ipad.css', 'ipad.js']);

function replaceOnce(source, expression, replacement, label, sourceName = 'reading.html') {
  const matches = [...source.matchAll(new RegExp(expression.source, 'g'))];
  if (matches.length !== 1) {
    throw new Error(`Unrecognized ${sourceName}: expected exactly one ${label}, found ${matches.length}. Review the native bundle transform.`);
  }
  return source.replace(expression, replacement);
}

export function nativeHtml(source, platform = 'ipad') {
  let html = replaceOnce(source, /<head>/, '<head>\n  <script src="/native/environment.js"></script>', 'head opening');
  html = replaceOnce(html, /<\/head>/, '  <link rel="stylesheet" href="/native/ipad.css">\n</head>', 'head closing');
  if (platform === 'mac') {
    html = replaceOnce(html, /<\/head>/, '  <link rel="stylesheet" href="/native/mac.css">\n</head>', 'Mac reader stylesheet');
  } else {
    html = replaceOnce(html, / *<button [^>]*id="openSamplePaper"[^>]*>[^<]*<\/button>\n/, '', 'desktop sample paper button');
  }
  // The app has no pinch to undo a page zoom (Capacitor turns it off), so nothing may zoom the page:
  // not a double tap, not a focused field with small type. The reader's own pinch is its own code.
  html = replaceOnce(html, /(<meta name="viewport" content="width=device-width, initial-scale=1), /, '$1, maximum-scale=1, ', 'viewport tag');
  html = replaceOnce(html,
    /if\(!\('serviceWorker' in navigator\)\|\|location\.protocol==='file:'\)return;/,
    "if(window.PHLOEM_NATIVE||!('serviceWorker' in navigator)||location.protocol==='file:')return;",
    'service-worker registration guard');
  html = replaceOnce(html, /<script src="\/reading\.js\?v=\d+" defer><\/script>/,
    '$&\n<script src="/native/ipad.js" defer></script>', 'deferred reader script');
  const registrations = html.match(/navigator\.serviceWorker\.register\(/g) || [];
  if (registrations.length !== 1) throw new Error('Unrecognized service-worker registration count; review the native HTML transform.');
  return html;
}

// GitHub sync has no native credential store, so it stays off in the app. Google
// Drive runs only once ipad.js confirms the native Google sign-in plugin is set up
// (PHLOEM_GOOGLE_DRIVE); until then a Drive record left in this webview by an
// earlier prototype cannot start a sync. Never erase user storage.
export function nativeReaderJs(source) {
  let js = replaceOnce(source,
    /try \{ syncCfg = JSON\.parse\(localStorage\.getItem\(SYNC_KEY\)\); \} catch\(e\)\{\}/,
    'try { if(!window.PHLOEM_NATIVE)syncCfg = JSON.parse(localStorage.getItem(SYNC_KEY)); } catch(e){}',
    'GitHub sync startup load', 'reading.js');
  js = replaceOnce(js, /function gdriveOn\(\)\{return !!\(gdriveCfg&&gdriveCfg\.on\);\}/,
    'function gdriveOn(){return (!window.PHLOEM_NATIVE||!!window.PHLOEM_GOOGLE_DRIVE)&&!!(gdriveCfg&&gdriveCfg.on);}',
    'Drive enabled check', 'reading.js');
  return js;
}

function cleanAssetUrl(value, base = '/') {
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return null;
  return decodeURIComponent(new URL(value, `https://bundle.invalid${base}`).pathname).slice(1);
}

// Audit local executable/style/font/manifest references, including lazy imports.
// Anchor links and social-card metadata are navigation, not bundled resources.
export function localRuntimeReferences(html, css, js, manifest, worker) {
  const references = new Set();
  const add = (url, base) => { const item = cleanAssetUrl(url, base); if (item) references.add(item); };
  for (const match of html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["'][^>]*>/gi)) add(match[1]);
  for (const match of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)) add(match[1]);
  for (const match of js.matchAll(/["'](\/(?:vendor|assets|fonts|favicon_io)\/[^"']+)["']/g)) {
    if (!/^\/vendor\/tesseract\/?$/.test(match[1])) add(match[1]);
  }
  for (const icon of manifest.icons || []) add(icon.src);
  for (const match of worker.matchAll(/import\(["']([^"']+)["']\)/g)) add(match[1], '/vendor/pdfjs/pdf.worker.compat.js');
  return [...references].sort();
}

async function requiredFile(root, relative) {
  const resolved = path.join(root, relative);
  let stat;
  try { stat = await lstat(resolved); }
  catch (error) { throw new Error(`Missing required iPad bundle asset: ${relative}`, { cause: error }); }
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Bundle asset must be a regular file: ${relative}`);
  return { source: resolved, destination: relative, size: stat.size };
}

async function extraLicenseFiles(repoRoot) {
  const base = 'apps/ipad/licenses';
  try { await lstat(path.join(repoRoot, base)); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const entries = [];
  async function visit(relative) {
    for (const item of await readdir(path.join(repoRoot, relative), { withFileTypes: true })) {
      const child = path.posix.join(relative, item.name);
      if (item.isDirectory()) await visit(child);
      else {
        const entry = await requiredFile(repoRoot, child);
        entry.destination = `licenses/${child.slice(base.length + 1)}`;
        entries.push(entry);
      }
    }
  }
  await visit(base);
  return entries.sort((a, b) => a.destination.localeCompare(b.destination));
}

/* The app's own version, read from the Xcode project, so the bundled reader can tell the
   App Store's current version apart from the one installed. */
export async function appVersion(repoRoot = defaultRepoRoot) {
  try {
    const project = await readFile(path.join(repoRoot, 'apps/ipad/ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
    const version = (project.match(/MARKETING_VERSION = ([^;]+);/) || [])[1];
    const build = (project.match(/CURRENT_PROJECT_VERSION = ([^;]+);/) || [])[1];
    return version ? { version: version.trim(), build: String(build || '').trim() } : null;
  } catch {
    return null;
  }
}

export async function buildWeb({ repoRoot = defaultRepoRoot, outDir = path.join(repoRoot, 'apps/ipad/www'), platform = 'ipad' } = {}) {
  repoRoot = path.resolve(repoRoot);
  outDir = path.resolve(outDir);
  if (outDir === repoRoot || repoRoot.startsWith(outDir + path.sep) || outDir === path.parse(outDir).root) {
    throw new Error('The web bundle output must not replace the source repository or its parent.');
  }
  const sourceHtml = await readFile(path.join(repoRoot, 'reading.html'), 'utf8');
  const html = nativeHtml(sourceHtml, platform);
  const entries = await Promise.all(readerFiles.map(relative => requiredFile(repoRoot, relative)));
  for (const name of nativeFiles) {
    const entry = await requiredFile(repoRoot, `apps/ipad/native/${name}`);
    entry.destination = `native/${name}`;
    entries.push(entry);
  }
  if (platform === 'mac') {
    const style = await requiredFile(repoRoot, 'apps/mac/reader.css');
    entries.push({ ...style, destination: 'native/mac.css' });
    for (const file of ['Lee-et-al-2020-tomato-detection.pdf', 'CREDIT.txt']) {
      entries.push(await requiredFile(repoRoot, sampleFolder + '/' + file));
    }
  }
  const licenses = await extraLicenseFiles(repoRoot);
  entries.push(...licenses);
  // Keep the companion paths advertised in the upstream minified JS headers.
  for (const name of ['tesseract.min.js.LICENSE.txt', 'worker.min.js.LICENSE.txt']) {
    const notice = licenses.find(entry => entry.destination === `licenses/${name}`);
    if (notice) entries.push({ ...notice, destination: `vendor/tesseract/${name}` });
  }
  const [css, js, manifest, worker] = await Promise.all([
    readFile(path.join(repoRoot, 'reading.css'), 'utf8'),
    readFile(path.join(repoRoot, 'reading.js'), 'utf8'),
    readFile(path.join(repoRoot, 'carrel.webmanifest'), 'utf8').then(JSON.parse),
    readFile(path.join(repoRoot, 'vendor/pdfjs/pdf.worker.compat.js'), 'utf8'),
  ]);
  const bundledJs = nativeReaderJs(js);
  const selected = new Set(entries.map(entry => entry.destination));
  const missing = localRuntimeReferences(html, css, js, manifest, worker).filter(item => !selected.has(item));
  if (missing.length) throw new Error(`Reader dependencies are outside the reviewed bundle allowlist: ${missing.join(', ')}. Review and add actual reader assets explicitly.`);

  await mkdir(path.dirname(outDir), { recursive: true });
  const staging = await mkdtemp(path.join(path.dirname(outDir), '.phloem-www-'));
  try {
    const inventory = [];
    for (const entry of entries) {
      const destination = path.join(staging, entry.destination);
      await mkdir(path.dirname(destination), { recursive: true });
      if (entry.destination === 'reading.js') await writeFile(destination, bundledJs);
      else await copyFile(entry.source, destination);
      const bytes = await readFile(destination);
      inventory.push({ path: entry.destination, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    await writeFile(path.join(staging, 'index.html'), html);
    await writeFile(path.join(staging, 'reading.html'), html);
    const report = {
      format: 1,
      entrypoint: 'index.html',
      sourceHtmlSha256: createHash('sha256').update(sourceHtml).digest('hex'),
      sourceReaderJsSha256: createHash('sha256').update(js).digest('hex'),
      serviceWorker: 'disabled in the native HTML only',
      cloudRoutes: 'Native bundle disables saved GitHub/Drive sync. Optional iCloud sync uses the registered CloudKit bridge and the user private database. Optional AI requests use the registered native Keychain and network bridge after explicit provider consent.',
      storage: 'Reader state stays in app-local web storage first. Optional iCloud sync merges library snapshots and transfers original documents through CloudKit assets.',
      app: await appVersion(repoRoot),
      files: inventory.sort((a, b) => a.path.localeCompare(b.path)),
      thirdPartyNotices: entries.some(entry => entry.destination.startsWith('licenses/')) ? 'See licenses/; review dependency licensing before distribution.' : 'Upstream vendored third-party notices are incomplete. Restore and review those notices before distribution.',
    };
    await writeFile(path.join(staging, 'bundle-manifest.json'), JSON.stringify(report, null, 2) + '\n');
    // Validation above happens before replacing the previously working bundle.
    await rm(outDir, { recursive: true, force: true });
    await rename(staging, outDir);
    return { outDir, copiedFiles: entries.length, bytes: inventory.reduce((sum, entry) => sum + entry.bytes, 0), report };
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  buildWeb().then(result => {
    console.log(`Bundled Phloem for iPad: ${result.copiedFiles} assets (${(result.bytes / 1024 / 1024).toFixed(1)} MiB) → ${result.outDir}`);
  }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
