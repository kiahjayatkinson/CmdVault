// SQL, written for SQLite and tested there. Same fields as powershell.js.
LIB.push(...[
{id:'sql-practice-table', t:'Make a practice table', c:'start', lv:1, s:'change',
 cmd:r`CREATE TABLE logins (time TEXT, username TEXT, source_ip TEXT, country TEXT, result TEXT);
INSERT INTO logins VALUES
('2026-01-05 08:58', 'alex', '192.168.1.20', 'AU', 'success'),
('2026-01-05 09:02', 'sam', '192.168.1.31', 'AU', 'success'),
('2026-01-05 22:10', 'alex', '203.0.113.9', 'NL', 'failed'),
('2026-01-05 22:11', 'sam', '203.0.113.9', 'NL', 'failed'),
('2026-01-05 22:11', 'jo', '203.0.113.9', 'NL', 'failed'),
('2026-01-05 22:12', 'root', '203.0.113.9', 'NL', 'failed'),
('2026-01-05 22:14', 'jo', '203.0.113.9', 'NL', 'success'),
('2026-01-06 08:47', 'sam', '192.168.1.31', 'AU', 'failed'),
('2026-01-06 08:48', 'sam', '192.168.1.31', 'AU', 'success');`,
 d:'Creates a small set of made-up logins. Every other SQL command here works on it.',
 b:[['CREATE TABLE logins (…)','Makes a table and names its columns. TEXT is the type.'],['INSERT INTO logins VALUES','Adds rows.'],["('2026-01-05 08:58', 'alex', …)",'One row, with values in the same order as the columns.']],
 look:'There is an attack hidden in this data. See if you can find it before opening the Event logs section.',
 n:'Run it once in a practice database. Running it again gives an error because the table already exists.',
 k:'sample data setup create insert example', rel:['sql-select']},
{id:'sql-select', t:'Look at a few rows of a table', c:'start', lv:1, s:'read',
 cmd:r`SELECT *
FROM logins
LIMIT {{Rows=10}};`,
 d:'The first thing to run on any table.',
 b:[['SELECT *','The star means every column.'],['FROM logins','Which table.'],['LIMIT {{Rows}}','Stops after {{Rows}} rows. SQL Server uses SELECT TOP {{Rows}} instead.']],
 k:'preview first sample rows data', rel:['sql-where','sql-practice-table']},
{id:'sql-where', t:'Filter rows and choose columns', c:'filter', lv:1, s:'read',
 cmd:r`SELECT time, username, source_ip
FROM logins
WHERE result = '{{Result=failed}}'
ORDER BY time DESC;`,
 d:'The basic shape of nearly every query.',
 b:[['SELECT time, username, source_ip','The columns you want.'],["WHERE result = '{{Result}}'",'Only rows that match. Text goes in single quotes.'],['ORDER BY time DESC','Newest first. ASC is oldest first.']],
 k:'where filter sort order columns', rel:['sql-and-in','sql-group']},
{id:'sql-and-in', t:'Combine several filters', c:'filter', lv:1, s:'read',
 cmd:r`SELECT *
FROM logins
WHERE result = 'failed'
  AND username IN ('alex', 'sam')
  AND time >= '{{From date=2026-01-05}}';`,
 d:'All the conditions must be true for a row to show.',
 b:[['AND','Both sides must be true. OR needs only one.'],["IN ('alex', 'sam')",'Matches anything in the list.'],["time >= '{{From date}}'",'On or after this date.']],
 n:'When you mix AND with OR, use brackets to show which goes together.',
 k:'multiple conditions between dates list', rel:['sql-where','sql-like']},
{id:'sql-like', t:'Search for part of a value', c:'filter', lv:1, s:'read',
 cmd:r`SELECT *
FROM logins
WHERE source_ip LIKE '{{Pattern=192.168.%}}';`,
 d:'Finds values that match a pattern.',
 b:[['LIKE','Compares using wildcards.'],["'{{Pattern}}'",'% stands for any number of characters. _ stands for exactly one.']],
 k:'wildcard contains starts with text match ip', rel:['sql-where']},
{id:'sql-group', t:'Count and group results', c:'filter', lv:1, s:'read',
 cmd:r`SELECT result, COUNT(*) AS total
FROM logins
GROUP BY result
ORDER BY total DESC;`,
 d:'Counts how many rows there are of each kind.',
 b:[['COUNT(*)','Counts rows.'],['AS total','Names the new column.'],['GROUP BY result','One line for each different result.']],
 k:'count total how many tally summary', rel:['sql-failed-by-user','sql-having']},
{id:'sql-having', t:'Filter on a total', c:'filter', lv:2, s:'read',
 cmd:r`SELECT username, COUNT(*) AS attempts
FROM logins
GROUP BY username
HAVING COUNT(*) >= {{Minimum=3}};`,
 d:'Shows only groups above a threshold.',
 b:[['GROUP BY username','One line per user.'],['HAVING','Like WHERE, but it runs after the counting. WHERE cannot see totals.']],
 k:'threshold more than count where', rel:['sql-group','sql-spray']},
{id:'sql-failed-by-user', t:'Failed logins by account', c:'events', lv:1, s:'read',
 cmd:r`SELECT username, COUNT(*) AS failures, MIN(time) AS first_seen, MAX(time) AS last_seen
FROM logins
WHERE result = 'failed'
GROUP BY username
ORDER BY failures DESC;`,
 d:'Shows which accounts have the most failed logins, and when they happened.',
 b:[["WHERE result = 'failed'",'Filters first, before any counting.'],['MIN(time) and MAX(time)','The first and last time for each user.'],['GROUP BY username','One line per user.']],
 look:'Many failures close together on one account suggests brute force.',
 k:'who failed to log in sign in wrong password brute force', tags:['ATT&CK T1110','Security+ 2.4'], rel:['sql-spray','sql-fail-then-success']},
{id:'sql-spray', t:'Detect password spraying', c:'events', lv:2, s:'read',
 cmd:r`SELECT source_ip, COUNT(DISTINCT username) AS accounts, COUNT(*) AS attempts
FROM logins
WHERE result = 'failed'
GROUP BY source_ip
HAVING COUNT(DISTINCT username) >= {{Minimum accounts=3}};`,
 d:'Finds one address trying many accounts.',
 b:[['COUNT(DISTINCT username)','Counts different accounts, not attempts.'],['GROUP BY source_ip','One line per address.'],['HAVING …','Keeps addresses that tried at least {{Minimum accounts}} accounts.']],
 look:'In the practice data, 203.0.113.9 tried four accounts.',
 k:'brute force attack detection login', tags:['ATT&CK T1110.003','Security+ 4.4'], rel:['sql-failed-by-user','sql-fail-then-success']},
{id:'sql-fail-then-success', t:'Find a login that worked after failures', c:'events', lv:3, s:'read',
 cmd:r`SELECT s.time, s.username, s.source_ip, COUNT(*) AS earlier_failures
FROM logins AS s
JOIN logins AS f
  ON f.source_ip = s.source_ip
 AND f.time < s.time
WHERE s.result = 'success'
  AND f.result = 'failed'
GROUP BY s.time, s.username, s.source_ip
HAVING COUNT(*) >= {{Minimum failures=3}};`,
 d:'Finds an address that failed several times, then got in.',
 b:[['logins AS s … logins AS f','Uses the same table twice: s for successes, f for failures.'],['JOIN … ON …','Pairs each success with failures from the same address.'],['f.time < s.time','Only failures that came first.'],['HAVING COUNT(*) >= {{Minimum failures}}','At least {{Minimum failures}} of them.']],
 look:'In the practice data, jo\'s account was opened from 203.0.113.9 after four failures. That is the hidden attack.',
 k:'compromised account join correlate success', tags:['ATT&CK T1110','ATT&CK T1078'], rel:['sql-spray']},
{id:'sql-countries', t:'Users seen in more than one country', c:'events', lv:2, s:'read',
 cmd:r`SELECT username, COUNT(DISTINCT country) AS countries, GROUP_CONCAT(DISTINCT country) AS seen
FROM logins
WHERE result = 'success'
GROUP BY username
HAVING COUNT(DISTINCT country) > 1;`,
 d:'A simple travel check. With the practice data it finds nothing until you remove the WHERE line.',
 b:[['COUNT(DISTINCT country)','How many different countries.'],['GROUP_CONCAT(DISTINCT country)','Joins them into one list. Other databases call this STRING_AGG.']],
 k:'impossible travel location geo foreign', tags:['ATT&CK T1078','Security+ 2.4'], rel:['sql-fail-then-success']},
{id:'sql-users', t:'List every account seen in the log', c:'users', lv:1, s:'read',
 cmd:r`SELECT DISTINCT username
FROM logins
ORDER BY username;`,
 d:'Shows each name once.',
 b:[['DISTINCT','Removes repeats.'],['ORDER BY username','Alphabetical.']],
 look:'Names that should not exist, such as root or test.',
 k:'unique accounts names list', tags:['Security+ 4.6'], rel:['sql-group']},
{id:'sql-delete-check', t:'Check what a delete would remove', c:'security', lv:1, s:'read',
 cmd:r`SELECT COUNT(*) AS would_be_deleted
FROM logins
WHERE time < '{{Before date=2026-01-06}}';`,
 d:'Before changing data, run the same WHERE with SELECT. If the number is what you expect, the WHERE is right.',
 b:[['SELECT COUNT(*)','Counts rows without touching them.'],["WHERE time < '{{Before date}}'",'The exact condition you plan to use with DELETE.']],
 n:'DELETE or UPDATE without a WHERE changes every row in the table.',
 k:'safe remove preview update mistake', rel:['sql-where']}
].map(e => ({lang: 'SQL', ...e})));
// The same job in different languages. Shown together inside a command.
window.JOBS = [
  ['variables', 'sh-variables'],
  ['nav-where', 'sh-nav-where'], ['nav-list', 'sh-nav-list'], ['nav-into', 'sh-nav-into'], ['nav-up', 'sh-nav-up'], ['nav-full-path', 'sh-nav-full'], ['nav-home', 'sh-nav-home'],
  ['nav-jump', 'sh-nav-back'], ['nav-spaces', 'sh-nav-spaces'], ['nav-slashes', 'sh-nav-top'], ['nav-exists', 'sh-nav-exists'], ['nav-resolve', 'sh-nav-resolve'], ['nav-make', 'sh-nav-make'], ['nav-clear', 'sh-nav-clear'], ['nav-run', 'sh-nav-run'],
  ['read-help', 'sh-manual', 'py-help'], ['find-command', 'sh-find-command'], ['see-properties', 'kql-columns'], ['command-history', 'sh-history'],
  ['kql-sample', 'sql-select'], ['list-folder', 'sh-list'], ['find-file', 'sh-find-file'], ['recent-files', 'sh-recent-files'],
  ['search-text', 'sh-search-text', 'py-search'], ['read-log-tail', 'sh-tail'], ['filter-running', 'kql-where', 'sql-where'],
  ['group-count', 'sh-count', 'kql-summarize', 'py-count', 'sql-group'], ['import-csv', 'py-csv'],
  ['computer-info', 'sh-system'], ['uptime', 'sh-uptime'], ['disk-space', 'sh-disk'], ['installed-updates', 'sh-updates'],
  ['top-processes', 'sh-top'], ['trace-parent', 'sh-process-tree'], ['stopped-auto-services', 'sh-failed-services'], ['restart-service', 'sh-restart-service'], ['stop-process', 'sh-stop-process'],
  ['ip-config', 'sh-ip'], ['wifi-nearby', 'sh-wifi'], ['test-port', 'sh-test-port', 'py-port'], ['dns-lookup', 'sh-dns'],
  ['listening-ports', 'sh-listening'], ['connections-with-process', 'sh-connections'],
  ['my-groups', 'sh-whoami'], ['local-admins', 'sh-sudoers'], ['new-accounts', 'kql-new-accounts'],
  ['failed-logins', 'sh-failed-ssh', 'kql-failed-windows', 'sql-failed-by-user'], ['failed-logins-by-account', 'sh-failed-by-ip', 'py-failed-ssh'],
  ['kql-spray', 'sql-spray'], ['kql-fail-then-success', 'sql-fail-then-success'], ['kql-countries', 'sql-countries'],
  ['successful-logins', 'sh-logins'], ['log-cleared', 'kql-log-cleared'], ['system-errors', 'sh-errors'],
  ['firewall-status', 'sh-firewall'], ['scheduled-tasks', 'sh-cron'], ['process-paths', 'sh-process-path'],
  ['file-hash', 'sh-hash', 'py-hash', 'kql-hash'], ['decode-base64', 'sh-decode', 'py-decode'], ['powershell-processes', 'kql-encoded-powershell'],
  ['delete-preview', 'sql-delete-check']
];
