// Run with: node --test
// Checks the command data and the page's security settings. No packages needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const box = vm.createContext({}); box.window = box;
for (const f of ['powershell', 'powershell-variations', 'linux', 'kql', 'python', 'sql']) vm.runInContext(read(`src/commands/${f}.js`), box);
const {LIB, CATS, JOBS, VARY} = box, ids = new Set(LIB.map(e => e.id)), cats = new Set(CATS.map(c => c[0]));
const SLOT = /\{\{([^{}=]+)(?:=([^{}]*))?\}\}/g;

test('every command is complete and has a unique id', () => {
  assert.equal(ids.size, LIB.length);
  for (const e of LIB) {
    assert.match(e.id, /^[a-z0-9-]+$/);
    assert.ok(e.t && e.cmd && e.d && e.k && e.b.length, e.id);
    assert.ok(cats.has(e.c), e.id);
    assert.ok(['read', 'change', 'risky'].includes(e.s), e.id);
    assert.ok([1, 2, 3].includes(e.lv), e.id);
  }
});

test('related and matching commands all exist', () => {
  for (const e of LIB) for (const r of e.rel ?? []) assert.ok(ids.has(r), `${e.id} -> ${r}`);
  for (const id of JOBS.flat()) assert.ok(ids.has(id), id);
});

test('every fill-in name used in an explanation exists in its command', () => {
  for (const e of LIB) {
    const names = new Set([...e.cmd.matchAll(SLOT)].map(m => m[1]));
    for (const text of e.b.flat()) for (const m of text.matchAll(SLOT)) assert.ok(names.has(m[1]), `${e.id}: ${m[1]}`);
  }
});

test('commands that change things are not labelled read-only', () => {
  const changes = /\b(Remove|Stop|Restart|Disable|Clear|Set|New)-[A-Z]|\bchmod\b|\bsystemctl restart\b|^kill |\b(INSERT|UPDATE|DELETE|DROP) /;
  for (const e of LIB) if (changes.test(e.cmd)) assert.notEqual(e.s, 'read', e.id);
});

test('variations apply cleanly and stay as safe as the original', () => {
  const byId = new Map(LIB.map(e => [e.id, e])), writes = /\b(Remove|Stop|Restart|Start|Disable|Enable|Clear|Set|New|Move|Copy|Export|Update|Add)-[A-Z]/;
  for (const [id, list] of Object.entries(VARY)) {
    const e = byId.get(id);
    assert.ok(e, id);
    assert.ok(list.length >= 2 && list.length <= 5, `${id} has ${list.length}`);
    const seen = new Set([e.cmd]);
    for (const [name, why, ...how] of list) {
      const at = `${id}: ${name}`;
      assert.ok(name && /[.]$/.test(why), at);
      if (typeof how[0] === 'string') { assert.ok(ids.has(how[0]) && how[0] !== id, at); continue; }
      let cmd = e.cmd;
      if (Array.isArray(how[0])) for (const [from, to] of how) { assert.ok(cmd.includes(from), at); cmd = cmd.split(from).join(to); }
      else for (const [label, value] of Object.entries(how[0])) {
        assert.ok(cmd.includes(`{{${label}=`), at);
        cmd = cmd.replace(new RegExp(`\\{\\{${label}=[^{}]*\\}\\}`), () => `{{${label}=${value}}}`);
      }
      assert.ok(!seen.has(cmd), `${at} changes nothing or repeats another`);
      seen.add(cmd);
      if (e.s === 'read') assert.doesNotMatch(cmd, writes, at);
    }
  }
});

test('no keys, tokens, email addresses or real-looking hosts in any file', () => {
  const files = ['index.html', 'README.md', 'src/app.js', 'src/practice.js', 'src/storage.js', 'src/styles.css', ...readdirSync(new URL('src/commands', root)).map(f => 'src/commands/' + f)];
  const secret = /AKIA[0-9A-Z]{16}|AIza[\w-]{35}|gh[pousr]_\w{30,}|sk-[\w-]{20,}|-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|[\w.+-]+@[\w-]+\.[a-z]{2,}/;
  for (const f of files) assert.doesNotMatch(read(f), secret, f);
});

test('the page only runs its own files', () => {
  const html = read('index.html');
  assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc="src\/)/);
  assert.doesNotMatch(html, /\son\w+=|\sstyle=|(?:src|href)="(?:https?:)?\/\//);
  for (const f of ['app', 'practice', 'storage']) assert.doesNotMatch(read(`src/${f}.js`), /\beval\(|new Function|document\.write|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/, f);
});
