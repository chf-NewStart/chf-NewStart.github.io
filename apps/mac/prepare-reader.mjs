import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildWeb } from '../ipad/scripts/build-web.mjs';

const generated = new URL('./generated/', import.meta.url);
const folder = new URL('public/', generated);
await mkdir(generated, { recursive: true });
const { report } = await buildWeb({ outDir: fileURLToPath(folder), platform: 'mac' });
const config = JSON.parse(await readFile(new URL('../ipad/capacitor.config.json', import.meta.url), 'utf8'));
config.packageClassList = ['CAPBrowserPlugin'];
await writeFile(new URL('capacitor.config.json', generated), JSON.stringify(config));
const project = await readFile(new URL('./Phloem.xcodeproj/project.pbxproj', import.meta.url), 'utf8');
const setting = (name) => {
  const match = project.match(new RegExp(name + '\\s*=\\s*([^;]+);'));
  if (!match) throw new Error('Missing Xcode build setting ' + name);
  return match[1].trim().replaceAll('"', '');
};
report.app = { version: setting('MARKETING_VERSION'), build: setting('CURRENT_PROJECT_VERSION'), platform: 'macOS' };
await writeFile(new URL('bundle-manifest.json', folder), JSON.stringify(report, null, 2) + '\n');
