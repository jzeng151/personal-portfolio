// Publish the site, not the repository (tests, design studies, local settings).
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const cache = path.join(root, '.wrangler');
const site = path.join(cache, 'site');

fs.mkdirSync(cache, {recursive: true});
if (fs.lstatSync(cache).isSymbolicLink()) throw new Error('Expected a local .wrangler directory');
fs.rmSync(site, {recursive: true, force: true});
fs.mkdirSync(site);

function publicAsset(source) {
  const name = path.basename(source);
  if (name.startsWith('.') || name === 'node_modules') return false;
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink()) throw new Error(`Unexpected link: ${source}`);
  return stat.isDirectory() || (stat.isFile() && (
    /\.(html|css|js|webp|png|svg|woff2|webm|pdf)$/.test(name) ||
    ['OFLs.txt', 'THREE-LICENSE.txt', '_redirects'].includes(name)
  ));
}

for (const entry of ['index.html', 'classic.html', '_redirects', 'assets', 'css', 'js', 'explore', 'worlds']) {
  fs.cpSync(path.join(root, entry), path.join(site, entry), {recursive: true, filter: publicAsset});
}
