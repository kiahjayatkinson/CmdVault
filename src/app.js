{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LV = {1: 'Beginner', 2: 'Intermediate', 3: 'Advanced'};
const SAFE = {read: 'Read-only', change: 'Makes changes', risky: 'Risky'};
const LANGS = ['PowerShell', 'Linux', 'KQL', 'Python', 'SQL', 'Other'];
const catName = Object.fromEntries(CATS);
const builtIn = new Map(LIB.map(e => [e.id, e]));

// ---------- state
const fresh = {q: '', cat: '', lang: 'PowerShell', lv: '', safe: '', work: false, open: '', tab: 'explain', vals: {}, alt: {}, notes: {}, prac: null};
let st = {...fresh, v: 2};         // cat: '' is home, 'all' is every command
let entries = new Map();          // saved by the user: new commands, or edits of starter ones
let marks = new Map();            // id -> {fav, note, used}
let db = null, ready = {entries: false, marks: false};
const INFO = {
  PowerShell: 'Built into Windows. Open Terminal or PowerShell from the Start menu, paste a command and press Enter.',
  Linux: 'Runs on any Linux computer, a Raspberry Pi, or Windows through WSL. System commands here suit Debian, Ubuntu and Raspberry Pi OS.',
  KQL: 'The query language for Microsoft Sentinel and Defender. You can practise in <a href="https://aka.ms/lademo">Microsoft\'s demo workspace</a> with an Azure account. It may not have every table used here.',
  Python: 'Save a script as a .py file, then run it with: python file.py. Nothing extra to install beyond Python.',
  SQL: 'Written for SQLite. Run Make a practice table first, for example in the free DB Browser for SQLite, and the rest will work on it.'};
const canSave = () => db && ready.entries && ready.marks;
const all = () => [...LIB.filter(e => !entries.has(e.id)), ...entries.values()];
const get = id => entries.get(id) || builtIn.get(id);
const langOf = e => e.lang || 'PowerShell';
const inLang = (e, l = st.lang) => l === 'all' || langOf(e) === l;
const twins = id => { const j = JOBS.find(x => x.includes(id)); return j ? j.filter(x => x !== id).map(get).filter(Boolean) : []; };
const mark = id => marks.get(id) || {};
const status = m => { $('status').textContent = m; };

// Accept only the shape we expect, from the database or a backup file
function clean(x) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(x.id)) return null;
  const s = v => typeof v === 'string' ? v : '', list = v => Array.isArray(v) ? v : [];
  if (!s(x.t).trim() || !s(x.cmd).trim()) return null;
  return {id: x.id, t: s(x.t), cmd: s(x.cmd), d: s(x.d), look: s(x.look), n: s(x.n), k: s(x.k),
    c: Object.hasOwn(catName, x.c) ? x.c : 'scripts', lang: LANGS.includes(x.lang) ? x.lang : 'PowerShell',
    lv: Object.hasOwn(LV, x.lv) ? +x.lv : 1, s: Object.hasOwn(SAFE, x.s) ? x.s : 'change', adm: !!x.adm,
    b: list(x.b).map(p => Array.isArray(p) ? [s(p[0]), s(p[1])] : [s(p?.part), s(p?.why)]).filter(p => p[0]),
    tags: list(x.tags).filter(t => typeof t === 'string'), rel: list(x.rel).filter(t => typeof t === 'string')};
}
// Nested arrays are stored as objects
const pack = e => ({...e, b: (e.b || []).map(([part, why]) => ({part, why}))});

// ---------- fill-in boxes
const SLOT = /\{\{([^{}=]+)(?:=([^{}]*))?\}\}/g;
function slots(cmd) {
  const out = new Map();
  for (const m of cmd.matchAll(SLOT)) if (!out.has(m[1])) out.set(m[1], m[2] ?? '');
  return out;
}
const isNum = d => /^\d+$/.test(d);
const bad = (def, v) => isNum(def) && !/^\d+$/.test(v);
// Variations: the chosen one is kept in st.alt, by command id
const VARIED = window.VARY || {};
const applyTo = (cmd, swaps) => swaps.reduce((c, [from, to]) => c.split(from).join(to), cmd);
function variations(e) {
  return (VARIED[e.id] || []).map(([name, why, ...how], i) => {
    const h = how[0];
    if (typeof h === 'string') return get(h) && {i, name, why, go: h};
    if (Array.isArray(h)) return how.every(([from]) => e.cmd.includes(from)) && {i, name, why, cmd: applyTo(e.cmd, how)};
    const has = slots(e.cmd);
    return Object.keys(h).every(k => has.has(k)) && {i, name, why, set: h};
  }).filter(Boolean);           // an edited command may no longer have the part to swap
}
const chosen = e => e.id && e.id in st.alt ? variations(e).find(v => v.i === st.alt[e.id]) : null;
const template = e => chosen(e)?.cmd || e.cmd;
function fill(e, text, quote) {
  const defs = new Map([...slots(e.cmd), ...slots(template(e))]), mine = st.vals[e.id] || {};
  return text.replace(SLOT, (m, name, d, at) => {
    const def = defs.get(name) ?? d ?? '';
    let v = mine[name];
    if (v === undefined || v === '' || bad(def, v)) v = def;
    if (!quote) return v;
    // Make a typed quote mark safe inside the quotes around it
    const before = text.slice(text.lastIndexOf('\n', at) + 1, at), l = langOf(e);
    const inside = q => (before.split(q).length - 1) % 2;
    if (l === 'KQL' && inside('"')) return v.replace(/[\\"]/g, '\\$&');
    if (l === 'Python' && inside('"')) return v.replace(/"/g, '\\"');
    if (inside("'")) return v.replace(/'/g, l === 'Linux' ? "'\\''" : l === 'Python' ? "\\'" : l === 'KQL' ? "'" : "''");
    return v;
  });
}
const command = e => fill(e, template(e), true);

// Groups: comment, string, variable or number, option, command, symbol
const PAINT = {
  PowerShell: /(<#[\s\S]*?#>|#[^\n]*)|('(?:[^']|'')*'|"(?:[^"`]|`.)*")|(\$[\w:]+)|((?<![\w-])-[A-Za-z]\w*)|(\b[A-Z][a-zA-Z]*-[A-Z]\w+|^(?:whoami|netsh|cd|ls|pwd|mkdir|tree|cls|ii|explorer|ipconfig)(?![\w-]))|([|{}()@;=])/g,
  Linux: /((?<=^|\s)#[^\n]*)|('[^']*'|"(?:[^"\\]|\\.)*")|(\$\w+)|((?<=\s)-{1,2}[A-Za-z][\w-]*)|((?<=^|\|\s|sudo\s)[a-z][\w-]*)|([|;>])/gm,
  KQL: /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")|(\b\d+[dhm]?\b)|(\b(?:ago|count|dcount|bin|max|min|make_set|arg_max|tostring)(?=\())|(^\w+|(?<=\| )\w+|\b(?:by|on|let|kind)\b)|([|=!~<>])/gm,
  SQL: /(--[^\n]*)|('(?:[^']|'')*')|(\b\d+\b)|(\b(?:COUNT|MIN|MAX|GROUP_CONCAT)(?=\())|(\b(?:SELECT|FROM|WHERE|GROUP|ORDER|BY|HAVING|AND|OR|IN|LIKE|LIMIT|AS|JOIN|ON|DISTINCT|DESC|ASC|CREATE|TABLE|INSERT|INTO|VALUES|TEXT|UPDATE|DELETE|SET)\b)|([;*=<>])/g,
  Python: /(#[^\n]*)|(r?'(?:[^'\\\n]|\\.)*'|r?"(?:[^"\\\n]|\\.)*")|(\b\d+\b)|(\b\w+(?=\())|(\b(?:import|from|with|as|for|in|if|else|try|except|not|and|or|def|return|None|True|False)\b)|([=:+])/g
};
function paintText(src, lang) {
  const re = PAINT[lang]; if (!re) return esc(src);
  let out = '', i = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(i, m.index)) + `<span class="${m[1] ? 'm' : m[2] ? 's' : m[3] ? 'v' : m[4] ? 'p' : m[5] ? 'c' : 'o'}">${esc(m[0])}</span>`;
    i = m.index + m[0].length;
  }
  return out + esc(src.slice(i));
}
const paint = e => paintText(command(e), langOf(e));

// ---------- building a command one pipe at a time
function pieces(src, lang) {
  if (!['PowerShell', 'Linux', 'KQL'].includes(lang) || lang === 'KQL' && src.includes(';')) return [src];
  const out = []; let q = '', depth = 0, from = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === q) q = ''; continue; }
    if (ch === "'" || ch === '"') q = ch;
    else if ('({['.includes(ch)) depth++;
    else if (')}]'.includes(ch)) depth--;
    else if (ch === '|' && !depth) { out.push(src.slice(from, i).trim()); from = i + 1; }
  }
  out.push(src.slice(from).trim());
  return out;
}
const WHY = [
  [/^Where-Object|^where /, 'Keeps only the rows that pass the test.'], [/^Sort-Object|^order by/, 'Puts the rows in order.'],
  [/^Select-Object .*-First/, 'Keeps the top rows and the columns you want.'], [/^Select-Object .*@\{/, 'Chooses the columns, and adds some of its own.'], [/^Select-Object|^project/, 'Chooses which columns to show.'],
  [/^Group-Object/, 'Counts how many of each there are.'], [/^ForEach-Object/, 'Runs the code in braces once for each item.'], [/^Get-Member/, 'Describes the items instead of listing them.'],
  [/^Select-String/, 'Searches the text inside each file.'], [/^Export-Csv/, 'Saves the result as a file.'], [/^Format-List/, 'Shows one field per line.'],
  [/^grep -oE?/, 'Cuts out just the part that matches.'], [/^grep/, 'Keeps only the lines that match.'], [/^sort -rn/, 'Sorts by number, biggest first.'], [/^sort/, 'Puts matching lines next to each other.'],
  [/^uniq -c/, 'Merges repeats and counts them.'], [/^head/, 'Keeps the first few lines.'], [/^base64/, 'Decodes the text.'],
  [/^summarize/, 'Squashes many rows into totals.'], [/^extend/, 'Adds new columns.'], [/^take/, 'Keeps a small sample.'], [/^render/, 'Draws a chart.'], [/^getschema/, 'Describes the columns.']
];
function steps(e) {
  const l = langOf(e), parts = pieces(command(e), l), glue = l === 'KQL' ? '\n| ' : ' | ';
  return parts.map((p, i) => ({cmd: parts.slice(0, i + 1).join(glue), old: i ? parts.slice(0, i).join(glue) + glue : '', now: p,
    why: i ? (WHY.find(([r]) => r.test(p)) || [, 'Takes the output so far and works on it.'])[1] : l === 'KQL' ? 'Start with the table. To try this step on its own, add | take 10 so you only get a few rows.' : 'Start here. Run it and look at what comes back.'}));
}

// ---------- search
const STOP = new Set('a an the to of in on is are was were do does did how i my me it this that for with and or can what which who whom when where from show see get find list check be by at has have any all their there not using use used'.split(' '));
// Words that mean nearly the same thing
const SAME = [['wifi', 'wireless', 'wlan', 'ssid'], ['login', 'logon', 'signin'], ['delete', 'remove', 'erase'], ['program', 'app', 'application', 'software'], ['process', 'task'],
  ['admin', 'administrator', 'elevated', 'root', 'sudo'], ['folder', 'directory'], ['permission', 'access', 'rights'], ['stop', 'kill', 'end'], ['pc', 'computer', 'machine', 'laptop'], ['user', 'account'],
  ['startup', 'autorun', 'boot'], ['virus', 'antivirus', 'malware', 'threat'], ['fail', 'failed', 'failure', 'wrong'], ['big', 'large', 'largest'], ['new', 'recent', 'created'], ['ip', 'address'],
  ['connection', 'netstat', 'connected'], ['internet', 'online', 'web'], ['update', 'patch', 'upgrade'], ['country', 'location', 'travel'], ['decode', 'base64'], ['hash', 'checksum', 'fingerprint']];
// A word that belongs to a whole topic also offers the rest of that category
const TOPIC = {nav: 'navigate navigation navigating path paths cd directory directories slash slashes', network: 'wifi wireless wlan internet network networking ip dns port connection router lan ethernet vpn online web tcp', users: 'user account group admin permission identity access',
  events: 'log logs event audit eventlog', security: 'security antivirus firewall defender virus protection hardening encryption', investigate: 'investigate investigation forensic incident suspicious malware ioc evidence phishing hash',
  process: 'process service program running', files: 'file folder directory document', system: 'computer system hardware windows update disk', filter: 'csv excel filter sort export table count', start: 'help beginner learn basic basics start'};
const LANGWORD = {powershell: 'PowerShell', ps: 'PowerShell', windows: 'PowerShell', linux: 'Linux', bash: 'Linux', kql: 'KQL', kusto: 'KQL', sentinel: 'KQL', python: 'Python', sql: 'SQL', sqlite: 'SQL'};
const stem = w => w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(sses|ches|shes)$/, m => m.slice(0, -2)).replace(/([^s])s$/, '$1').replace(/(ing|ed)$/, '') : w.replace(/([^s])s$/, '$1');
const toks = s => s.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean).map(stem);
const groups = SAME.map(g => new Set(g.map(stem)));
const topics = Object.entries(TOPIC).map(([c, w]) => [c, new Set(toks(w))]);
function norm(q) { return q.toLowerCase().replace(/\bwi[\s-]fi\b/g, 'wifi').replace(/\b(log|logs|logged|logging|sign|signed)[\s-](in|on)s?\b/g, 'login'); }
const indexCache = new WeakMap();
function idx(e) {
  let x = indexCache.get(e);
  if (!x) indexCache.set(e, x = [[toks(norm(e.t)), 8], [toks(norm(e.k || '')), 6], [toks(e.cmd.replace(SLOT, ' ')), 4], [toks((e.tags || []).map(t => t + ' ' + (STUDY[t] || '')).join(' ')), 5], [toks(e.id), 3], [toks(norm([e.d, e.look].join(' '))), 1.5], [toks(norm((VARIED[e.id] || []).map(v => v[0] + ' ' + v[1]).join(' '))), 1]]);
  return x;
}
function near(a, b) { // one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
function rate(w, alt, e) {
  let best = 0;
  for (const [ts, wt] of idx(e)) for (const t of ts) {
    const m = t === w ? 1 : alt.has(t) ? .8 : w.length > 2 && t.startsWith(w) ? .7 : 0;
    if (m * wt > best) best = m * wt;
  }
  return best;
}
function find(q, pool, anyLang) {
  if (/^(?=.*-)[ldarhs-]{5,6}$/.test(q.trim())) q = 'mode letters';      // someone pasted d----- or -a----
  // Symbols on their own are hard to search for, so look for what they are called
  q = {'$': 'dollar variable', '$_': 'dollar underscore', '|': 'pipe', '..': 'cd up', '~': 'home folder', '*': 'wildcard'}[q.trim()] || q;
  const lit = q.trim().toLowerCase(), raw = norm(q).split(/[^a-z0-9.]+/).filter(Boolean);
  let lang = '', words = raw;
  if (anyLang) lang = '';
  else if (raw.length > 1) { const l = raw.find(w => LANGWORD[w] && w !== 'windows'); if (l) { lang = LANGWORD[l]; words = raw.filter(w => w !== l); } }
  else if (LANGWORD[raw[0]]) return {lang: LANGWORD[raw[0]], hits: pool.filter(e => langOf(e) === LANGWORD[raw[0]]), topic: '', fixed: ''};
  const everything = pool;
  if (lang) pool = pool.filter(e => langOf(e) === lang);
  const kept = words.filter(w => !STOP.has(w));
  words = [...new Set((kept.length ? kept : words).map(stem))];
  let fixed = '';
  const terms = words.map(w => {
    const alt = v => groups.find(g => g.has(v)) || new Set();
    if (w.length > 3 && !/\d/.test(w) && !pool.some(e => rate(w, alt(w), e))) {
      const count = {};
      for (const e of pool) for (const [ts, wt] of idx(e)) for (const t of ts) if (t.length > 3 && near(w, t)) count[t] = (count[t] || 0) + wt;
      const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      if (best) { fixed = pool.flatMap(e => norm(e.t + ' ' + (e.k || '')).split(/[^a-z0-9.]+/)).find(x => stem(x) === best[0]) || best[0]; return [best[0], alt(best[0])]; }
    }
    return [w, alt(w)];
  });
  // Rare words say more than common ones
  const weight = terms.map(([w, alt]) => Math.log(1 + pool.length / (1 + pool.filter(e => rate(w, alt, e)).length)));
  const scored = pool.map(e => {
    let score = 0, hit = 0;
    terms.forEach(([w, alt], i) => { const r = rate(w, alt, e); if (r) hit++; score += r * weight[i]; });
    if (lit.length > 3 && e.cmd.toLowerCase().includes(lit)) { score += 10; hit = terms.length; }
    // An exact command comes first, then titles that share more of the words typed
    const line = e.cmd.toLowerCase();
    if (hit) score += (line === lit || line.startsWith(lit + ' ') ? 12 : 0) + raw.filter(w => w.length > 2 && idx(e)[0][0].includes(stem(w))).length * 1.5;
    return {e, score, hit};
  }).filter(x => x.hit);
  if (lang && !scored.some(x => x.hit >= Math.ceil(terms.length / 2))) return find(q, everything, true);
  const need = Math.max(...scored.map(x => x.hit), Math.ceil(terms.length / 2));
  const topic = (topics.find(([, set]) => terms.some(([w]) => set.has(w))) || [''])[0];
  return {lang, topic, fixed, hits: scored.filter(x => x.hit >= need).sort((a, b) => b.score - a.score).map(x => x.e)};
}

// ---------- study tags
const STUDY = {'Security+ 1.4': 'Cryptography', 'Security+ 2.3': 'Vulnerability types', 'Security+ 2.4': 'Signs of malicious activity', 'Security+ 2.5': 'Mitigation techniques', 'Security+ 4.1': 'Securing computing resources', 'Security+ 4.2': 'Asset management', 'Security+ 4.3': 'Vulnerability management', 'Security+ 4.4': 'Alerting and monitoring', 'Security+ 4.5': 'Enterprise security controls', 'Security+ 4.6': 'Identity and access management', 'Security+ 4.7': 'Automation and scripting', 'Security+ 4.8': 'Incident response', 'Security+ 4.9': 'Data sources for investigations',
  'ATT&CK T1027': 'Obfuscated Files or Information', 'ATT&CK T1036': 'Masquerading', 'ATT&CK T1053.003': 'Cron', 'ATT&CK T1053.005': 'Scheduled Task', 'ATT&CK T1059': 'Command and Scripting Interpreter', 'ATT&CK T1059.001': 'PowerShell', 'ATT&CK T1059.004': 'Unix Shell', 'ATT&CK T1071': 'Application Layer Protocol', 'ATT&CK T1071.004': 'DNS', 'ATT&CK T1078': 'Valid Accounts', 'ATT&CK T1098': 'Account Manipulation', 'ATT&CK T1098.004': 'SSH Authorized Keys', 'ATT&CK T1110': 'Brute Force', 'ATT&CK T1110.003': 'Password Spraying', 'ATT&CK T1136': 'Create Account', 'ATT&CK T1136.001': 'Local Account', 'ATT&CK T1140': 'Deobfuscate/Decode Files or Information', 'ATT&CK T1190': 'Exploit Public-Facing Application', 'ATT&CK T1204': 'User Execution', 'ATT&CK T1543.003': 'Windows Service', 'ATT&CK T1546.003': 'WMI Event Subscription', 'ATT&CK T1547.001': 'Registry Run Keys / Startup Folder', 'ATT&CK T1548.001': 'Setuid and Setgid', 'ATT&CK T1557.004': 'Evil Twin'};

// ---------- drawing
const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.8 6.2.9-4.500 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L3 9.700l6.200-.9z"/></svg>';
function card(e, open) {
  const m = mark(e.id), key = esc(e.id);
  let body = '';
  if (open) {
    const defs = [...slots(template(e))], mine = st.vals[e.id] || {}, tw = twins(e.id), sp = steps(e), vs = variations(e), on = chosen(e);
    const note = st.notes[e.id] ?? m.note ?? '';
    const rel = (e.rel || []).map(get).filter(Boolean);
    const tabs = [['explain', 'Explain'], vs.length && ['vary', 'Variations'], sp.length > 1 && ['steps', 'Step by step'], tw.length && ['langs', 'Other languages'], ['notes', note ? 'Notes (1)' : 'Notes']].filter(Boolean);
    const tab = tabs.some(t => t[0] === st.tab) ? st.tab : 'explain';
    const pane = {
      explain: () => `${e.b?.length ? `<dl class="parts">${e.b.map(([p, w]) => `<div><dt data-tpl="${esc(p)}">${esc(fill(e, p))}</dt><dd data-tpl="${esc(w)}">${esc(fill(e, w))}</dd></div>`).join('')}</dl>` : ''}
        ${e.look ? `<div><h4>Look for</h4><p>${esc(e.look)}</p></div>` : ''}
        ${e.n ? `<div class="note"><h4>Watch out</h4><p>${esc(e.n)}</p></div>` : ''}
        ${rel.length ? `<div><h4>Related</h4><div class="row">${rel.map(x => `<button data-go="${esc(x.id)}">${esc(x.t)}</button>`).join('')}</div></div>` : ''}
        ${e.tags?.length ? `<p class="study">For study: ${e.tags.map(t => esc(t + (STUDY[t] ? ' ' + STUDY[t] : ''))).join(' · ')}</p>` : ''}`,
      vary: () => `<p>Swap one part to use the same command for a different job.</p><ul class="vary">
        <li><div><b>Original</b><span>${esc(e.t)}.</span></div><button id="alt-o" data-a="vary" data-i="" aria-pressed="${!on}">${on ? 'Use this' : 'Showing'}</button></li>
        ${vs.map(v => `<li><div><code>${esc(v.name)}</code><span>${esc(v.why)}</span></div>${v.go ? `<button data-go="${esc(v.go)}" aria-label="Open: ${esc(get(v.go).t)}">Open</button>` : `<button id="alt-${v.i}" data-a="vary" data-i="${v.i}" aria-pressed="${on === v || on?.i === v.i}" aria-label="Use ${esc(v.name)}">${on?.i === v.i ? 'Showing' : 'Use this'}</button>`}</li>`).join('')}</ul>`,
      steps: () => `<p>Run each step before adding the next, so you can see what every part does.</p><ol class="steps">${sp.map((x, i) => `<li><p><b>Step ${i + 1}.</b> ${esc(x.why)}</p><div class="cmd"><pre><code><span class="old">${esc(x.old)}</span>${paintText(x.now, langOf(e))}</code></pre><button data-a="cstep" data-i="${i}" aria-label="Copy step ${i + 1}">Copy</button></div></li>`).join('')}</ol>`,
      langs: () => `<p>The same kind of job in other languages.</p>${tw.map(x => `<div class="alt"><h4>${esc(langOf(x))}</h4><div class="cmd"><pre><code>${paint(x)}</code></pre><button data-a="calt" data-i="${esc(x.id)}" aria-label="Copy the ${esc(langOf(x))} version">Copy</button></div><div class="row gap-top"><button data-go="${esc(x.id)}">Open: ${esc(x.t)}</button></div></div>`).join('')}`,
      notes: () => `<div><label for="note-${key}">What happened when you ran it?</label><textarea id="note-${key}" data-note rows="4">${esc(note)}</textarea>
        <div class="row gap-top"><button class="main-btn" data-a="note">Save note</button><span class="say" role="status"></span></div></div>
        <div class="row"><button data-a="edit">Edit command</button>${entries.has(e.id) ? `<button data-a="del">${builtIn.has(e.id) ? 'Undo my edits' : 'Delete'}</button>` : ''}</div>`
    }[tab]();
    body = `<div class="body">${e.d ? `<p>${esc(e.d)}</p>` : ''}${on ? `<div class="note row"><span><b>Variation: ${esc(on.name)}.</b> ${esc(on.why)}${on.cmd ? ' The Explain tab describes the original.' : ''}</span><button data-a="vary" data-i="">Back to original</button></div>` : ''}
    ${defs.length ? `<div><h4>Change this</h4><div class="vals">${defs.map(([n, d], i) => `<label>${esc(n)}<input id="v-${key}-${i}" data-slot="${esc(n)}" value="${esc(mine[n] ?? d)}" spellcheck="false" autocomplete="off"${isNum(d) ? ' inputmode="numeric"' : ''}><span class="err" ${bad(d, mine[n] ?? d) ? '' : 'hidden'}>Whole numbers only. Using ${esc(d)}.</span></label>`).join('')}</div></div>` : ''}
    <div class="tabs">${tabs.map(([i, t]) => `<button id="tab-${i}" data-tab="${i}" aria-pressed="${tab === i}">${t}</button>`).join('')}</div>
    <div class="pane">${pane}</div></div>`;
  }
  return `<article class="card${open ? ' open' : ''}" data-id="${key}">
    <div class="cap"><div class="head"><svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 1.5L8.500 6 4 10.500"/></svg><h3><button id="t-${key}" data-a="open" aria-expanded="${open}">${esc(e.t)}</button></h3>
      <button class="star" id="s-${key}" data-a="fav" aria-pressed="${!!m.fav}" aria-label="Favourite: ${esc(e.t)}">${star}</button></div>
    <div class="meta"><span class="${esc(e.s)}">${SAFE[e.s]}</span>${e.adm ? '<span>Needs admin</span>' : ''}${entries.has(e.id) ? `<span class="yours">${builtIn.has(e.id) ? 'Edited from the original' : 'Added by you'}</span>` : ''}<span>${LV[e.lv]}</span>${st.lang === 'all' || langOf(e) !== st.lang ? `<span>${esc(langOf(e))}</span>` : ''}${st.q ? `<span>${esc(catName[e.c])}</span>` : ''}</div></div>
    <div class="cmd"><pre tabindex="0" aria-label="Command"><code>${paint(e)}</code></pre><button id="c-${key}" data-a="copy" aria-label="Copy: ${esc(e.t)}">Copy</button></div>
    ${body}</article>`;
}

function draw() {
  const lib = all();
  const pass = e => (!st.lv || e.lv === +st.lv) && (!st.safe || e.s === st.safe) && (!st.work || e.s === 'read' && !e.adm);
  const wide = lib.filter(pass), mineLang = wide.filter(e => inLang(e));
  const n = {}; for (const e of mineLang) n[e.c] = (n[e.c] || 0) + 1;
  // Keep focus and cursor where they were
  const f = document.activeElement, fid = f?.id, sel = f && 'selectionStart' in f ? [f.selectionStart, f.selectionEnd] : null, sx = $('cats').scrollLeft;
  const have = {}; for (const e of lib) have[langOf(e)] = 1;
  $('langs').innerHTML = [...LANGS.filter(l => l !== 'Other' || have.Other).map(l => [l, l]), ['all', 'All']].map(([i, t]) => `<button id="lang-${i}" data-lang="${i}" aria-pressed="${st.lang === i}">${t}</button>`).join('');
  $('cats').innerHTML = [['', 'Home', ''], ...CATS.filter(([i]) => n[i] || i === 'scripts' || i === st.cat).map(([i, t]) => [i, t, n[i] || 0]), ['all', 'All commands', mineLang.length]].map(([i, t, c]) => `<button id="cat-${i}" data-cat="${i}" aria-pressed="${!st.prac && !st.q && st.cat === i}">${t}<small>${c}</small></button>`).join('');
  $('cats').scrollLeft = sx;
  $('count').hidden = !!st.prac;
  // Home stays uncluttered: filters appear once there is a list to filter
  document.querySelector('.filters').hidden = !!st.prac || !(st.cat || st.q || st.lv || st.safe || st.work);
  if (st.prac) $('list').innerHTML = Practice.view();
  else drawList(wide, mineLang, lib);
  if (fid && document.activeElement?.id !== fid) { const x = $(fid); if (x) { x.focus({preventScroll: true}); if (sel && sel[0] !== null) try { x.setSelectionRange(...sel); } catch {} } }
}

const nav0 = es => es.some(e => e.c === 'nav');
const first0 = es => { const nav = es.filter(e => e.c === 'nav'); return nav.length ? nav.slice(0, 6) : es.filter(e => e.c === 'start'); };
// Keys and symbols: open in Navigation, closed on Home, and shown when a search is about them
const KEYWORDS = /\b(tab|tabs|tabbing|keyboard|shortcuts?|hotkeys?|auto-?complete|symbols?|dots?|tilde|dash|undo|redo|cursor|delete (?:a |one )?word|esc(?:ape)?)\b|^keys?$/i;
function keysPanel(where) {
  const lang = KEYS[st.lang] ? st.lang : 'PowerShell', k = KEYS[lang];
  if (st.lang !== 'all' && !KEYS[st.lang]) return '';
  const open = st.keys?.[where] ?? where !== 'home', rows = (l, tag) => `<dl>${l.map(([a, b]) => `<div><dt><${tag}>${esc(a)}</${tag}></dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  return `<details class="keys" data-where="${where}"${open ? ' open' : ''}><summary id="keys-${where}">Keys and symbols that save you typing${st.lang === 'all' ? ' in PowerShell' : ''}</summary>
    <div class="cols2"><section><h3>Finding and repeating</h3>${rows(k.keys, 'kbd')}</section><section><h3>Fixing what you typed</h3>${rows(k.edit, 'kbd')}</section><section><h3>Symbols in a path</h3>${rows(k.symbols, 'code')}
    <p><b>Up is not the same as back.</b> <code>cd ..</code> goes to the folder above. <code>cd -</code> goes to the last folder you were in, wherever it was.</p></section>
    <section><h3>When Tab does nothing</h3><p>It means nothing matches where it is looking. Usually one of these:</p><ul>${k.stuck.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></div></details>`;
}
function drawList(wide, mineLang, lib) {
  const shown = new Set(), out = [];
  const cards = es => es.filter(e => !shown.has(e.id) && shown.add(e.id)).map(e => card(e, st.open === e.id)).join('');
  const add = (t, es, after = '', sub = '') => { es = es.filter(e => !shown.has(e.id)); if (es.length) out.push((t ? `<h2>${esc(t)}</h2>` : '') + (sub ? `<p class="sub">${esc(sub)}</p>` : '') + cards(es) + after); };
  const filtered = st.lv || st.safe || st.work;
  let count = '', empty = '';
  if (st.q.trim()) {
    const r = find(st.q, wide), here = r.lang ? r.hits : r.hits.filter(e => inLang(e)), rest = r.hits.filter(e => !here.includes(e));
    count = `${r.hits.length === 1 ? '1 match' : r.hits.length + ' matches'}${r.lang ? ' in ' + r.lang : ''}${r.fixed ? `. Showing results for "${r.fixed}"` : ''}`;
    if (KEYWORDS.test(st.q)) out.push(keysPanel('search'));
    add(rest.length && here.length ? 'In ' + st.lang : '', here);
    add(here.length ? 'In other languages' : `Nothing in ${st.lang}, but found in other languages`, rest);
    // Few direct matches: offer the rest of the topic
    if (r.topic && here.length <= 8) {
      const more = (r.lang ? wide.filter(e => langOf(e) === r.lang) : mineLang).filter(e => e.c === r.topic && !shown.has(e.id));
      add('More in ' + catName[r.topic], more.slice(0, 4), more.length > 4 ? `<p><button data-seecat="${r.topic}" data-seelang="${r.lang || st.lang}">See all ${esc(catName[r.topic])}</button></p>` : '');
    }
    if (!out.length || !r.hits.length && !KEYWORDS.test(st.q)) empty = ['Nothing matches', 'Try one or two simple words, such as wifi, password or files. You can also clear the filters.', ''];
  } else if (!st.cat && !filtered) {
    const p = Practice.summary();
    out.push(`${INFO[st.lang] ? `<p class="intro">${INFO[st.lang]}</p>` : ''}<section class="strip"><div><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p></div><button class="main-btn" data-practise>${esc(p.button)}</button></section>`);
    if (nav0(mineLang)) out.push(keysPanel('home'));
    const up = mineLang.filter(e => mark(e.id).used).sort((a, b) => mark(b.id).used - mark(a.id).used);
    add('Favourites', mineLang.filter(e => mark(e.id).fav));
    add('Recently copied', up.filter(e => !mark(e.id).fav).slice(0, 3));
    if (st.open && !shown.has(st.open) && !(first0(mineLang).includes(get(st.open))) && mineLang.includes(get(st.open))) add('Open now', [get(st.open)]);
    // Beginners start with moving around, where the language has it
    const nav = mineLang.filter(e => e.c === 'nav'), first = first0(mineLang);
    if (first.length) add(st.lang === 'all' ? 'Start here' : nav.length ? `New to ${st.lang}? Learn to move around first` : `New to ${st.lang}? Start here`, st.lang === 'all' ? first.slice(0, 6) : first,
      nav.length ? '<p class="next"><button data-seecat="nav">All navigation commands</button><button data-seecat="start">Then go to Start here</button></p>' : '');
    if (mineLang.length) out.push(`<p class="more"><button data-seecat="all">See all ${mineLang.length} commands</button></p>`);
    else empty = ['Nothing here yet', 'Add your first command.', 'Add a command'];
  } else {
    const pool = st.cat && st.cat !== 'all' ? mineLang.filter(e => e.c === st.cat) : mineLang;
    count = pool.length === 1 ? '1 command' : pool.length + ' commands';
    if (st.cat === 'nav') out.push(keysPanel('nav'));
    for (const [i, t] of CATS) add(t, pool.filter(e => e.c === i));
    if (!pool.length) empty = st.cat === 'scripts' && !filtered ? ['No scripts saved yet', 'Keep your longer scripts here, or anything you wrote yourself.', 'Add a script'] : ['Nothing matches', 'Clear the filters to see more.', ''];
  }
  $('clear').hidden = !(filtered || st.q);
  $('work').setAttribute('aria-pressed', st.work);
  $('count').textContent = count; $('count').hidden = !count;
  $('list').innerHTML = out.join('') + (empty ? `<div class="empty"><h2>${esc(empty[0])}</h2><p>${esc(empty[1])}</p>${empty[2] ? `<button class="main-btn" data-add>${esc(empty[2])}</button>` : ''}</div>` : '');
}

const refresh = draw;

// ---------- saving: one write at a time per document
const chain = new Map();
function write(col, id, data) {
  const key = col + '/' + id;
  const p = (chain.get(key) || Promise.resolve()).catch(() => {}).then(() => data === null ? db.doc(key).delete() : db.doc(key).set(data));
  chain.set(key, p);
  return p;
}
const OFF = 'Can\'t save right now. Check this browser allows site data, then reload.';
async function setMark(id, patch) {
  if (!canSave()) { status(OFF); return false; }
  const before = marks.get(id), next = {...okMark(before || {}), ...patch};
  marks.set(id, next);
  try { await write('marks', id, next); return true; }
  catch { if (marks.get(id) === next) before ? marks.set(id, before) : marks.delete(id); status('That didn\'t save. Try again.'); draw(); return false; }
}
async function saveEntry(e) {
  if (!canSave()) throw new Error(OFF);
  await write('entries', e.id, pack(e));
  entries.set(e.id, e);
}

// ---------- actions
async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
  catch {
    const r = document.createRange(); r.selectNodeContents(btn.parentElement.querySelector('code'));
    getSelection().removeAllRanges(); getSelection().addRange(r); btn.textContent = 'Ctrl+C';
  }
  setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
}
function openCard(id, scroll) {
  const at = i => document.querySelector(`[data-id="${CSS.escape(i)}"]`), was = id ? at(id)?.getBoundingClientRect().top : undefined;
  if (st.open !== id) st.tab = 'explain';
  st.open = id;
  try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch {}
  draw();
  if (scroll) at(id)?.scrollIntoView({block: 'start'});
  // Closing the one above moves everything up, so keep the clicked command where it was
  else if (id && was !== undefined) scrollBy({top: at(id).getBoundingClientRect().top - was, behavior: 'instant'});
}
function reset() { Object.assign(st, {q: '', lv: '', safe: '', work: false, prac: null}); syncControls(); }
function syncControls() { $('q').value = st.q; for (const i of ['lv', 'safe']) $(i).value = st[i]; }
// Show one command in its own category
function goTo(id) { const e = get(id); reset(); st.cat = e.c; if (!inLang(e)) st.lang = langOf(e); openCard(id, true); }
function practise(topic) { reset(); st.cat = ''; Practice.begin(topic); try { history.replaceState(null, '', '#practice'); } catch {} draw(); scrollTo(0, 0); Practice.focus(); }
function leavePractice() { if (st.prac) { st.prac = null; try { history.replaceState(null, '', location.pathname + location.search); } catch {} } }

$('list').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if ('add' in b.dataset) return edit(null);
  if (st.prac) return Practice.click(b);
  if ('practise' in b.dataset) return practise();
  if (b.dataset.seecat) { const c = b.dataset.seecat, l = b.dataset.seelang; reset(); st.cat = c; if (l) st.lang = l; draw(); return scrollTo(0, 0); }
  if (b.dataset.go) return goTo(b.dataset.go);
  if (b.dataset.tab) { st.tab = b.dataset.tab; return draw(); }
  const el = b.closest('.card'), id = el?.dataset.id, e = id && get(id); if (!e) return;
  const a = b.dataset.a;
  if (a === 'open') openCard(st.open === id ? '' : id);
  if (a === 'copy') { await copy(command(e), b); if (canSave()) setMark(id, {used: Date.now()}); }
  if (a === 'vary') {
    const v = b.dataset.i === '' ? null : variations(e).find(x => x.i === +b.dataset.i);
    delete st.vals[id]; delete st.alt[id];
    if (v) { st.alt[id] = v.i; if (v.set) st.vals[id] = {...v.set}; }
    draw();
  }
  if (a === 'cstep') copy(steps(e)[b.dataset.i].cmd, b);
  if (a === 'calt') copy(command(get(b.dataset.i)), b);
  if (a === 'fav') { const p = setMark(id, {fav: !mark(id).fav}); draw(); await p; }
  if (a === 'edit') edit(e);
  if (a === 'note') {
    const say = el.querySelector('.say'), v = el.querySelector('[data-note]').value;
    say.textContent = 'Saving…';
    const ok = await setMark(id, {note: v});
    if (ok && st.notes[id] === v) delete st.notes[id];
    const now = document.querySelector(`[data-id="${CSS.escape(id)}"] .say`); if (now) now.textContent = ok ? 'Saved' : 'Not saved';
  }
  if (a === 'del') {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to confirm'; b.style.color = 'var(--bad)'; return; }
    if (!canSave()) return status(OFF);
    try { await write('entries', id, null); entries.delete(id); if (!builtIn.has(id)) { st.open = ''; if (marks.has(id)) { await write('marks', id, null); marks.delete(id); } } refresh(); }
    catch { status('That didn\'t delete. Try again.'); }
  }
});
$('list').addEventListener('input', ev => {
  if (st.prac) return Practice.input(ev.target);
  const t = ev.target, el = t.closest('.card'), e = el && get(el.dataset.id); if (!e) return;
  if ('note' in t.dataset) { st.notes[e.id] = t.value; return; }
  if (t.dataset.slot) {
    (st.vals[e.id] ||= {})[t.dataset.slot] = t.value;
    t.nextElementSibling.hidden = !bad(slots(template(e)).get(t.dataset.slot), t.value);
    el.querySelector('.cmd code').innerHTML = paint(e);
    if (st.tab === 'steps') draw();
    el.querySelectorAll('[data-tpl]').forEach(x => { x.textContent = fill(e, x.dataset.tpl); });
  }
});
// Remember whether the keys panel was opened or closed
$('list').addEventListener('click', ev => { const s = ev.target.closest('.keys summary'); if (s) { const d = s.parentElement; (st.keys ||= {})[d.dataset.where] = !d.open; } });
$('cats').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { leavePractice(); st.q = ''; syncControls(); st.cat = b.dataset.cat; st.open = ''; draw(); } });
$('langs').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const was = !!st.prac; st.lang = b.dataset.lang; st.open = ''; if (st.cat !== 'scripts' && st.cat !== 'all' && !all().some(e => e.c === st.cat && inLang(e))) st.cat = ''; if (was) practise(); else draw(); $('lang-' + st.lang)?.scrollIntoView({block: 'nearest', inline: 'nearest'}); });
$('list').addEventListener('submit', ev => { ev.preventDefault(); Practice.submit(); });
$('list').addEventListener('change', ev => { if (ev.target.id === 'ptopic') practise(ev.target.value); });
$('prac').onclick = () => practise();
$('q').addEventListener('input', () => { leavePractice(); st.q = $('q').value; draw(); });
for (const i of ['lv', 'safe']) $(i).addEventListener('change', () => { st[i] = $(i).value; draw(); });
$('work').onclick = () => { st.work = !st.work; draw(); };
$('clear').onclick = () => { reset(); draw(); $('q').focus(); };
addEventListener('keydown', ev => {
  if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('dlg').open) { ev.preventDefault(); $('q').focus(); $('q').select(); }
  if (ev.key === 'Escape' && !$('more').hidden) { menu(false); $('moreBtn').focus(); }
});
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (get(id)) goTo(id); else if (id === 'practice' && !st.prac) practise(); });

// ---------- add and edit
$('f_c').innerHTML = CATS.map(([i, t]) => `<option value="${i}">${t}</option>`).join('');
const FIELDS = ['t', 'cmd', 'lang', 'c', 's', 'lv', 'd', 'b', 'look', 'n', 'k', 'tags'];
let secretOk = '';
function edit(e, draft) {
  if (!draft && !canSave()) return status(ready.entries ? OFF : 'Still loading your saved items. Try again in a moment.');
  const v = draft?.v || (e ? {...e, lang: langOf(e), b: (e.b || []).map(p => p.join(' :: ')).join('\n'), tags: (e.tags || []).join(', ')}
    : {lang: st.lang === 'all' ? 'PowerShell' : st.lang, c: catName[st.cat] ? st.cat : 'scripts', s: 'read', lv: 1});
  for (const f of FIELDS) $('f_' + f).value = v[f] ?? '';
  $('f_adm').checked = !!v.adm;
  $('dlg').dataset.id = draft ? draft.id : e?.id || '';
  $('fh').textContent = $('dlg').dataset.id ? 'Edit command' : 'Add command';
  $('ferr').textContent = ''; $('fsave').textContent = 'Save'; secretOk = '';
  $('dlg').showModal();
}
const formState = () => $('dlg').open ? {id: $('dlg').dataset.id, v: {...Object.fromEntries(FIELDS.map(f => [f, $('f_' + f).value])), adm: $('f_adm').checked}} : null;
const SECRET = /(pass(word|wd)?|pwd|secret|api[_-]?key|token|connectionstring)\w*\s*[=:]\s*["']?(?!["'<{$\s])[^\s"']{4,}|-Password\s+["'](?![<{])|-AsPlainText|-----BEGIN [A-Z ]*PRIVATE KEY/i;
$('add').onclick = () => edit(null);
$('fcancel').onclick = () => $('dlg').close();
$('form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const v = formState().v, old = $('dlg').dataset.id;
  if (SECRET.test(v.cmd) && secretOk !== v.cmd) {
    secretOk = v.cmd; $('fsave').textContent = 'Save anyway';
    $('ferr').textContent = 'This may contain a password or key. Replace it with a placeholder such as {{Password=<password>}}. If it is a false alarm, save again.';
    return;
  }
  let id = old;
  if (!id) { const base = v.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'command'; id = 'my-' + base; for (let i = 2; get(id); i++) id = `my-${base}-${i}`; }
  const e = clean({...v, id, b: v.b.split('\n').filter(l => l.trim()).map(l => { const i = l.indexOf('::'); return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 2).trim()]; }),
    tags: v.tags.split(',').map(t => t.trim()).filter(Boolean), rel: get(old)?.rel || []});
  if (!e) { $('ferr').textContent = 'Add a title and a command first.'; return; }
  $('fsave').disabled = true;
  try { await saveEntry(e); $('dlg').close(); delete st.vals[id]; delete st.alt[id]; goTo(id); }
  catch (x) { $('ferr').textContent = x.message === OFF ? OFF : 'That didn\'t save. Your text is still here, so try again.'; }
  $('fsave').disabled = false;
});

// ---------- export and restore
function menu(on) { $('more').hidden = !on; $('moreBtn').setAttribute('aria-expanded', on); }
$('moreBtn').onclick = () => menu($('more').hidden);
addEventListener('click', ev => { if (!ev.target.closest('.menu')) menu(false); });
const plain = e => { const d = slots(e.cmd); return e.cmd.replace(SLOT, (m, n) => d.get(n) || '<' + n + '>'); };
function markdown() {
  const fence = {PowerShell: 'powershell', KQL: 'kusto', SQL: 'sql', Python: 'python', Linux: 'bash', Other: ''};
  const lib = all(), md = s => s.replace(/\|/g, '\\|').replace(/\n/g, ' '), tick = s => s.includes('`') ? '`` ' + md(s) + ' ``' : '`' + md(s) + '`';
  let out = '# CmdVault\n\nA command library for security work and learning the command line.\n';
  for (const l of LANGS) for (const [i, t] of CATS) {
    const es = lib.filter(e => langOf(e) === l && e.c === i); if (!es.length) continue;
    if (!out.includes(`\n## ${l}\n`)) out += `\n## ${l}\n`;
    out += `\n### ${t}\n`;
    for (const e of es) {
      const lit = s => s.replace(SLOT, (m, n) => slots(e.cmd).get(n) || n);
      out += `\n#### ${e.t}\n\n${e.d ? e.d + '\n\n' : ''}\`\`\`${fence[l]}\n${plain(e)}\n\`\`\`\n\n${[SAFE[e.s], e.adm && 'needs admin', LV[e.lv], ...(e.tags || [])].filter(Boolean).join(' · ')}\n`;
      if (e.b?.length) out += `\n| Part | What it does |\n|---|---|\n${e.b.map(([p, w]) => `| ${tick(lit(p))} | ${md(lit(w)).replace(/</g, '&lt;')} |`).join('\n')}\n`;
      const vs = variations(e).filter(v => !v.go);
      if (vs.length) out += `\n**Variations:**\n\n${vs.map(v => `- ${tick(v.name)}: ${v.why}`).join('\n')}\n`;
      if (e.look) out += `\n**Look for:** ${e.look}\n`;
      if (e.n) out += `\n**Watch out:** ${e.n}\n`;
    }
  }
  return out;
}
$('more').addEventListener('click', async ev => {
  const x = ev.target.closest('button')?.dataset.x; if (!x) return;
  menu(false);
  if (x === 'import') return canSave() ? $('file').click() : status(OFF);
  if (x === 'json' && !canSave()) return status('Your saved items have not loaded, so a backup would be incomplete. Try again in a moment.');
  const dl = window.CmdStore?.downloads;
  if (!dl) return status('Downloads aren\'t available here.');
  const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  try {
    if (x === 'md') await dl.save({filename: 'CmdVault.md', data: markdown()});
    else await dl.save({filename: `cmdvault-backup-${day}.json`, data: JSON.stringify({app: 'CmdVault', version: 1, commands: all().map(e => ({...e, lang: langOf(e), run: plain(e), mine: entries.has(e.id)})), marks: Object.fromEntries(marks)}, null, 1)});
    status('Export ready.');
  } catch { status('The export was cancelled or blocked.'); }
});
let pending = '';
$('file').addEventListener('change', async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  let j; try { j = JSON.parse(await f.text()); } catch { return status('That file isn\'t a CmdVault backup.'); }
  if (j?.app !== 'CmdVault' || !Array.isArray(j.commands)) return status('That file isn\'t a CmdVault backup.');
  // A backup can replace starter commands, so never load one without a clear yes
  const own = j.commands.filter(x => x?.mine && clean(x)), swaps = own.filter(x => builtIn.has(x.id)).length;
  if (own.length && pending !== f.name + f.size) {
    pending = f.name + f.size;
    return status(`This backup adds ${own.length - swaps} and replaces ${swaps} built-in commands. Only continue if you made it yourself. Choose the same file again to restore it.`);
  }
  pending = '';
  let n = 0; status('Restoring…');
  try {
    for (const raw of j.commands) if (raw?.mine) { const e = clean(raw); if (e) { await saveEntry(e); n++; } }
    for (const [id, m] of Object.entries(j.marks || {})) if (get(id) && m && typeof m === 'object') await write('marks', id, okMark(m)), marks.set(id, okMark(m));
    status(`Restored ${n} of your own commands, plus favourites, notes and practice progress.`);
  } catch { status('The restore stopped part way. Run it again to finish.'); }
  refresh();
});
const okMark = m => ({fav: !!m.fav, note: typeof m.note === 'string' ? m.note : '', used: +m.used || 0, box: Math.min(5, Math.max(0, Math.floor(+m.box) || 0)), due: +m.due || 0});

// ---------- theme
// Light unless this browser chose dark
const root = document.documentElement;
function theme(t) { root.dataset.mode = t; $('theme').textContent = t === 'dark' ? 'Light' : 'Dark'; $('theme').setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} theme`); }
let savedMode; try { savedMode = localStorage.getItem('cmdvault-mode'); } catch {}
theme(savedMode === 'dark' ? 'dark' : 'light');
$('theme').onclick = () => { const t = root.dataset.mode === 'dark' ? 'light' : 'dark'; theme(t); try { localStorage.setItem('cmdvault-mode', t); } catch {} };

// ---------- practice (practice.js) gets what it needs from here
const Practice = makePractice({st, all, get, mark, setMark, canSave, langOf, inLang, command: e => fill({...e, id: ''}, e.cmd, true), slots, paintText, esc, draw, twins, fill, catName, CATS, go: goTo, begin: practise, leave: () => { leavePractice(); draw(); scrollTo(0, 0); }});

// ---------- start
let wantPractice = false;
function connect() {
  const slow = setTimeout(() => { if (!canSave()) status('The library works, but your saved items haven\'t loaded yet.'); }, 10000);
  db = window.CmdStore?.db || null;
  if (!db) { clearTimeout(slow); return status('The library works, but saving isn\'t available in this view.'); }
  const listen = (col, take) => db.collection(col).onSnapshot(s => {
    const m = new Map(); for (const d of s.docs) take(d.id, d.data(), m);
    if (col === 'entries') entries = m; else marks = m;
    if (!s.metadata?.fromCache) ready[col] = true;
    if (canSave()) { clearTimeout(slow); if (/^(Loading|The library)/.test($('status').textContent)) status('Press / to search. Favourites, notes and progress are saved in this browser only.'); }
    refresh();
    const h = location.hash.slice(1);
    if (col === 'entries' && !st.open && !st.prac && get(h)) goTo(h);
    if (wantPractice && canSave()) { wantPractice = false; if (!st.prac) practise(); }
  }, () => { ready[col] = false; clearTimeout(slow); status('Your saved items couldn\'t load. Reload to try again.'); });
  listen('entries', (id, d, m) => { const e = clean({...d, id}); if (e) m.set(id, e); });
  listen('marks', (id, d, m) => m.set(id, okMark(d || {})));
}
function start() {
  const h = location.hash.slice(1);
  syncControls(); draw();
  if (get(h)) goTo(h);
  if (h === 'practice') wantPractice = true;
  connect();
}
start();
}
