// Variations: the most useful things to swap in each PowerShell command.
// id: [[what to swap in, when you'd use it, how]]
// how is {Label: value} to change a fill-in box, [from, to] to change the command itself,
// or another command's id when that swap already has its own entry.
window.VARY = {
// ---------- Navigation
'nav-where': [
  ['Get-Location', 'The full name. You will see this one in scripts.', ['pwd', 'Get-Location']],
  ['.Path', 'Just the text of the path, for use inside a script.', ['pwd', '(Get-Location).Path']]],
'nav-list': [
  ['ls ..', 'Look in the folder above without moving there.', ['ls', 'ls ..']],
  ['Another folder', 'Look somewhere else without moving there.', ['ls', r`ls '{{Folder=C:\Users\Public}}'`]],
  ['-Directory', 'Only the folders you could move into.', ['ls', 'ls -Directory']],
  ['-Name', 'Only the names, without dates and sizes.', ['ls', 'ls -Name']],
  ['Hidden files', 'Include items Windows normally hides.', 'list-folder']],
'nav-into': [
  ['.\\Documents', 'Exactly the same place. The .\\ just says "starting from here".', {Folder: r`.\Documents`}],
  ['Two levels', 'Go down more than one folder at once.', {Folder: r`Documents\Reports`}]],
'nav-up': [
  ['..\\..', 'Up two folders.', ['..', r`..\..`]],
  ['..\\Downloads', 'Up one, then into a neighbouring folder.', ['..', r`..\{{Folder=Downloads}}`]],
  ['\\', 'Straight to the top of this drive.', ['..', '\\']]],
'nav-full-path': [
  ['C:\\Windows\\System32', 'Where most of the built-in Windows programs live.', {Path: r`C:\Windows\System32`}],
  ['C:\\Windows\\Temp', 'The shared temp folder. You may need admin to look inside.', {Path: r`C:\Windows\Temp`}]],
'nav-top': [
  ['\\', 'The very top of the drive.', {Path: '\\'}],
  ['\\Windows', 'The main Windows folder.', {Path: r`\Windows`}]],
'nav-home': [
  ['~\\Downloads', 'Straight to your downloads.', ['~', r`~\Downloads`]],
  ['$HOME', 'The same place, written the way scripts usually do it.', ['~', '$HOME']],
  ['$env:TEMP', 'Your temp folder, where installers and malware both leave files.', ['~', '$env:TEMP']]],
'nav-spaces': [
  ['Program Files (x86)', 'Where older 32-bit programs are installed. Brackets need the quotes too.', {Path: 'C:\\Program Files (x86)'}],
  ['Double quotes', 'Use these when the path has a variable in it. Single quotes would leave $HOME as plain text.', [r`'{{Path=C:\Program Files}}'`, r`"$HOME\{{Folder=My Files}}"`]]],
'nav-slashes': [
  ['Backslash', 'The normal Windows way.', ['C:/Users/Public', r`C:\Users\Public`]],
  ['ipconfig /all', 'Here the slash marks an option, not a folder.', ['cd C:/Users/Public', 'ipconfig /all']]],
'nav-drive': [
  ['C:', 'Back to the main Windows drive.', {Drive: 'C:'}],
  ['HKCU:', 'The registry works like a drive, so you can move around it the same way.', {Drive: 'HKCU:'}]],
'nav-exists': [
  ['-PathType Leaf', 'True only if it is a file.', [r`Public}}'`, r`Public}}' -PathType Leaf`]],
  ['-PathType Container', 'True only if it is a folder.', [r`Public}}'`, r`Public}}' -PathType Container`]]],
'nav-tree': [
  ['No /F', 'Only the folders. Much shorter.', [' /F', '']],
  ['/A', 'Uses plain characters, which look right when you save it to a text file.', ['/F', '/F /A']]],
'nav-open': [
  ['Another folder', 'Open somewhere else.', ['ii .', r`ii '{{Folder=C:\Users\Public}}'`]],
  ['explorer', 'Does the same by starting File Explorer directly.', ['ii', 'explorer']]],
'nav-make': [
  ['Several levels', 'Makes every folder in the path that is missing.', {Folder: r`Practice\2026\January`}],
  ['A new file', 'Makes an empty file instead of a folder.', [r`mkdir '{{Folder=Practice}}'`, r`New-Item -Path '{{File=notes.txt}}' -ItemType File`]]],
'nav-mode': [
  ['-Hidden', 'Only the hidden items.', ['-Force', '-Hidden']],
  ['-ReadOnly', 'Only the read-only items.', ['-Force', '-ReadOnly']],
  ['-System', 'Only the items Windows marks as its own.', ['-Force', '-System']]],
'nav-jump': [
  ['Pop-Location', 'Takes you back to where you were.', [r`Push-Location '{{Folder=C:\Windows}}'`, 'Pop-Location']],
  ['cd -', 'Goes back to the last folder. This needs PowerShell 7.', [r`Push-Location '{{Folder=C:\Windows}}'`, 'cd -']]],
'nav-run': [
  ['Read it first', 'Shows what the script would do, without running it.', [r`.\{{Script=hello.ps1}}`, r`Get-Content .\{{Script=hello.ps1}}`]],
  ['&', 'Needed when the path is in quotes. Without it, PowerShell just prints the path back.', [r`.\{{Script=hello.ps1}}`, r`& '{{Script path=C:\My Scripts\hello.ps1}}'`]]],
// ---------- Start here
'read-help': [
  ['-Full', 'Everything about the command: every option, with notes and examples.', ['-Examples', '-Full']],
  ['-Parameter *', 'Only the options, for when you know the command but forget its switches.', ['-Examples', '-Parameter *']],
  ['-Online', 'Opens the newest version on Microsoft\'s website.', ['-Examples', '-Online']],
  ['about_Operators', 'Help on a topic instead of a command. This one covers -eq, -like and the rest. Run Update-Help first if it isn\'t found.', ['{{Command=Get-Process}} -Examples', 'about_Operators']]],
'find-command': [
  ['process', 'Working with running programs.', {Topic: 'process'}],
  ['localuser', 'Managing accounts on this computer.', {Topic: 'localuser'}],
  ['firewall', 'Checking or changing firewall rules.', {Topic: 'firewall'}],
  ['event', 'Finding the commands that read logs.', {Topic: 'event'}],
  ['-Verb Get', 'Only the commands that read things. A good place to start with any new topic.', ['*{{Topic=service}}*', '-Verb Get -Noun *{{Topic=service}}*']]],
'see-properties': [
  ['Get-Service', 'See what a service can tell you, such as StartType.', ['Get-Process', 'Get-Service']],
  ['Get-ChildItem', 'Find the names for file dates and sizes, so you can sort and filter by them.', ['Get-Process', 'Get-ChildItem']],
  ['Get-LocalUser', 'See the account details you can check, such as LastLogon.', ['Get-Process', 'Get-LocalUser']],
  ['Methods', 'What the object can do rather than what it holds. This only lists them.', ['Properties', 'Methods']]],
'variables': [
  ['Single quotes', 'Shows why the type of quote matters. You get the word $name, not its value.', ['"Hello $name"', "'Hello $name'"]],
  ['Store results', 'Keep the output of a command, then use it as often as you like.', [r`$name = '{{Value=Alex}}'; "Hello $name"`, '$services = Get-Service; $services.Count']],
  ['A sum', 'Do maths inside text. $( ) works out what is in the brackets first.', [r`$name = '{{Value=Alex}}'; "Hello $name"`, r`$files = 12; "Total: $($files * 2)"`]]],
'env-variables': [
  ['COMPUTERNAME', 'The name of this computer.', {Setting: 'COMPUTERNAME'}],
  ['TEMP', 'Your temp folder.', {Setting: 'TEMP'}],
  ['PATH', 'The folders Windows searches when you type a program name. -split puts each on its own line.', ['{{Setting=USERNAME}}', "PATH -split ';'"]],
  ['See them all', 'Lists every one.', ['$env:{{Setting=USERNAME}}', 'Get-ChildItem Env:']]],
'current-item': [
  ['On files', 'Shows each file\'s name in capitals. The dot picks out a property of the current item.', ['1..{{Count to=5}} | ForEach-Object { $_ * 2 }', r`Get-ChildItem -Path '{{Folder=C:\Windows}}' -File | ForEach-Object { $_.Name.ToUpper() }`]],
  ['As a filter', 'Keeps only the numbers above 3.', ['ForEach-Object { $_ * 2 }', 'Where-Object { $_ -gt 3 }']]],
'command-history': [
  ['Select-String', 'Search your whole history for a word instead of reading the end of it.', ['Get-Content -Path (Get-PSReadLineOption).HistorySavePath -Tail {{Lines=50}}', r`Select-String -Path (Get-PSReadLineOption).HistorySavePath -Pattern '{{Word=Get-}}'`]],
  ['Get-History', 'Only this session, with the time each command ran.', ['Get-Content -Path (Get-PSReadLineOption).HistorySavePath -Tail {{Lines=50}}', 'Get-History | Select-Object Id, StartExecutionTime, CommandLine']]],
'record-session': [
  ['-Append', 'Adds to the same file, so one file can hold a week of study.', ['ps-session.txt}}"', 'ps-session.txt}}" -Append']],
  ['-NoClobber', 'Refuses to run if the file already exists, so you can\'t overwrite evidence.', ['ps-session.txt}}"', 'ps-session.txt}}" -NoClobber']]],
'preview-change': [
  ['Restart-Service', 'Preview a restart instead of a stop.', ['Stop-Service', 'Restart-Service']],
  ['Stop-Process', 'Preview closing a program.', [r`Stop-Service -Name '{{Service=Spooler}}'`, r`Stop-Process -Name '{{Program=notepad}}'`]],
  ['-Confirm', 'Asks yes or no, then really does it.', ['-WhatIf', '-Confirm']]],

// ---------- Files
'list-folder': [
  ['-Hidden', 'Only the hidden items, which are easy to miss in a full list.', ['-Force', '-Hidden']],
  ['-Directory', 'Only folders.', ['-Force', '-Directory']],
  ['-File', 'Only files.', ['-Force', '-File']],
  ['$env:TEMP', 'Your temp folder, where installers and malware both leave files. It has no single quotes, because they would stop $env:TEMP turning into a path.', [r`'{{Folder=C:\Users\Public}}'`, '$env:TEMP']]],
'find-file': [
  ['*.exe', 'Programs. They rarely belong in a user folder.', {Pattern: '*.exe'}],
  ['*.ps1', 'PowerShell scripts.', {Pattern: '*.ps1'}],
  ['*.zip', 'Archives, which often hold downloads or copied data.', {Pattern: '*.zip'}],
  ['report*', 'Anything that starts with a word, whatever its type.', {Pattern: 'report*'}]],
'recent-files': [
  ['7 days', 'A wider window, when you don\'t know exactly when something happened.', {Days: '7'}],
  ['AddHours', 'A narrow window, when you do know the time.', ['AddDays(-{{Days=1}})', 'AddHours(-{{Hours=2}})']],
  ['CreationTime', 'When a file arrived on this computer, rather than when it was last changed.', ['LastWriteTime', 'CreationTime']],
  ['-lt', 'Flips the test to find files that haven\'t changed since then. Useful for clean-ups.', ['-gt', '-lt']]],
'largest-files': [
  ['*.zip', 'Only one type of file.', [' -Recurse', " -Filter '{{Pattern=*.zip}}' -Recurse"]],
  ['1GB', 'Shows sizes in GB, for very large files.', [r`Name='SizeMB'; Expression={[math]::Round($_.Length / 1MB, 1)}`, r`Name='SizeGB'; Expression={[math]::Round($_.Length / 1GB, 2)}`]],
  ['25', 'A longer list.', {'How many': '25'}]],
'search-text': [
  ['error|warning', 'Two words at once. In a pattern, | means "or".', {Text: 'error|warning'}],
  ['-SimpleMatch', 'Treats your text as plain text. Use it when searching for symbols such as . or [.', [r`-Pattern '{{Text=error}}'`, r`-Pattern '{{Text=error}}' -SimpleMatch`]],
  ['-Context 2', 'Also shows two lines before and after, so you can see what led to it.', [r`-Pattern '{{Text=error}}'`, r`-Pattern '{{Text=error}}' -Context 2`]],
  ['-CaseSensitive', 'ERROR and error count as different words.', [r`-Pattern '{{Text=error}}'`, r`-Pattern '{{Text=error}}' -CaseSensitive`]]],
'read-log-tail': [
  ['No -Wait', 'Shows the last lines once and stops.', [' -Wait', '']],
  ['-TotalCount', 'The first lines instead of the last. Good for reading a file\'s header.', ['-Tail {{Lines=20}} -Wait', '-TotalCount {{Lines=20}}']],
  ['Only errors', 'Keeps watching, but shows only the lines that matter.', [' -Wait', " -Wait | Where-Object { $_ -match '{{Word=error}}' }"]]],
'copy-folder': [
  ['-WhatIf', 'Preview the copy first.', [' -Recurse', ' -Recurse -WhatIf']],
  ['*.log', 'Copy only one type of file.', [' -Recurse', " -Filter '{{Pattern=*.log}}' -Recurse"]],
  ['Move-Item', 'Moves it instead, so nothing is left in the old place.', [r`Copy-Item -Path '{{From=C:\Practice\Source}}' -Destination '{{To=C:\Practice\Backup}}' -Recurse`, r`Move-Item -Path '{{From=C:\Practice\Source}}' -Destination '{{To=C:\Practice\Backup}}'`]]],
'delete-preview': [
  ['*.tmp', 'Only one type of file, instead of the whole folder.', {Target: r`C:\Practice\*.tmp`}],
  ['-Confirm', 'Asks before each delete, then really deletes.', ['-WhatIf', '-Confirm']]],

// ---------- Filter, sort, export
'filter-running': [
  ['Stopped', 'The opposite list.', {Status: 'Stopped'}],
  ['-ne', 'Not equal. Everything except this value.', ['-eq', '-ne']],
  ['-like', 'Matches part of a value, using * as a wildcard.', [r`Status -eq '{{Status=Running}}'`, r`Name -like '{{Name starts with=win*}}'`]],
  ['StartType', 'Filter on a different property.', [r`Status -eq '{{Status=Running}}'`, r`StartType -eq '{{Start type=Automatic}}'`]],
  ['-and', 'Two tests together. This needs braces and $_ in front of each property.', [r`Status -eq '{{Status=Running}}'`, r`{ $_.Status -eq 'Running' -and $_.StartType -eq 'Manual' }`]]],
'top-processes': [
  ['WorkingSet', 'Which programs use the most memory.', ['CPU', 'WorkingSet']],
  ['StartTime', 'What started most recently.', ['CPU', 'StartTime']],
  ['3', 'A shorter list.', {'How many': '3'}]],
'group-count': [
  ['StartType', 'How many services start by themselves.', ['Status', 'StartType']],
  ['Get-Process', 'Which companies\' programs are running.', ['Get-Service | Group-Object -Property Status', 'Get-Process | Group-Object -Property Company']],
  ['Get-ChildItem', 'What types of file are in a folder.', ['Get-Service | Group-Object -Property Status', r`Get-ChildItem -Path '{{Folder=C:\Windows}}' -File | Group-Object -Property Extension`]],
  ['Event logs', 'The same idea used on failed logins.', 'failed-logins-by-account']],
'calculated-column': [
  ['Days old', 'Works out the age of each file.', [r`Get-Process | Select-Object Name, Id, @{Name='MemoryMB'; Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | Sort-Object MemoryMB -Descending`, r`Get-ChildItem -Path '{{Folder=C:\Users\Public}}' -Recurse -File | Select-Object Name, @{Name='DaysOld'; Expression={((Get-Date) - $_.LastWriteTime).Days}} | Sort-Object DaysOld -Descending`]],
  ['Look something up', 'The column can run another command, such as finding a program\'s name from its ID.', 'connections-with-process']],
'export-csv': [
  ['Get-Service', 'Save the list of services.', ['Get-Process | Select-Object Name, Id, Path', 'Get-Service | Select-Object Name, Status, StartType']],
  ['-Append', 'Adds rows to the file, so you can record the same thing each day.', ['-NoTypeInformation', '-NoTypeInformation -Append']],
  ['JSON', 'A format other tools and scripts read easily.', [r`Export-Csv -Path "$HOME\Documents\{{File name=processes.csv}}" -NoTypeInformation`, r`ConvertTo-Json | Set-Content -Path "$HOME\Documents\{{File name=processes.json}}"`]]],
'import-csv': [
  ['-ne', 'Everything except this value.', ['-eq', '-ne']],
  ['-like', 'Matches part of a value.', [r`{{Column=Status}} -eq '{{Value=Failed}}'`, r`{{Column=User}} -like '{{Value=admin*}}'`]],
  ['Group-Object', 'Counts each value instead of filtering.', [r`Where-Object {{Column=Status}} -eq '{{Value=Failed}}'`, 'Group-Object -Property {{Column=Status}} -NoElement']],
  ["-Delimiter ';'", 'For files that use semicolons instead of commas.', [r`logins.csv}}'`, r`logins.csv}}' -Delimiter ';'`]]],
'search-vault': [
  ['firewall', 'Any word works, in the title, search words or command.', {Word: 'firewall'}],
  ['By language', 'Lists everything for one language.', [r`"$($_.t) $($_.k) $($_.run)" -match '{{Word=login}}'`, r`$_.lang -eq '{{Language=KQL}}'`]]],

// ---------- System
'computer-info': [
  ['Make and model', 'What the hardware is, for an asset list.', ['CsName, OsName, OsVersion, OsBuildNumber, OsLastBootUpTime', 'CsName, CsManufacturer, CsModel']],
  ['Domain', 'Whether it is managed by a company domain.', ['CsName, OsName, OsVersion, OsBuildNumber, OsLastBootUpTime', 'CsName, CsDomain, CsPartOfDomain']],
  ['*Bios*', 'Every field with a word in its name.', ['CsName, OsName, OsVersion, OsBuildNumber, OsLastBootUpTime', '*Bios*']]],
'uptime': [
  ['Boot time only', 'The date and time it started, for a timeline.', ['(Get-Date) - (Get-CimInstance', '(Get-CimInstance']],
  ['.Days', 'Just the number of days.', ['(Get-Date) - (Get-CimInstance -ClassName Win32_OperatingSystem).LastBootUpTime', '((Get-Date) - (Get-CimInstance -ClassName Win32_OperatingSystem).LastBootUpTime).Days']]],
'disk-space': [
  ['Get-Volume', 'Adds the drive\'s name, file system and health.', ['Get-PSDrive -PSProvider FileSystem', 'Get-Volume']],
  ['Get-PhysicalDisk', 'The actual disks, and whether each is an SSD.', ['Get-PSDrive -PSProvider FileSystem', 'Get-PhysicalDisk | Select-Object FriendlyName, MediaType, Size, HealthStatus']],
  ['Registry', 'Shows that PowerShell treats the registry as drives too: HKLM and HKCU.', ['FileSystem', 'Registry']]],
'installed-updates': [
  ['Security Update', 'Only security updates.', ['Get-HotFix |', "Get-HotFix -Description 'Security Update' |"]],
  ['-Id', 'Check for one update from an advisory. An error means it isn\'t listed here.', ['Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First {{How many=10}} -Property HotFixID, Description, InstalledOn', "Get-HotFix -Id '{{Update=<KB number>}}'"]]],
'installed-software': [
  ['HKCU:', 'Programs installed just for you. They don\'t need admin, so they are easy to miss.', [r`'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'`, r`'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'`]],
  ['One program', 'Check whether something is installed, and which version.', ['Where-Object DisplayName |', "Where-Object DisplayName -like '*{{Name=Java}}*' |"]],
  ['InstallDate', 'Newest first. Some programs don\'t record a date.', ['Sort-Object DisplayName', 'Sort-Object InstallDate -Descending']]],

// ---------- Processes and services
'process-paths': [
  ['One program', 'Check every copy of one program. All svchost copies should run from the same place.', ['Get-Process |', "Get-Process -Name '{{Name=svchost}}' |"]],
  ['No path', 'Only processes whose location is hidden from you.', ['Get-Process |', 'Get-Process | Where-Object { -not $_.Path } |']],
  ['User folders', 'Only programs running from places anyone can write to.', 'user-folder-processes']],
'process-command-lines': [
  ['One program', 'Only one program, filtered inside Windows, which is faster.', ['Win32_Process |', r`Win32_Process -Filter "Name='{{Program=cmd.exe}}'" |`]],
  ['http', 'Only processes started with a web address in the command.', ['Win32_Process |', "Win32_Process | Where-Object CommandLine -match '{{Text=http}}' |"]],
  ['CreationDate', 'Adds the start time, for a timeline.', ['Name, CommandLine', 'Name, CreationDate, CommandLine']],
  ['PowerShell only', 'The program attackers use most.', 'powershell-processes']],
'stopped-auto-services': [
  ['Disabled', 'Services someone has switched off completely.', [r`StartMode='Auto' AND State<>'Running'`, r`StartMode='Disabled'`]],
  ['Manual but running', 'Services that something else started.', [r`StartMode='Auto' AND State<>'Running'`, r`StartMode='Manual' AND State='Running'`]],
  ['StartName', 'Which account each running service uses.', [r`"StartMode='Auto' AND State<>'Running'" | Select-Object Name, DisplayName, State`, r`"State='Running'" | Select-Object Name, StartName`]]],
'restart-service': [
  ['wuauserv', 'Windows Update, when updates are stuck.', {Service: 'wuauserv'}],
  ['bthserv', 'Bluetooth, when devices won\'t connect.', {Service: 'bthserv'}],
  ['WlanSvc', 'Wi-Fi. This drops your connection for a moment.', {Service: 'WlanSvc'}],
  ['Start-Service', 'Starts a service that is stopped.', ['Restart-Service', 'Start-Service']]],
'stop-process': [
  ['-WhatIf', 'Shows what would be closed without closing it.', ['-Confirm', '-WhatIf']],
  ['-Name', 'Closes every copy of a program, not just one.', ['-Id {{Process ID=1234}}', "-Name '{{Program=notepad}}'"]]],

// ---------- Networking
'wifi-current': [
  ['show drivers', 'What your Wi-Fi adapter supports, such as WPA3.', ['show interfaces', 'show drivers']],
  ['show networks', 'Other networks in range.', 'wifi-nearby']],
'wifi-nearby': [
  ['No mode', 'A shorter list, with one entry for each network name.', [' mode=bssid', '']],
  ['show interfaces', 'Only the network you are on.', 'wifi-current']],
'wifi-saved': [
  ['One network', 'Its settings, including whether this computer joins it automatically. It doesn\'t show the password.', ['show profiles', 'show profiles name="{{Network=<network name>}}"']],
  ['show networks', 'Networks in range now, rather than saved ones.', 'wifi-nearby']],
'network-adapters': [
  ['-Physical', 'Hides virtual adapters, such as VPNs and virtual machines.', ['Get-NetAdapter |', 'Get-NetAdapter -Physical |']],
  ['Up', 'Only the adapters that are connected.', ['Get-NetAdapter |', "Get-NetAdapter | Where-Object Status -eq 'Up' |"]],
  ['Statistics', 'How much data each adapter has sent and received.', ['Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed, MacAddress', 'Get-NetAdapterStatistics | Select-Object Name, ReceivedBytes, SentBytes']]],
'ip-config': [
  ['-Detailed', 'More about each adapter, including the computer name and DHCP.', ['Get-NetIPConfiguration', 'Get-NetIPConfiguration -Detailed']],
  ['Get-NetIPAddress', 'Just the addresses.', ['Get-NetIPConfiguration', 'Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress']],
  ['DNS servers', 'Just the DNS servers. An unexpected one can send you to fake sites.', ['Get-NetIPConfiguration', 'Get-DnsClientServerAddress -AddressFamily IPv4']],
  ['Gateway', 'The router your traffic leaves through.', ['Get-NetIPConfiguration', "Get-NetRoute -DestinationPrefix '0.0.0.0/0'"]]],
'test-port': [
  ['3389', 'Remote Desktop.', {Port: '3389'}],
  ['445', 'Windows file sharing. It should never be open to the internet.', {Port: '445'}],
  ['22', 'SSH, used to manage Linux machines.', {Port: '22'}],
  ['5985', 'WinRM, which remote PowerShell uses.', {Port: '5985'}],
  ['-TraceRoute', 'Shows each step on the way there, to find where a connection stops.', ['-Port {{Port=443}}', '-TraceRoute']]],
'dns-lookup': [
  ['MX', 'Which servers receive the domain\'s email.', {'Record type': 'MX'}],
  ['TXT', 'Text records, including SPF, which lists who may send its email.', {'Record type': 'TXT'}],
  ['_dmarc', 'The domain\'s DMARC policy. Useful when you check a phishing email.', {Domain: '_dmarc.example.com', 'Record type': 'TXT'}],
  ['-Server', 'Asks a different DNS server, to compare answers.', ['-Type {{Record type=A}}', '-Type {{Record type=A}} -Server {{DNS server=1.1.1.1}}']]],
'dns-cache': [
  ['One domain', 'Check whether this computer looked up something specific.', ['Get-DnsClientCache |', "Get-DnsClientCache | Where-Object Entry -like '*{{Word=microsoft}}*' |"]],
  ['Clear it', 'Empties the cache.', 'flush-dns']],
'active-connections': [
  ['TimeWait', 'Connections that have just closed.', ['Established', 'TimeWait']],
  ['-RemotePort', 'Only one kind of traffic. 443 is HTTPS.', ['-State Established', '-State Established -RemotePort {{Port=443}}']],
  ['UDP', 'UDP has no connections, so this lists open ports instead.', ['Get-NetTCPConnection -State Established | Select-Object LocalPort, RemoteAddress, RemotePort, OwningProcess', 'Get-NetUDPEndpoint | Select-Object LocalAddress, LocalPort, OwningProcess']],
  ['Listen', 'Ports waiting for a connection.', 'listening-ports']],
'connections-with-process': [
  ['Internet only', 'Hides this computer and common private addresses.', ['-State Established |', r`-State Established | Where-Object RemoteAddress -notmatch '^(127\.|10\.|192\.168\.|::1)' |`]],
  ['-RemotePort', 'Only one kind of traffic.', ['-State Established', '-State Established -RemotePort {{Port=443}}']],
  ['.Path', 'Shows where the program is, not just its name.', [').Name}}', ').Path}}']]],
'listening-ports': [
  ['-LocalPort', 'Check one port. An error means nothing is listening on it.', ['-State Listen', '-State Listen -LocalPort {{Port=3389}}']],
  ['0.0.0.0', 'Only ports other machines may be able to reach.', ['-State Listen', "-State Listen -LocalAddress '0.0.0.0'"]],
  ['UDP', 'The same check for UDP.', ['Get-NetTCPConnection -State Listen', 'Get-NetUDPEndpoint']]],

// ---------- Users
'my-groups': [
  ['/priv', 'What your account is allowed to do, such as shutting down the computer.', ['/groups', '/priv']],
  ['/user', 'Your name and SID, the ID Windows uses for you in logs.', ['/groups', '/user']],
  ['/all', 'Everything at once.', ['/groups', '/all']]],
'local-users': [
  ['Enabled only', 'Only the accounts that can sign in.', ['Get-LocalUser |', 'Get-LocalUser | Where-Object Enabled -eq $true |']],
  ['Unused', 'Accounts not used in 90 days, or ever. Good candidates to disable.', ['Get-LocalUser |', 'Get-LocalUser | Where-Object { $_.LastLogon -lt (Get-Date).AddDays(-{{Days=90}}) } |']],
  ['Password rules', 'Whether each account needs a password, and when it expires.', ['LastLogon, PasswordLastSet', 'PasswordRequired, PasswordExpires']]],
'local-admins': [
  ['Remote Desktop Users', 'Who can sign in from another computer.', {Group: 'Remote Desktop Users'}],
  ['Remote Management Users', 'Who can use remote PowerShell.', {Group: 'Remote Management Users'}],
  ['Backup Operators', 'Can read any file, so treat it as nearly admin.', {Group: 'Backup Operators'}],
  ['Get-LocalGroup', 'The names of every group on this computer.', ["Get-LocalGroupMember -Group '{{Group=Administrators}}'", 'Get-LocalGroup']]],
'folder-permissions': [
  ['Program Files', 'Only admins should be able to change files here.', {Folder: r`C:\Program Files`}],
  ['Everyone and Users', 'Only the rules that apply to ordinary people.', ['.Access |', ".Access | Where-Object IdentityReference -match 'Everyone|Users' |"]],
  ['.Owner', 'Who owns it. An owner can always change the permissions.', ['.Access | Select-Object IdentityReference, FileSystemRights, AccessControlType, IsInherited', '.Owner']]],
'disable-account': [
  ['-WhatIf', 'Preview it first.', ['-Confirm', '-WhatIf']],
  ['Enable-LocalUser', 'Undoes it.', ['Disable-LocalUser', 'Enable-LocalUser']]],

// ---------- Event logs
'list-logs': [
  ['*PowerShell*', 'Logs about PowerShell activity.', ['-ListLog *', "-ListLog '*PowerShell*'"]],
  ['*Defender*', 'Logs from Microsoft Defender.', ['-ListLog *', "-ListLog '*Defender*'"]],
  ['*TerminalServices*', 'Remote Desktop sessions.', ['-ListLog *', "-ListLog '*TerminalServices*'"]]],
'system-errors': [
  ['Level=3', 'Warnings, which often come before an error.', ['Level=2', 'Level=3']],
  ['Level=1,2', 'Critical and error together.', ['Level=2', 'Level=1,2']],
  ['Application', 'Problems in programs, rather than in Windows itself.', ["LogName='System'", "LogName='Application'"]],
  ['Count by source', 'Shows what causes the most errors.', ['Select-Object TimeCreated, Id, ProviderName, Message', 'Group-Object -Property ProviderName -NoElement | Sort-Object Count -Descending']]],
'failed-logins': [
  ['4648', 'Someone used another account\'s password, such as with Run as.', ['4625', '4648']],
  ['4672', 'An account signed in with admin-level rights.', ['4625', '4672']],
  ['168 hours', 'A full week, to see if it is a pattern.', {Hours: '168'}],
  ['4624', 'Logins that worked.', 'successful-logins'],
  ['4740', 'Accounts that were locked out.', 'account-lockouts']],
'failed-logins-by-account': [
  ['Properties[19]', 'Ranks by source address instead.', ['Properties[5]', 'Properties[19]']],
  ['Properties[13]', 'Ranks by the name of the computer they came from.', ['Properties[5]', 'Properties[13]']],
  ['Properties[10]', 'Ranks by logon type. 3 is over the network, 10 is Remote Desktop.', ['Properties[5]', 'Properties[10]']]],
'successful-logins': [
  ['Remote Desktop', 'Only type 10.', ['| Select-Object TimeCreated', '| Where-Object { $_.Properties[8].Value -eq 10 } | Select-Object TimeCreated']],
  ['At the keyboard', 'Only type 2.', ['| Select-Object TimeCreated', '| Where-Object { $_.Properties[8].Value -eq 2 } | Select-Object TimeCreated']],
  ['Hide services', 'Removes type 5, which is most of the noise.', ['| Select-Object TimeCreated', '| Where-Object { $_.Properties[8].Value -ne 5 } | Select-Object TimeCreated']]],
'account-lockouts': [
  ['4767', 'Accounts that were unlocked, and by whom.', ['4740', '4767']],
  ['4740,4767', 'Both together, to see the full story.', ['4740', '4740,4767']]],
'new-accounts': [
  ['4726', 'Accounts that were deleted. Attackers sometimes clean up after themselves.', ['4720,4732', '4726']],
  ['4738', 'Accounts that were changed.', ['4720,4732', '4738']],
  ['4724', 'Someone tried to reset another account\'s password.', ['4720,4732', '4724']],
  ['4732 only', 'Just group changes.', ['4720,4732', '4732']]],
'log-cleared': [
  ['System, 104', 'Any other log being cleared. It is recorded in the System log.', ["LogName='Security'; Id=1102", "LogName='System'; Id=104"]],
  ['1100', 'The event log service shut down. This is normal when the computer turns off.', ['1102', '1100']]],
'script-block-logs': [
  ['http', 'Only code that mentions a web address.', ['| Select-Object', "| Where-Object Message -match '{{Text=http}}' | Select-Object"]],
  ['4103', 'Module logging, which shows commands with their values. It must be turned on by policy.', ['4104', '4103']],
  ['400', 'Each time PowerShell started, from the older log.', ["LogName='Microsoft-Windows-PowerShell/Operational'; Id=4104", "LogName='Windows PowerShell'; Id=400"]],
  ['PowerShell 7', 'Version 7 has its own log.', ['Microsoft-Windows-PowerShell/Operational', 'PowerShellCore/Operational']]],

// ---------- Security checks
'defender-status': [
  ['Protection features', 'Whether it watches behaviour and checks downloads.', ['AMServiceEnabled, RealTimeProtectionEnabled, IsTamperProtected, AntivirusSignatureLastUpdated, QuickScanEndTime', 'BehaviorMonitorEnabled, IoavProtectionEnabled, NISEnabled']],
  ['Last full scan', 'When everything was last checked.', ['QuickScanEndTime', 'FullScanEndTime']]],
'defender-detections': [
  ['Get-MpThreat', 'The name of each threat, and whether it is still active.', ['Get-MpThreatDetection | Sort-Object InitialDetectionTime -Descending | Select-Object InitialDetectionTime, ThreatID, ProcessName, Resources', 'Get-MpThreat | Select-Object ThreatName, SeverityID, IsActive']],
  ['Exclusions', 'Places Defender has been told to ignore. Attackers add their own folder here.', ['Get-MpThreatDetection | Sort-Object InitialDetectionTime -Descending | Select-Object InitialDetectionTime, ThreatID, ProcessName, Resources', 'Get-MpPreference | Select-Object ExclusionPath, ExclusionProcess, ExclusionExtension']]],
'quick-scan': [
  ['FullScan', 'Checks everything. It can take hours.', ['QuickScan', 'FullScan']],
  ['One folder', 'Checks just one place, such as your downloads.', ['QuickScan', r`CustomScan -ScanPath '{{Folder=C:\Practice}}'`]],
  ['Update-MpSignature', 'Gets the latest definitions. Do this before a scan.', ['Start-MpScan -ScanType QuickScan', 'Update-MpSignature']]],
'firewall-status': [
  ['Public', 'Only the profile used on cafe or hotel Wi-Fi.', ['Get-NetFirewallProfile |', "Get-NetFirewallProfile -Name 'Public' |"]],
  ['Logging', 'Whether blocked traffic is written to a file, and where.', ['Enabled, DefaultInboundAction, DefaultOutboundAction', 'LogBlocked, LogAllowed, LogFileName']]],
'firewall-inbound-rules': [
  ['Outbound', 'Rules for traffic leaving this computer.', ['Inbound', 'Outbound']],
  ['Block', 'What is deliberately blocked.', ['Allow', 'Block']],
  ['By name', 'Only rules with a word in the name.', ['-Enabled True |', "-Enabled True | Where-Object DisplayName -like '*{{Word=Remote}}*' |"]]],
'startup-items': [
  ['AppData or Temp', 'Only entries running from places malware likes.', ['Win32_StartupCommand |', "Win32_StartupCommand | Where-Object Command -match 'AppData|Temp' |"]],
  ['Script tools', 'Only entries that start a script.', ['Win32_StartupCommand |', "Win32_StartupCommand | Where-Object Command -match 'powershell|wscript|cmd|mshta' |"]]],
'scheduled-tasks': [
  ['Running', 'Only tasks running right now.', ["-ne 'Disabled'", "-eq 'Running'"]],
  ['Inside \\Microsoft\\', 'The built-in tasks, where a fake one can hide.', ['-notlike', '-like']],
  ['Last run', 'When each task last ran and will run next.', ["Select-Object TaskName, TaskPath, State, @{Name='Runs'; Expression={$_.Actions.Execute}}", 'Get-ScheduledTaskInfo | Select-Object TaskName, LastRunTime, NextRunTime, LastTaskResult']]],
'bitlocker-status': [
  ['C:', 'Only the Windows drive.', ['Get-BitLockerVolume |', "Get-BitLockerVolume -MountPoint '{{Drive=C:}}' |"]],
  ['EncryptionMethod', 'Which encryption is used.', ['EncryptionPercentage', 'EncryptionMethod']]],
'execution-policy': [
  ['No -List', 'Only the setting that is in force.', [' -List', '']],
  ['-Scope', 'One level, such as just your account.', ['-List', '-Scope CurrentUser']]],

// ---------- Investigation
'file-hash': [
  ['Whole folder', 'Hashes every file in a folder.', [r`Get-FileHash -Path '{{File=C:\Practice\sample.exe}}'`, r`Get-ChildItem -Path '{{Folder=C:\Practice}}' -File | Get-FileHash`]],
  ['MD5', 'Older threat reports often list only this.', ['SHA256', 'MD5']],
  ['SHA1', 'Also common in older reports.', ['SHA256', 'SHA1']]],
'verify-hash': [
  ['SHA512', 'When the publisher lists the longer hash.', ['SHA256', 'SHA512']],
  ['SHA1', 'When an older site lists only this. It is weaker proof.', ['SHA256', 'SHA1']]],
'file-signature': [
  ['Whole folder', 'Lists programs in a folder without a valid signature.', [r`Get-AuthenticodeSignature -FilePath '{{File=C:\Windows\System32\notepad.exe}}' | Select-Object Status, StatusMessage, @{Name='Signer'; Expression={$_.SignerCertificate.Subject}}`, r`Get-ChildItem -Path '{{Folder=C:\Users\Public}}' -Filter '*.exe' -Recurse | Get-AuthenticodeSignature | Where-Object Status -ne 'Valid' | Select-Object Path, Status`]],
  ['Expiry date', 'When the signing certificate runs out.', [r`@{Name='Signer'; Expression={$_.SignerCertificate.Subject}}`, r`@{Name='Expires'; Expression={$_.SignerCertificate.NotAfter}}`]]],
'download-origin': [
  ['-Stream *', 'Lists every hidden stream on the file, not just this one.', ['Get-Content', 'Get-Item'], ['Zone.Identifier', '*']],
  ['All downloads', 'Lists which files in your Downloads folder came from the internet.', [r`Get-Content -Path '{{File=C:\Practice\sample.exe}}' -Stream Zone.Identifier`, r`Get-ChildItem -Path "$HOME\Downloads" -File | Get-Item -Stream Zone.Identifier -ErrorAction SilentlyContinue | Select-Object FileName`]]],
'user-folder-processes': [
  ['Temp', 'Only programs running from a temp folder. This is rarely normal.', [r`'C:\Users\*'`, r`'*\Temp\*'`]],
  ['ProgramData', 'A shared folder that malware also uses.', [r`'C:\Users\*'`, r`'C:\ProgramData\*'`]],
  ['Everywhere unusual', 'Anything outside Windows and Program Files.', [r`$_.Path -like 'C:\Users\*'`, r`$_.Path -and $_.Path -notlike 'C:\Windows\*' -and $_.Path -notlike 'C:\Program Files*'`]]],
'trace-parent': [
  ['Children', 'What this process went on to start.', ['"ProcessId =', '"ParentProcessId =']],
  ['By name', 'Every copy of a program, when you don\'t have the ID.', ['ProcessId = {{Process ID=1234}}', "Name = '{{Program=powershell.exe}}'"]]],
'powershell-processes': [
  ['cmd.exe', 'The older command prompt.', [r`Name='powershell.exe' OR Name='pwsh.exe'`, r`Name='cmd.exe'`]],
  ['wscript and cscript', 'Windows script hosts, often used by malicious attachments.', [r`Name='powershell.exe' OR Name='pwsh.exe'`, r`Name='wscript.exe' OR Name='cscript.exe'`]],
  ['mshta and rundll32', 'Windows tools that attackers borrow to run their own code.', [r`Name='powershell.exe' OR Name='pwsh.exe'`, r`Name='mshta.exe' OR Name='rundll32.exe'`]],
  ['Encoded only', 'Only those started with an encoded command.', ['| Select-Object', "| Where-Object CommandLine -match '-e(nc|ncodedcommand)?\\s' | Select-Object"]]],
'decode-base64': [
  ['UTF8', 'For most Base64 that didn\'t come from PowerShell.', ['RwBlAHQALQBEAGEAdABlAA==', 'd2hvYW1p'], ['Unicode', 'UTF8']],
  ['Encode', 'The other direction, so you can make your own samples to practise on.', [r`[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('{{Encoded text=RwBlAHQALQBEAGEAdABlAA==}}'))`, r`[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes('{{Text=Get-Date}}'))`]]],
'run-keys': [
  ['RunOnce', 'Runs once, then removes itself, so it can be easy to miss.', [r`CurrentVersion\Run'`, r`CurrentVersion\RunOnce'`]],
  ['32-bit programs', 'A second machine-wide list that is often forgotten.', [r`'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run'`, r`'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'`]]],
'odd-services': [
  ['Running only', 'Only the ones active now.', ['$_.PathName -and', r`$_.State -eq 'Running' -and $_.PathName -and`]],
  ['LocalSystem', 'Only the ones with full control of the computer.', ['$_.PathName -and', r`$_.StartName -eq 'LocalSystem' -and $_.PathName -and`]]],
'wmi-persistence': [
  ['__EventFilter', 'The "when" half: what sets it off.', ['__EventConsumer | Select-Object Name, CommandLineTemplate, ScriptText', '__EventFilter | Select-Object Name, Query']],
  ['The link', 'Shows which trigger is joined to which action.', ['__EventConsumer | Select-Object Name, CommandLineTemplate, ScriptText', '__FilterToConsumerBinding | Select-Object Filter, Consumer']]]
};
