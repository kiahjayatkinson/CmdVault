# CmdVault: a searchable command library that quizzes you

A library of 205 commands across PowerShell, Linux, KQL, Python and SQL, built for
learning the command line and for security work. Search in plain English, see what
every part of a command does, then practise it until you can type it from memory.

**[Try it live](https://kiahjayatkinson.github.io/CmdVault/)**. It runs entirely in your browser, with no account and no
tracking.

![CmdVault home screen showing search, language tabs and beginner commands](docs/screenshots/home.png)

---

## The story

I'm studying cyber security and teaching myself PowerShell. I'm enjoying it, but the
longer commands are too hard to remember, especially once they get complex.

I wanted one organised place to find the right command quickly, and something that would
help me learn to work in the command line for a future security role.

I used Claude to design and build it. I set the goals, reviewed the plan, tried
it out and decided what changed. For example, I asked for a search for "wifi" to bring
up everything related to it, and for the screens to stay simple enough that a beginner
isn't overwhelmed. Claude wrote the code and the command explanations.

---

## What it does

### Finds commands from plain English

Search matches everyday words, not just command names. It understands similar words,
catches small typos, and shows matches from the other languages underneath.

![Searching for wifi returns Wi-Fi and networking commands](docs/screenshots/search.png)

### Explains every part

Each command has a breakdown, a note on what to look for in the output, and fill-in
boxes that update the command as you type. Labels show whether it is read-only and
whether it needs admin. Study tags link it to MITRE ATT&CK and Security+ topics.

![A failed login query with each part explained](docs/screenshots/explain.png)

### Shows what you can swap

Changing one word or option often turns a command into a different tool. Each PowerShell
command lists the most useful swaps and when you'd use them.

![Swapping the topic in Get-Command to find commands for processes](docs/screenshots/variations.png)

### Builds long commands one step at a time

Long lines are short pieces joined by pipes. This view adds one piece at a time, so you
can run each stage and see what changed.

![The same command built up in four steps](docs/screenshots/step-by-step.png)

### Shows the same job in other languages

Hashing a file, finding failed logins or checking open ports looks different on each
platform. Seeing the versions together makes it easier to move between them.

![Hashing a file in Linux, Python and KQL](docs/screenshots/other-languages.png)

### Makes you practise

Each round covers five commands. First you pick the right one, then you fill in a gap,
then you type short commands in full. Correct answers come back after longer and longer
waits: 10 minutes, then 1, 3, 7 and 21 days. Missed ones come back first.

![Choosing the right command from three](docs/screenshots/practice-pick.png)

![Filling in the missing part, with a hint](docs/screenshots/practice-gap.png)

A wrong answer shows what was missing and explains the command again.

![Feedback after a wrong answer](docs/screenshots/practice-feedback.png)

### Works in dark mode and on a phone

![Investigation commands in dark mode](docs/screenshots/dark-mode.png)

<img src="docs/screenshots/mobile.png" alt="CmdVault on a phone" width="300">

---

## Good to know

- **Contents:** 103 PowerShell commands, 56 Linux, 19 KQL, 14 Python and 13 SQL.
- **To run it yourself:** download the repository and open `index.html`. There's nothing to
  install.
- **Privacy:** notes and progress stay in your browser, and the page makes no outside requests.
- **Testing:** the SQL and Python examples have been run. The rest pass a syntax check, but
  many of the Windows, Linux and KQL commands still need a proper run. I'm correcting them
  as I go.
- **This copy:** a clean public version of the one I use, with no personal or work information
  in it.

It's plain HTML, CSS and JavaScript. The basic checks are in `tests/`.

Published for portfolio review, not licensed for reuse. The bundled fonts keep their own
licences in `assets/fonts`.
