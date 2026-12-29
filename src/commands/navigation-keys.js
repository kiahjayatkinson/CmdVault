// Keys and path symbols shown with the Navigation commands. Editing keys were tested in PowerShell 7 and bash.
window.KEYS = {
  PowerShell: {
    keys: [
      ['Tab', 'Finishes a name for you. Press it again for the next match.'],
      ['Shift + Tab', 'Goes back to the match before.'],
      ['Ctrl + Space', 'Shows every match as a list. Pick one with the arrow keys and Enter.'],
      ['Up arrow', 'Brings back commands you typed earlier, so you can run or edit them.'],
      ['Ctrl + R', 'Searches your earlier commands. Start typing any part of one.'],
      ['Ctrl + C', 'Stops a command that is running.']],
    edit: [
      ['Ctrl + Left', 'Jumps back one word. Ctrl + Right jumps forward.'],
      ['Home', 'Goes to the start of the line. End goes to the end.'],
      ['Ctrl + W', 'Deletes the word before the cursor. Ctrl + Backspace does the same.'],
      ['Esc', 'Clears the whole line.'],
      ['Ctrl + Y', 'Brings the line back after Esc. Hold it down until it is all there.'],
      ['Ctrl + Z', 'Undoes your last edit. It does not undo Esc.']],
    symbols: [
      ['.', 'This folder.'],
      ['..', 'The folder above. ..\\.. goes up two.'],
      ['~', 'Your own user folder.'],
      ['\\', 'At the start of a path, the top of this drive.'],
      ['*', 'Any letters. cd *port and Tab finds Reports.'],
      ['-', 'After cd, the last folder you were in. PowerShell 7 only.']],
    stuck: ['You are not in the folder you think you are. Check with pwd and ls.', 'There is a typo earlier in the path, so nothing after it can match.', 'The last slash is missing. Type C:\\Users\\ before pressing Tab to look inside Users.', 'You typed letters from the middle of the name. Tab matches from the start, unless you put a * first.']
  },
  Linux: {
    keys: [
      ['Tab', 'Finishes a name for you when there is only one match.'],
      ['Tab twice', 'Shows every match.'],
      ['Up arrow', 'Brings back commands you typed earlier, so you can run or edit them.'],
      ['Ctrl + R', 'Searches your earlier commands. Start typing any part of one.'],
      ['Ctrl + L', 'Clears the screen.'],
      ['Ctrl + C', 'Stops a command that is running.']],
    edit: [
      ['Alt + B', 'Jumps back one word. Alt + F jumps forward.'],
      ['Ctrl + A', 'Goes to the start of the line. Ctrl + E goes to the end.'],
      ['Ctrl + W', 'Deletes the word before the cursor.'],
      ['Ctrl + U', 'Clears everything before the cursor.'],
      ['Ctrl + Y', 'Puts back what you just deleted.']],
    symbols: [
      ['.', 'This folder.'],
      ['..', 'The folder above. ../.. goes up two.'],
      ['~', 'Your home folder.'],
      ['/', 'At the start of a path, the top of the system.'],
      ['*', 'Any letters, as in ls *.log.'],
      ['-', 'After cd, the last folder you were in.']],
    stuck: ['You are not in the folder you think you are. Check with pwd and ls.', 'The capitals are different. Documents and documents are not the same on Linux.', 'There is a typo earlier in the path, so nothing after it can match.', 'Several names match. Press Tab twice to see them, then type one more letter.']
  }
};
