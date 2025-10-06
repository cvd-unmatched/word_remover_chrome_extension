## Word Remover (Chrome Extension - MV3)

Delete user-defined words from every webpage (excluding inputs/contenteditable). Updates in real-time for dynamic pages.

### Install
1. Open Chrome and go to `chrome://extensions`.
2. Enable "Developer mode" (top-right).
3. Click "Load unpacked" and select this folder: `word_remover`.

### Usage
- Click the extension's "Details" → "Extension options" or open the options page from the extension card to manage the word list.
- Add words (case-insensitive). They are matched as whole words and removed from text nodes across pages.
- Works on most sites; inputs and contenteditable areas are ignored.

### Notes
- The content script uses a MutationObserver to handle dynamic content (e.g., chats, feeds).
- Words are stored in `chrome.storage.sync`, syncing across Chrome where you're logged in.
- Some complex web apps may re-render frequently; removal is best-effort and non-destructive.


