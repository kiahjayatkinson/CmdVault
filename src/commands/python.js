// Python scripts, standard library only. Same fields as powershell.js.
LIB.push(...[
{id:'py-help', t:'Get help on anything', c:'start', lv:1, s:'read',
 cmd:r`help({{Name=str.split}})`,
 d:'Shows the built-in manual. Start Python by typing python, then try this at the >>> prompt.',
 b:[['help(…)','Opens the manual for whatever is in the brackets.'],['{{Name}}','A function, type or module.']],
 look:'Press q to leave a long help page. dir(something) lists what you can do with it.',
 k:'manual docs learn how to use', rel:['py-read-file']},
{id:'py-read-file', t:'Read a file line by line', c:'files', lv:1, s:'read',
 cmd:r`with open(r'{{File=auth.log}}', encoding='utf-8', errors='replace') as f:
    for line in f:
        print(line.strip())`,
 d:'The starting point for almost every log script.',
 b:[['with open(…) as f:','Opens the file and closes it for you afterwards.'],["r'{{File}}'",'The r means backslashes in Windows paths are left alone.'],["errors='replace'",'Carries on if the file has odd characters, which logs often do.'],['for line in f:','Repeats the indented lines once per line of the file.'],['line.strip()','Removes the line break and spaces at the ends.']],
 n:'Indentation matters in Python. Use four spaces per level.',
 k:'open text log loop', rel:['py-search','py-count']},
{id:'py-search', t:'Find lines containing a word', c:'files', lv:1, s:'read',
 cmd:r`with open(r'{{File=auth.log}}', encoding='utf-8', errors='replace') as f:
    for number, line in enumerate(f, start=1):
        if '{{Word=failed}}' in line.lower():
            print(number, line.strip())`,
 d:'A small version of grep, with line numbers.',
 b:[['enumerate(f, start=1)','Gives you a line number along with each line.'],["if '{{Word}}' in line.lower():",'Makes the line lower case first, so capitals do not matter. Type your word in lower case.'],['print(number, …)','Shows the match.']],
 k:'grep search text contents', rel:['py-read-file','py-ips']},
{id:'py-count', t:'Count repeated items', c:'filter', lv:1, s:'read',
 cmd:r`from collections import Counter

names = ['alex', 'sam', 'alex', 'root', 'alex']
for name, count in Counter(names).most_common({{How many=10}}):
    print(count, name)`,
 d:'Counter does the tallying for you. Swap the list for anything you collect from a log.',
 b:[['from collections import Counter','Loads a tool that comes with Python.'],['Counter(names)','Counts how often each item appears.'],['.most_common({{How many}})','The top {{How many}}, biggest first.']],
 k:'group total tally how many frequency top', rel:['py-failed-ssh']},
{id:'py-csv', t:'Read a CSV and filter it', c:'filter', lv:1, s:'read',
 cmd:r`import csv

with open(r'{{File=logins.csv}}', newline='', encoding='utf-8-sig') as f:
    for row in csv.DictReader(f):
        if row['{{Column=result}}'] == '{{Value=failed}}':
            print(row)`,
 d:'Reads each row as a set of named values, using the header line for the names.',
 b:[['csv.DictReader(f)','Turns each row into a dictionary.'],["row['{{Column}}']",'Gets the value from that column.'],["encoding='utf-8-sig'",'Copes with the hidden marker Excel puts at the start of files.']],
 n:'KeyError means the column name does not match the header exactly.',
 k:'excel spreadsheet open load parse', rel:['py-count','py-json']},
{id:'py-json', t:'Read a log where each line is JSON', c:'events', lv:2, s:'read',
 cmd:r`import json

with open(r'{{File=events.jsonl}}', encoding='utf-8') as f:
    for line in f:
        if line.strip():
            event = json.loads(line)
            print(event.get('time'), event.get('user'), event.get('action'))`,
 d:'Many cloud and security tools export logs this way.',
 b:[['if line.strip():','Skips blank lines.'],['json.loads(line)','Turns the text into a dictionary.'],["event.get('user')",'Gets a value, or None if it is missing. Safer than square brackets.']],
 look:'Change time, user and action to match the fields in your log.',
 k:'jsonl parse export cloud api', tags:['Security+ 4.9'], rel:['py-csv']},
{id:'py-failed-ssh', t:'Count failed SSH logins by address', c:'events', lv:2, s:'read',
 cmd:r`import re
from collections import Counter

pattern = re.compile(r'Failed password for (?:invalid user )?(\S+) from (\S+)')
sources = Counter()

with open(r'{{File=auth.log}}', encoding='utf-8', errors='replace') as f:
    for line in f:
        match = pattern.search(line)
        if match:
            user, address = match.groups()
            sources[address] += 1

for address, count in sources.most_common(10):
    print(count, address)`,
 d:'Reads a Linux login log and ranks the addresses guessing passwords.',
 b:[["re.compile(r'…')",'A regular expression: a pattern to search for.'],['(\\S+)','Captures a run of characters with no spaces. The first is the user, the second is the address.'],['(?:invalid user )?','This bit may or may not be there.'],['match.groups()','Hands back the captured pieces.'],['sources[address] += 1','Adds one to that address\'s total.']],
 look:'Change sources[address] to sources[user] to see which accounts are targeted.',
 k:'who failed to log in brute force parse auth log', tags:['ATT&CK T1110','Security+ 4.7'], rel:['py-count','py-ips']},
{id:'py-port', t:'Test whether a port is reachable', c:'network', lv:2, s:'read',
 cmd:r`import socket

try:
    with socket.create_connection(('{{Host=example.com}}', {{Port=443}}), timeout=3):
        print('Open')
except OSError as error:
    print('Not reachable:', error)`,
 d:'Tries to connect to one port on one machine.',
 b:[['try: … except:','Runs the first part, and handles it if something goes wrong.'],['socket.create_connection(…)','Opens a TCP connection.'],['timeout=3','Gives up after 3 seconds.']],
 n:'This sends traffic to the target. Only test systems you are allowed to.',
 k:'connect open port internet socket', rel:['py-private-ip']},
{id:'py-private-ip', t:'Tell private and public addresses apart', c:'network', lv:1, s:'read',
 cmd:r`import ipaddress

for text in ['192.168.1.20', '8.8.8.8', '10.0.0.5']:
    address = ipaddress.ip_address(text)
    print(text, 'public' if address.is_global else 'not public')`,
 d:'Useful for ignoring internal traffic when you go through a log.',
 b:[['ipaddress.ip_address(text)','Checks the text is a real address and understands it.'],['address.is_global','True if it is reachable on the internet.'],["'public' if … else …",'A one-line choice between two values.']],
 k:'ip internal external network lan', rel:['py-ips','py-ioc']},
{id:'py-safe-sql', t:'Query a database safely', c:'security', lv:2, s:'read',
 cmd:r`import sqlite3

name = "{{User name=alex}}"
db = sqlite3.connect(r'{{Database=practice.db}}')
rows = db.execute('SELECT time, source_ip, result FROM logins WHERE username = ?', (name,))
for row in rows:
    print(row)
db.close()`,
 d:'Uses a placeholder so user input can never become part of the command. This is how SQL injection is prevented.',
 b:[['sqlite3.connect(…)','Opens a database file.'],['WHERE username = ?','The ? is a gap to be filled safely.'],['(name,)','The value for the gap. The comma is needed even for one value.']],
 look:'If you ever see a query built by joining text with + or an f-string, that is the mistake attackers look for.',
 n:'Expects the practice table from the SQL section. SQLite creates an empty file if the name is wrong.',
 k:'sql injection sqli parameter secure coding', tags:['ATT&CK T1190','Security+ 2.3'], rel:['py-csv','sql-practice-table']},
{id:'py-ips', t:'Pull every IP address out of a file', c:'investigate', lv:2, s:'read',
 cmd:r`import re
from pathlib import Path

text = Path(r'{{File=auth.log}}').read_text(encoding='utf-8', errors='replace')
found = set(re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', text))
for address in sorted(found):
    print(address)`,
 d:'Collects IPv4 addresses from any text, without repeats.',
 b:[['Path(…).read_text(…)','Reads the whole file at once.'],["re.findall(r'…', text)",'Returns every match of the pattern.'],['\\d{1,3}\\.','One to three digits, then a dot.'],['set(…)','Removes repeats.']],
 look:'Version numbers such as 10.2.3.4 look the same, so check anything odd.',
 k:'extract ioc indicator regex address', tags:['Security+ 4.9'], rel:['py-ioc','py-private-ip']},
{id:'py-ioc', t:'Check a log against a list of bad addresses', c:'investigate', lv:2, s:'read',
 cmd:r`import re
from pathlib import Path

bad = set(Path(r'{{Bad address list=bad_ips.txt}}').read_text(encoding='utf-8').split())
with open(r'{{Log file=auth.log}}', encoding='utf-8', errors='replace') as f:
    for number, line in enumerate(f, start=1):
        hits = bad & set(re.findall(r'[\d.]+\d', line))
        if hits:
            print(number, hits, line.strip())`,
 d:'Flags every log line that mentions an address on your list. The list is a text file with one address per line.',
 b:[['.split()','Breaks the list into separate addresses.'],['set(…)','A collection with very fast lookups.'],['bad & set(…)','Keeps only what appears in both.']],
 look:'Any match. Then check what else that address did.',
 k:'ioc indicator threat intelligence blocklist match', tags:['Security+ 4.4'], rel:['py-ips']},
{id:'py-hash', t:'Get a file\'s hash', c:'investigate', lv:1, s:'read',
 cmd:r`import hashlib
from pathlib import Path

data = Path(r'{{File=sample.exe}}').read_bytes()
print(hashlib.sha256(data).hexdigest())`,
 d:'Makes the same SHA256 fingerprint as Get-FileHash or sha256sum.',
 b:[['read_bytes()','Reads the raw contents. It does not run the file.'],['hashlib.sha256(data)','Calculates the hash.'],['.hexdigest()','Shows it as the usual 64 letters and numbers.']],
 n:'Loads the whole file into memory, so it is not suited to very large files.',
 k:'checksum sha256 fingerprint virustotal', tags:['Security+ 1.4'], rel:['py-ioc']},
{id:'py-decode', t:'Decode Base64 text', c:'investigate', lv:1, s:'read',
 cmd:r`import base64

data = base64.b64decode('{{Encoded text=RwBlAHQALQBEAGEAdABlAA==}}')
print(data.decode('{{Text type=utf-16-le}}', errors='replace'))`,
 d:'Turns Base64 back into readable text. It only decodes; it does not run anything.',
 b:[['base64.b64decode(…)','Turns the text into raw bytes.'],["data.decode('{{Text type}}')",'Turns bytes into letters. Use utf-16-le for encoded PowerShell and utf-8 for most other text.']],
 look:'The sample decodes to Get-Date. If the result is gibberish, try the other text type.',
 k:'base64 encoded obfuscated powershell decode', tags:['ATT&CK T1027','ATT&CK T1140'], rel:['py-hash']}
].map(e => ({lang: 'Python', ...e})));
