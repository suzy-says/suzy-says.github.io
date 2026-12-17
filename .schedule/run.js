// Made by Games Site Builder (desktop). Applies scheduled steps that are due — do not edit.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process');
const dir = '.schedule';
if (fs.existsSync(path.join(dir, 'PAUSED'))) { console.log('schedule paused'); process.exit(0); }
const now = Math.floor(Date.now() / 1000);
const steps = fs.readdirSync(dir).filter(f => /^\d{10}-\d+\.bin$/.test(f)).sort();
const due = steps.filter(f => parseInt(f.slice(0, 10), 10) <= now);
console.log(steps.length + ' step(s) in the queue, ' + due.length + ' due');
if (!due.length) process.exit(0);
const key = Buffer.from(process.env.SCHEDULE_KEY || '', 'base64');
if (key.length !== 32) { console.error('SCHEDULE_KEY secret is missing — press Reconnect in the builder'); process.exit(1); }
function safe(p) {
  if (typeof p !== 'string' || !p || p.startsWith('/') || p.includes('..') || p.includes('\\') || /^\.(github|schedule|git)\//.test(p)) throw new Error('bad path ' + p);
  return p;
}
const names = [];
for (const f of due) {
  const b = fs.readFileSync(path.join(dir, f));
  if (b.slice(0, 4).toString() !== 'GSB1') throw new Error('unknown format ' + f);
  const nonce = b.slice(4, 16), tag = b.slice(b.length - 16), ct = b.slice(16, b.length - 16);
  const d = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  d.setAuthTag(tag);
  const step = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(ct), d.final()])).toString('utf8'));
  for (const p of step.remove || []) { try { fs.unlinkSync(safe(p)); } catch (e) {} }
  for (const [p, b64] of Object.entries(step.files || {})) {
    safe(p);
    fs.mkdirSync(path.dirname(p) || '.', { recursive: true });
    fs.writeFileSync(p, Buffer.from(b64, 'base64'));
  }
  fs.unlinkSync(path.join(dir, f));
  for (const g of step.label || []) names.push(g.name || g.slug);
}
const sh = (c) => cp.execSync(c, { stdio: 'inherit' });
sh('git config user.name "Scheduled publish"');
sh('git config user.email "41898282+github-actions[bot]@users.noreply.github.com"');
sh('git add -A');
const msg = ('Scheduled: ' + names.join(', ')).slice(0, 200).replace(/"/g, "'");
sh('git commit -m "' + msg + '"');
sh('git push origin HEAD');
// ask Pages to rebuild right away (normally it does so on its own)
fetch('https://api.github.com/repos/' + process.env.REPO + '/pages/builds', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json' } })
  .then(r => console.log('pages build: HTTP ' + r.status)).catch(() => {});
