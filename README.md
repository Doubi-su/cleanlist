# CleanList

Free, browser-based CSV and contact-list cleaner. Trim spaces, remove duplicate rows, drop blank rows/columns, normalize emails — all processed locally in your browser. The file is never uploaded to a server.

## Features
- Paste a list or choose a `.csv` / `.txt` file
- Trim and normalize whitespace in every cell
- Normalize email addresses (lowercase, trimmed)
- Remove fully blank rows and empty columns
- Remove duplicate rows (by whole row or by a chosen column)
- Preview before download; export a cleaned, Excel-ready CSV (UTF-8 with BOM)
- No sign-up, no backend, no third-party libraries, works offline

## How it works
Everything runs in vanilla HTML/CSS/JavaScript in the browser. There is no database or server: your data stays on your device the whole time.

## Run it locally
Open `index.html` in any browser, or serve the folder:

```
python -m http.server 8000
```

then visit `http://localhost:8000`.

## Publish as a live site (GitHub Pages)
The repo is public and contains only static files. To serve it for free:
1. Open the repo → **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Branch: `main`, folder: `/ (root)`, then **Save**.
4. After about a minute the site goes live at `https://<username>.github.io/cleanlist/`.

## Use cases
- Cleaning contact lists before importing into a CRM or email tool
- Removing duplicates and messy spacing from exported spreadsheets
- Turning a rough pasted directory into a tidy CSV

## Privacy
No analytics, no cookies, no requests to external services.

## Manual help
For large or tangled files you do not want to clean yourself, manual data cleanup is available: https://www.fiverr.com/sahraoui_jadla

## License
MIT
