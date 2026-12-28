// Practice mode. Each command moves up a level when you get it right:
// 0 pick it from three, 1 fill one gap, 2+ type it. Higher levels come back after longer gaps.
window.makePractice = app => {
  const {st, all, get, mark, setMark, canSave, langOf, inLang, command, slots, paintText, esc, draw, twins, fill, catName, CATS} = app;
  const SIZE = 5, MIN = 60000, DAY = 1440 * MIN, WAIT = [0, 10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const order = Object.fromEntries(CATS.map(([i], n) => [i, n]));
  const usable = () => all().filter(e => inLang(e) && e.cmd.length < 900);

  // What is worth hiding in each language
  const KEY = {
    PowerShell: /\b[A-Z][a-zA-Z]+-[A-Z]\w+|^(?:netsh|whoami|cd|ls|mkdir|tree|ii)\b|(?<=\s)-[A-Za-z]{2,}/g,
    Linux: /(?<=^|\|\s|sudo\s)(?!sudo\b)[a-z][\w-]+|(?<=\s)-{1,2}[A-Za-z][\w-]*/g,
    KQL: /(?<=^|\| )[A-Za-z]+|\b(?:dcount|count|ago|bin|make_set|arg_max|has_any)\b/gm,
    SQL: /\b(?:SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|COUNT|DISTINCT|LIKE|LIMIT|JOIN|AND|CREATE TABLE|INSERT INTO)\b/g,
    Python: /\b(?:import|with|for|if|try|except)\b|\b[a-z_]+(?=\()/g
  };
  // Never hide an example value, since nobody could guess it
  const keys = e => { const re = KEY[langOf(e)], given = [...slots(e.cmd).values()]; return re ? [...command(e).matchAll(re)].filter(m => !given.some(v => v.includes(m[0]))).map(m => [m.index, m[0].length]) : []; };

  function question(e) {
    const from = mark(e.id).box || 0, src = command(e), ks = keys(e);
    let kind = from === 0 ? 'pick' : from === 1 && ks.length ? 'gap' : src.length <= 75 && !src.includes('\n') ? 'type' : ks.length ? 'gap' : 'type';
    const it = {id: e.id, from, kind, typed: [], done: false, ok: false, hint: 0};
    if (kind === 'pick') {
      const no = new Set([e.id, ...(e.rel || []), ...twins(e.id).map(x => x.id)]);
      const others = all().filter(x => !no.has(x.id) && langOf(x) === langOf(e) && command(x) !== src).sort((a, b) => Math.abs(a.cmd.length - e.cmd.length) - Math.abs(b.cmd.length - e.cmd.length)).slice(0, 8);
      it.opts = shuffle([e.id, ...shuffle(others).slice(0, 2).map(x => x.id)]);
      if (it.opts.length < 2) it.kind = 'type';
    }
    if (it.kind === 'gap') it.gaps = (from === 1 ? [ks[rnd(Math.min(ks.length, 4))]] : shuffle(ks).slice(0, 4)).sort((a, b) => a[0] - b[0]);
    return it;
  }
  function choose(topic) {
    const now = Date.now(), pool = usable().filter(e => !topic || e.c === topic), m = e => mark(e.id);
    const due = pool.filter(e => m(e).due && m(e).due <= now).sort((a, b) => m(a).due - m(b).due);
    const fresh = pool.filter(e => !m(e).due).sort((a, b) => (m(b).fav - m(a).fav || 0) || (!!m(b).used - !!m(a).used) || a.lv - b.lv || order[a.c] - order[b.c]);
    const later = pool.filter(e => m(e).due > now).sort((a, b) => m(a).due - m(b).due);
    return [...due, ...fresh, ...later].slice(0, SIZE);
  }
  function begin(topic = '') { st.prac = {topic, i: 0, items: choose(topic).map(question)}; }

  // ---------- marking
  const ALIAS = {pwd: 'get-location', gl: 'get-location', cd: 'set-location', sl: 'set-location', chdir: 'set-location', md: 'mkdir', clear: 'cls', 'clear-host': 'cls', ii: 'invoke-item', pushd: 'push-location', popd: 'pop-location', gci: 'get-childitem', ls: 'get-childitem', dir: 'get-childitem', gc: 'get-content', cat: 'get-content', '?': 'where-object', where: 'where-object', '%': 'foreach-object', foreach: 'foreach-object', select: 'select-object', sort: 'sort-object', group: 'group-object', gm: 'get-member', gps: 'get-process', ps: 'get-process', gsv: 'get-service', gcm: 'get-command', sls: 'select-string', measure: 'measure-object', help: 'get-help', man: 'get-help'};
  function tidy(s, lang) {
    s = s.replace(/[\u2018\u2019\u201c\u201d"]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').replace(/ ?([|;,=(){}<>]) ?/g, '$1').trim().replace(/;$/, '');
    if (lang === 'PowerShell' || lang === 'SQL') s = s.toLowerCase();
    if (lang === 'PowerShell') s = s.replace(/^cd(?=[.\\~])/, 'cd ').replace(/(^|\|)([?%]|[a-z]+(?:-host)?)(?=[ |{]|$)/g, (m, a, w) => a + (Object.hasOwn(ALIAS, w) ? ALIAS[w] : w));
    // Quotes are optional around a simple path, so both ways count as correct
    if (/^(set-location|push-location|get-childitem|invoke-item|test-path|resolve-path|mkdir|tree|cd|ls|realpath)( |$)/.test(s) && !/[|{(]/.test(s)) s = s.replace(/'([^' $*]+)'/g, '$1');
    return s;
  }
  const same = (a, b, lang) => tidy(a, lang) === tidy(b, lang);
  function record(it, ok) {
    it.done = true; it.ok = ok;
    const box = ok ? Math.min(5, it.from + 1) : Math.max(0, it.from - 1);
    if (canSave()) setMark(it.id, {box, due: Date.now() + (ok ? WAIT[box] : 0)});
  }
  function submit() {
    const p = st.prac, it = p?.items[p.i]; if (!it) return;
    if (it.done) return next();
    const e = get(it.id), src = command(e), l = langOf(e);
    if (it.kind === 'gap') { if (!it.typed.some(x => x?.trim())) return; record(it, it.gaps.every(([a, n], i) => same(it.typed[i] || '', src.slice(a, a + n), l))); }
    if (it.kind === 'type') { if (!it.typed[0]?.trim()) return; record(it, same(it.typed[0], src, l)); }
    if (it.kind === 'pick') return;
    draw(); focus();
  }
  function next() { st.prac.i++; draw(); scrollTo(0, 0); focus(); }
  function focus() { const x = document.querySelector('.quiz [data-first]'); x?.focus({preventScroll: true}); }
  function input(t) { const p = st.prac, it = p.items[p.i]; if (t.dataset.g !== undefined && it) it.typed[+t.dataset.g] = t.value; }
  function click(b) {
    const p = st.prac, it = p.items[p.i], a = b.dataset.p;
    if (b.dataset.pick) { it.typed = [b.dataset.pick]; record(it, b.dataset.pick === it.id); draw(); focus(); }
    if (a === 'skip') { record(it, false); it.skipped = true; draw(); focus(); }
    if (a === 'hint') { it.hint++; draw(); }
    if (a === 'right') { record(it, true); it.forced = true; draw(); focus(); }
    if (a === 'next') next();
    if (a === 'again') app.begin(p.topic);
    if (a === 'leave') app.leave();
    if (a === 'open') app.go(b.dataset.id);
  }

  // ---------- drawing
  function answer(it, e) {
    const src = command(e), l = langOf(e);
    let html = paintText(src, l);
    // Point out what was missing from a typed answer
    if (!it.ok && it.kind === 'type' && !it.skipped) {
      const have = tidy(it.typed[0] || '', l).split(/([ |;,=(){}<>])/).filter(x => x.trim());
      html = src.split(/([ |;,=(){}<>\n])/).map(w => { const t = tidy(w, l); if (!w.trim() || /^[ |;,=(){}<>\n]$/.test(w)) return esc(w); const i = have.indexOf(t); if (i >= 0) { have.splice(i, 1); return esc(w); } return `<mark>${esc(w)}</mark>`; }).join('');
    }
    if (it.kind === 'gap') { let at = 0; html = ''; for (const [a, n] of it.gaps) { html += esc(src.slice(at, a)) + `<mark>${esc(src.slice(a, a + n))}</mark>`; at = a + n; } html += esc(src.slice(at)); }
    const yours = it.ok || it.skipped ? '' : it.kind === 'pick' ? '' : `<p>You typed: <code>${esc(it.typed.filter(Boolean).join('  ,  '))}</code></p>`;
    const wrongPick = !it.ok && it.kind === 'pick' && !it.skipped && get(it.typed[0]) ? `<p>The one you picked does this: ${esc(get(it.typed[0]).t.toLowerCase())}.</p>` : '';
    return `<div class="ans" role="status"><p class="verdict ${it.ok ? 'read' : 'change'}">${it.ok ? 'Correct' : it.skipped ? 'Here\'s the answer' : 'Not quite'}</p>${wrongPick}${yours}
      <div class="cmd"><pre><code>${html}</code></pre></div>
      ${it.ok ? '' : `<dl class="parts">${(e.b || []).map(([p, w]) => `<div><dt>${esc(fill({...e, id: ''}, p))}</dt><dd>${esc(fill({...e, id: ''}, w))}</dd></div>`).join('')}</dl>`}
      <div class="row"><button class="main-btn" type="button" data-p="next" data-first id="pnext">${st.prac.i + 1 < st.prac.items.length ? 'Next' : 'See results'}</button>${!it.ok && it.kind !== 'pick' && !it.skipped ? '<button type="button" data-p="right">Mark as correct</button>' : ''}</div></div>`;
  }
  function view() {
    const p = st.prac, total = p.items.length, langName = st.lang === 'all' ? 'all languages' : st.lang;
    const used = new Set(usable().map(e => e.c));
    const bar = `<div class="bar"><span>Practising ${esc(langName)}</span><span class="row"><select id="ptopic" aria-label="Topic"><option value="">Any topic</option>${CATS.filter(([i]) => used.has(i)).map(([i, t]) => `<option value="${i}"${p.topic === i ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><button type="button" data-p="leave">Leave</button></span></div>`;
    if (!total) return `<div class="quiz">${bar}<div class="empty"><h2>Nothing to practise here yet</h2><p>Add a command in this language, or choose another one above.</p></div></div>`;
    if (p.i >= total) {
      const right = p.items.filter(x => x.ok).length;
      return `<div class="quiz">${bar}<svg class="prog" aria-hidden="true"><rect width="100%" height="100%"/></svg><h2>${right} of ${total} correct</h2><p>${right === total ? 'These will come back later, a little harder.' : 'The ones you missed will come back first next time.'}${canSave() ? '' : ' Progress couldn\'t be saved this time.'}</p>
        <ul class="res">${p.items.map(it => `<li><span>${esc(get(it.id)?.t)}</span><b class="${it.ok ? 'read' : 'change'}">${it.ok ? 'Correct' : 'Review'}</b></li>`).join('')}</ul>
        <div class="row"><button class="main-btn" type="button" data-p="again" data-first id="pagain">Do ${SIZE} more</button><button type="button" data-p="leave">Finish</button></div></div>`;
    }
    const it = p.items[p.i], e = get(it.id);
    if (!e) return `<div class="quiz">${bar}<p>That command was deleted.</p><button data-p="next">Next</button></div>`;
    const src = command(e), vals = [...slots(e.cmd)].filter(([, d]) => d);
    let q = '';
    if (!it.done) {
      const tail = `<button type="button" data-p="skip">Show me the answer</button>`;
      if (it.kind === 'pick') q = `<p>Which command does this?</p><div class="pick">${it.opts.map((o, i) => `<button type="button" id="pick-${i}" data-pick="${esc(o)}">${paintText(command(get(o) || e), langOf(e))}</button>`).join('')}</div><div class="row">${tail}</div>`;
      if (it.kind === 'gap') {
        let at = 0, h = '';
        it.gaps.forEach(([a, n], i) => { h += paintText(src.slice(at, a), langOf(e)) + `<input id="g-${i}" data-g="${i}"${i ? '' : ' data-first'} size="${n + 2}" value="${esc(it.typed[i] || '')}" placeholder="${it.hint ? esc(src.slice(a, a + Math.min(n - 1, it.hint * 2))) : ''}" aria-label="Missing part ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">`; at = a + n; });
        q = `<p>Fill in the missing ${it.gaps.length > 1 ? 'parts' : 'part'}.</p><div class="gap">${h}${paintText(src.slice(at), langOf(e))}</div><div class="row"><button class="main-btn">Check</button><button type="button" data-p="hint">Hint</button>${tail}</div>`;
      }
      if (it.kind === 'type') q = `<label for="g-all">Type the whole command.${vals.length ? ` Use ${vals.map(([n, d]) => `${esc(n.toLowerCase())} <code>${esc(d)}</code>`).join(', ')}.` : ''}</label><input id="g-all" data-g="0" data-first value="${esc(it.typed[0] || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">${it.hint ? `<p>Hint: <code>${esc(src.split(' ').slice(0, it.hint).join(' '))}${it.hint < src.split(' ').length ? ' …' : ''}</code></p>` : ''}<div class="row"><button class="main-btn">Check</button><button type="button" data-p="hint">Hint</button>${tail}</div>`;
    }
    return `<div class="quiz">${bar}<svg class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${p.i}"><rect width="${(p.i + it.done) / total * 100}%" height="100%"/></svg>
      <h2>${esc(e.t)}</h2><p class="intro">${p.i + 1} of ${total} · ${esc(catName[e.c])}${st.lang === 'all' ? ' · ' + esc(langOf(e)) : ''}</p>
      <form>${q}</form>${it.done ? answer(it, e) : ''}</div>`;
  }
  function summary() {
    const es = usable(), now = Date.now(), seen = es.filter(e => mark(e.id).due), due = seen.filter(e => mark(e.id).due <= now).length, known = seen.filter(e => mark(e.id).box >= 3).length;
    if (!seen.length) return {title: 'Practise 5 commands', text: 'Pick the right one first. Later you fill in gaps, then type from memory.', button: 'Start'};
    return {title: due ? `${due} ready to review` : 'Nothing due for review', text: `${seen.length} of ${es.length} practised, ${known} you know well.`, button: due ? 'Review now' : 'Practise 5 more'};
  }
  return {view, begin, submit, input, click, focus, summary, tidy, keys, question};
};
