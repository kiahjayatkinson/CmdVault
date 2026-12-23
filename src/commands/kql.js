// KQL for Microsoft Sentinel and Defender advanced hunting. Same fields as powershell.js.
LIB.push(...[
{id:'kql-sample', t:'Look at a few rows of a table', c:'start', lv:1, s:'read',
 cmd:r`{{Table=SecurityEvent}}
| take {{Rows=10}}`,
 d:'The first thing to run on any table you have not used before.',
 b:[['{{Table}}','Every query starts with a table name.'],['|','The pipe sends rows into the next step, just like PowerShell.'],['take {{Rows}}','Returns any {{Rows}} rows. They are not the newest ones.']],
 look:'Which columns are filled in, and what the values look like.',
 k:'preview first example rows data limit', rel:['kql-columns','kql-where']},
{id:'kql-columns', t:'See what columns a table has', c:'start', lv:1, s:'read',
 cmd:r`{{Table=SigninLogs}}
| getschema
| project ColumnName, ColumnType`,
 d:'Lists every column and its type. This is KQL\'s version of Get-Member.',
 b:[['getschema','Describes the table instead of showing its rows.'],['project','Chooses which columns to show.']],
 look:'The type matters. A number stored as a string needs quotes when you compare it.',
 k:'schema properties fields columns structure type', rel:['kql-sample']},
{id:'kql-search', t:'Search tables for a word', c:'start', lv:1, s:'read',
 cmd:r`search in (SigninLogs, SecurityEvent) "{{Word=<account name>}}"
| where TimeGenerated > ago({{Days=1}}d)
| take 50`,
 d:'Finds a name or address when you do not know which column it is in.',
 b:[['search in (…)','Looks through every column of the tables listed.'],['where TimeGenerated > ago({{Days}}d)','Only the last {{Days}} day(s).'],['take 50','Stops at 50 rows.']],
 n:'This is slow on big tables. Once you know the column, use where instead.',
 k:'find text anywhere user ip', rel:['kql-where']},
{id:'kql-where', t:'Filter rows and choose columns', c:'filter', lv:1, s:'read',
 cmd:r`SecurityEvent
| where TimeGenerated > ago({{Hours=24}}h)
| where EventID == {{Event ID=4624}}
| project TimeGenerated, Computer, TargetAccount, IpAddress, LogonType`,
 d:'The basic shape of nearly every query: table, time, filter, columns.',
 b:[['where TimeGenerated > ago({{Hours}}h)','Always filter by time first. It makes everything after it faster.'],['where EventID == {{Event ID}}','== means equals. Other tests include !=, has and contains.'],['project …','Keeps only these columns.']],
 k:'where filter select columns equals', rel:['kql-summarize','kql-sample']},
{id:'kql-summarize', t:'Count and group results', c:'filter', lv:1, s:'read',
 cmd:r`SecurityEvent
| where TimeGenerated > ago({{Hours=24}}h)
| summarize Events = count() by EventID, Activity
| order by Events desc`,
 d:'Shows which events happen most. summarize is the operator you will use most in a SOC.',
 b:[['summarize … by …','Squashes many rows into one per group.'],['Events = count()','Counts the rows and names the column.'],['by EventID, Activity','One row for each combination.'],['order by Events desc','Biggest first.']],
 k:'group total how many tally summary top', rel:['kql-timechart','kql-where']},
{id:'kql-timechart', t:'Chart activity over time', c:'filter', lv:2, s:'read',
 cmd:r`SigninLogs
| where TimeGenerated > ago({{Days=7}}d)
| summarize Signins = count() by bin(TimeGenerated, 1h)
| render timechart`,
 d:'Draws a line chart, so spikes are easy to see.',
 b:[['bin(TimeGenerated, 1h)','Rounds each time down to the hour, so events fall into hourly groups.'],['render timechart','Draws the chart. It must be the last line.']],
 look:'Spikes, or activity at hours when nobody works.',
 k:'graph chart trend spike timeline plot', tags:['Security+ 4.4'], rel:['kql-summarize']},
{id:'kql-failed-windows', t:'Failed Windows logins by account', c:'events', lv:1, s:'read',
 cmd:r`SecurityEvent
| where TimeGenerated > ago({{Hours=24}}h)
| where EventID == 4625
| summarize Failures = count() by TargetAccount, IpAddress, Computer
| order by Failures desc`,
 d:'Counts event 4625 across every server sending logs to Sentinel.',
 b:[['EventID == 4625','"An account failed to log on". The same ID you search for in PowerShell.'],['summarize Failures = count() by …','One row per account, source and computer.'],['order by Failures desc','Most failures first.']],
 look:'One account with many failures (brute force), or one address against many accounts (spraying).',
 k:'who failed to log in sign in logon wrong password brute force 4625', tags:['ATT&CK T1110','Security+ 2.4'], rel:['kql-failed-signins','kql-spray']},
{id:'kql-failed-signins', t:'Failed Microsoft 365 sign-ins', c:'events', lv:1, s:'read',
 cmd:r`SigninLogs
| where TimeGenerated > ago({{Hours=24}}h)
| where ResultType != "0"
| summarize Failures = count() by UserPrincipalName, IPAddress, ResultType, ResultDescription
| order by Failures desc`,
 d:'Shows cloud sign-ins that did not succeed, and why.',
 b:[['SigninLogs','Interactive sign-ins to Microsoft Entra ID, which covers Microsoft 365.'],['ResultType != "0"','0 means success. It is stored as text, so it needs quotes.'],['ResultDescription','The reason in words.']],
 look:'50126 is a wrong password, 50053 is a locked account or blocked address. Some codes only mean the user was asked for something, such as MFA, so not every row is a problem.',
 k:'who failed to log in office azure entra cloud password', tags:['ATT&CK T1110','Security+ 2.4'], rel:['kql-spray','kql-fail-then-success']},
{id:'kql-spray', t:'Detect password spraying', c:'events', lv:2, s:'read',
 cmd:r`SigninLogs
| where TimeGenerated > ago({{Hours=24}}h)
| where ResultType == "50126"
| summarize Accounts = dcount(UserPrincipalName), Attempts = count() by IPAddress
| where Accounts >= {{Minimum accounts=10}}
| order by Accounts desc`,
 d:'Finds one address trying passwords against many accounts.',
 b:[['ResultType == "50126"','Wrong user name or password.'],['dcount(UserPrincipalName)','Counts different accounts, not attempts.'],['where Accounts >= {{Minimum accounts}}','A filter after summarize acts on the totals.']],
 look:'Many accounts with one or two attempts each. Attackers keep it low to avoid lockouts.',
 n:'A shared office address can look the same. Check who owns the IP before raising it.',
 k:'brute force detection rule attack login', tags:['ATT&CK T1110.003','Security+ 4.4'], rel:['kql-failed-signins','kql-fail-then-success']},
{id:'kql-fail-then-success', t:'Find a login that worked after many failures', c:'events', lv:3, s:'read',
 cmd:r`let Failed = SigninLogs
| where TimeGenerated > ago({{Hours=24}}h)
| where ResultType == "50126"
| summarize Failures = count(), LastFailure = max(TimeGenerated) by UserPrincipalName, IPAddress
| where Failures >= {{Minimum failures=5}};
SigninLogs
| where TimeGenerated > ago({{Hours}}h)
| where ResultType == "0"
| join kind=inner Failed on UserPrincipalName, IPAddress
| where TimeGenerated > LastFailure
| project TimeGenerated, UserPrincipalName, IPAddress, Failures`,
 d:'Shows password guessing that may have worked. These are the ones to act on first.',
 b:[['let Failed = … ;','Saves the first query under a name. The semicolon ends it.'],['max(TimeGenerated)','The time of the last failure.'],['join kind=inner Failed on …','Keeps successes where the same user and address also appear in the failed list.'],['where TimeGenerated > LastFailure','The success came after the failures.']],
 look:'Anyone listed. It may be someone who forgot their password, so check the address and device before acting.',
 k:'compromised account brute force success join correlate', tags:['ATT&CK T1110','ATT&CK T1078'], rel:['kql-spray','kql-countries']},
{id:'kql-countries', t:'Users signing in from more than one country', c:'events', lv:2, s:'read',
 cmd:r`SigninLogs
| where TimeGenerated > ago({{Hours=24}}h)
| where ResultType == "0"
| summarize Countries = dcount(Location), Seen = make_set(Location) by UserPrincipalName
| where Countries > 1
| order by Countries desc`,
 d:'A simple version of an impossible travel check.',
 b:[['dcount(Location)','How many different countries.'],['make_set(Location)','The list of them, without repeats.'],['where Countries > 1','Only users seen in two or more.']],
 look:'Countries nobody at the company travels to. VPNs and mobile networks cause plenty of false alarms.',
 k:'impossible travel location geo foreign overseas login', tags:['ATT&CK T1078','Security+ 2.4'], rel:['kql-fail-then-success']},
{id:'kql-log-cleared', t:'Check whether a Security log was cleared', c:'events', lv:1, s:'read',
 cmd:r`SecurityEvent
| where TimeGenerated > ago({{Days=30}}d)
| where EventID == 1102
| project TimeGenerated, Computer, Account, Activity`,
 d:'Finds any computer where someone wiped the Security log.',
 b:[['EventID == 1102','"The audit log was cleared".'],['project …','When, where and who.']],
 look:'Any result needs an explanation. The copies already sent to Sentinel are not affected.',
 k:'wiped deleted logs tamper cover tracks 1102', tags:['Security+ 2.4'], rel:['kql-new-accounts']},
{id:'kql-new-accounts', t:'New accounts and group changes', c:'users', lv:2, s:'read',
 cmd:r`SecurityEvent
| where TimeGenerated > ago({{Days=7}}d)
| where EventID in (4720, 4728, 4732, 4756)
| project TimeGenerated, Computer, Activity, SubjectAccount, TargetAccount, MemberSid
| order by TimeGenerated desc`,
 d:'Shows Windows accounts being created or added to groups.',
 b:[['EventID in (…)','Matches any ID in the list. 4720 is account created; the others are member added to a group.'],['SubjectAccount','Who made the change.'],['TargetAccount','What was changed: the new account, or the group.']],
 look:'Changes made outside normal hours, or by someone who does not manage accounts.',
 k:'created user added admin persistence 4720 4732', tags:['ATT&CK T1136','ATT&CK T1098'], rel:['kql-role-changes']},
{id:'kql-role-changes', t:'Find new admins in Microsoft 365', c:'users', lv:2, s:'read',
 cmd:r`AuditLogs
| where TimeGenerated > ago({{Days=7}}d)
| where OperationName has "Add member to role"
| extend Actor = tostring(InitiatedBy.user.userPrincipalName), Target = tostring(TargetResources[0].userPrincipalName)
| project TimeGenerated, OperationName, Actor, Target`,
 d:'Shows people being given admin roles in Microsoft Entra ID.',
 b:[['AuditLogs','Changes made in Entra ID.'],['has "…"','Contains these words.'],['extend','Adds a new column.'],['InitiatedBy.user.userPrincipalName','Reaches inside nested data, one dot at a time.'],['tostring(…)','Turns the value into plain text.']],
 look:'Roles given out by someone unexpected, or to a new account. A blank Actor usually means an app made the change.',
 k:'admin privileged role entra azure group change', tags:['ATT&CK T1098','Security+ 4.6'], rel:['kql-new-accounts']},
{id:'kql-incidents', t:'List open incidents', c:'security', lv:2, s:'read',
 cmd:r`SecurityIncident
| summarize arg_max(TimeGenerated, *) by IncidentNumber
| where Status != "Closed"
| project IncidentNumber, Title, Severity, Status, CreatedTime
| order by CreatedTime desc`,
 d:'Shows Sentinel incidents that still need work.',
 b:[['SecurityIncident','Gets a new row every time an incident changes.'],['arg_max(TimeGenerated, *) by IncidentNumber','Keeps only the latest row for each incident.'],['where Status != "Closed"','New and active ones only.']],
 k:'alerts tickets queue triage open sentinel', tags:['Security+ 4.8'], rel:['kql-summarize']},
{id:'kql-outbound', t:'Scripts connecting to the internet', c:'network', lv:2, s:'read',
 cmd:r`DeviceNetworkEvents
| where Timestamp > ago({{Hours=24}}h)
| where RemoteIPType == "Public"
| where InitiatingProcessFileName in~ ("powershell.exe", "wscript.exe", "cscript.exe", "mshta.exe")
| project Timestamp, DeviceName, InitiatingProcessFileName, RemoteIP, RemoteUrl, RemotePort`,
 d:'Finds script tools contacting outside addresses, a common sign of malware downloading more code.',
 b:[['DeviceNetworkEvents','Network activity from computers running Defender for Endpoint.'],['RemoteIPType == "Public"','Internet addresses only.'],['in~ (…)','Matches any in the list. The ~ ignores capitals.']],
 look:'Addresses you cannot link to a known tool. Admin scripts and updaters do this legitimately.',
 n:'Defender tables use Timestamp. Sentinel tables use TimeGenerated.',
 k:'internet online c2 beacon command and control download connection powershell', tags:['ATT&CK T1071','ATT&CK T1059'], rel:['kql-encoded-powershell']},
{id:'kql-encoded-powershell', t:'Find encoded PowerShell commands', c:'investigate', lv:2, s:'read',
 cmd:r`DeviceProcessEvents
| where Timestamp > ago({{Days=7}}d)
| where FileName in~ ("powershell.exe", "pwsh.exe")
| where ProcessCommandLine has_any ("-enc", "-encodedcommand", "frombase64string")
| project Timestamp, DeviceName, AccountName, InitiatingProcessFileName, ProcessCommandLine`,
 d:'Looks for PowerShell started with hidden or encoded code.',
 b:[['DeviceProcessEvents','Every process start on computers running Defender for Endpoint.'],['has_any (…)','Contains at least one of these words. It ignores capitals.'],['InitiatingProcessFileName','What launched PowerShell.']],
 look:'Copy the encoded part into a decoder to read it. Some management tools use encoding normally.',
 k:'base64 encoded obfuscated malicious script hidden', tags:['ATT&CK T1059.001','ATT&CK T1027'], rel:['kql-office-child','kql-outbound']},
{id:'kql-office-child', t:'Find Office apps starting script tools', c:'investigate', lv:2, s:'read',
 cmd:r`DeviceProcessEvents
| where Timestamp > ago({{Days=7}}d)
| where InitiatingProcessFileName in~ ("winword.exe", "excel.exe", "powerpnt.exe", "outlook.exe")
| where FileName in~ ("powershell.exe", "cmd.exe", "wscript.exe", "mshta.exe")
| project Timestamp, DeviceName, AccountName, InitiatingProcessFileName, FileName, ProcessCommandLine`,
 d:'Word or Excel starting PowerShell is a classic sign of a malicious document.',
 b:[['InitiatingProcessFileName','The parent: what did the launching.'],['FileName','The child: what was launched.'],['ProcessCommandLine','Exactly what it was told to do.']],
 look:'Any result is worth opening. Some add-ins do this, so check whether it repeats across many users.',
 k:'phishing macro document word excel parent child process', tags:['ATT&CK T1204','ATT&CK T1059'], rel:['kql-encoded-powershell','kql-hash']},
{id:'kql-hash', t:'Find every computer that has a file', c:'investigate', lv:1, s:'read',
 cmd:r`DeviceFileEvents
| where Timestamp > ago({{Days=30}}d)
| where SHA256 == "{{File hash=<paste SHA256 hash>}}"
| summarize FirstSeen = min(Timestamp), LastSeen = max(Timestamp) by DeviceName, FileName, FolderPath`,
 d:'Searches by hash, so it finds the file even if it was renamed.',
 b:[['DeviceFileEvents','File activity from Defender for Endpoint.'],['SHA256 == "…"','An exact match on the fingerprint.'],['min(…) and max(…)','When it was first and last seen on each computer.']],
 look:'The earliest FirstSeen. That computer may be where it started.',
 k:'hash sha256 ioc file spread scope malware', tags:['Security+ 4.8'], rel:['kql-office-child']}
].map(e => ({lang: 'KQL', ...e})));
