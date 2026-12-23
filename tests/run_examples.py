"""Runs the SQL and Python examples for real. Usage: python tests/run_examples.py (needs Node to read the library)."""
import json
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
READ = r"""
const fs = require('fs'), vm = require('vm'), box = vm.createContext({}); box.window = box;
for (const f of ['powershell', 'linux', 'kql', 'python', 'sql']) vm.runInContext(fs.readFileSync(`src/commands/${f}.js`, 'utf8'), box);
const S = /\{\{([^{}=]+)(?:=([^{}]*))?\}\}/g;
console.log(JSON.stringify(box.LIB.map(e => { const d = {}; for (const m of e.cmd.matchAll(S)) d[m[1]] ??= m[2];
  return {id: e.id, lang: e.lang || 'PowerShell', cmd: e.cmd.replace(S, (m, n) => d[n] ?? '')}; })));
"""
library = json.loads(subprocess.run(['node', '-e', READ], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
by_id = {e['id']: e['cmd'] for e in library}
failed = 0

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    tmp = Path(tmp)
    db = sqlite3.connect(tmp / 'practice.db')
    db.executescript(by_id['sql-practice-table'])
    for e in library:
        if e['lang'] == 'SQL' and e['id'] != 'sql-practice-table':
            db.execute(e['cmd']).fetchall()
    # The practice data hides one attack. The queries should find it.
    assert db.execute(by_id['sql-spray']).fetchall() == [('203.0.113.9', 4, 4)]
    assert db.execute(by_id['sql-fail-then-success']).fetchall() == [('2026-01-05 22:14', 'jo', '203.0.113.9', 4)]
    db.commit()
    db.close()

    line = 'Jan 5 host sshd[1]: Failed password for invalid user bob from 203.0.113.9 port 22 ssh2\n'
    (tmp / 'auth.log').write_text(line * 3, encoding='utf-8')
    (tmp / 'bad_ips.txt').write_text('203.0.113.9\n', encoding='utf-8')
    (tmp / 'logins.csv').write_text('user,result\nalex,failed\n', encoding='utf-8')
    (tmp / 'events.jsonl').write_text('{"time": 1, "user": "alex", "action": "login"}\n', encoding='utf-8')
    (tmp / 'sample.exe').write_bytes(b'not a real program')
    for e in library:
        if e['lang'] == 'Python':
            run = subprocess.run([sys.executable, '-c', e['cmd']], cwd=tmp, capture_output=True, text=True, timeout=30)
            if run.returncode or not run.stdout.strip():
                failed += 1
                print('FAILED', e['id'], run.stderr[-300:])

print('Some examples failed' if failed else 'All SQL and Python examples ran')
sys.exit(1 if failed else 0)
