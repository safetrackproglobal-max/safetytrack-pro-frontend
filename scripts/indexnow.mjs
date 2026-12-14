// IndexNow: tell Bing (and the other IndexNow engines) about every URL in the sitemap after a deploy.
// The key file public/<key>.txt is served at the site root (IndexNow keys are public by design).
// usage: node scripts/indexnow.mjs            (reads build/sitemap.xml, falls back to public/sitemap.xml)
import fs from 'fs';
import path from 'path';

const HOST = 'www.safetrackproglobal.com';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const keyFile = fs.readdirSync(path.join(root, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error('No IndexNow key file in public/'); process.exit(1); }
const key = fs.readFileSync(path.join(root, 'public', keyFile), 'utf8').trim();
const smPath = [path.join(root, 'build', 'sitemap.xml'), path.join(root, 'public', 'sitemap.xml')].find((p) => fs.existsSync(p));
const urls = [...fs.readFileSync(smPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.includes(HOST));
const live = await fetch(`https://${HOST}/${keyFile}`).then((r) => r.text()).catch(() => '');
if (live.trim() !== key) { console.error(`The key file is not live yet at https://${HOST}/${keyFile}: deploy first.`); process.exit(1); }
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList: urls.slice(0, 10000) }),
});
console.log(`IndexNow: sent ${urls.length} URLs -> HTTP ${r.status} ${r.status === 200 || r.status === 202 ? '(accepted)' : await r.text()}`);
