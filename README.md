# 🌐 Language Translator

A full-stack web app for translating text between languages, built with **Flask** (backend) and **HTML/CSS/JavaScript** (frontend), powered by the **Google Cloud Translation API**.

---

## Features

- Text input with a live character counter (5,000 char limit)
- Source and target language dropdowns (with auto-detect for source)
- One-click language swap
- Copy translated text to clipboard
- Clear input
- Optional text-to-speech playback (source & translated text) via the browser's built-in Speech Synthesis API
- Loading and error states
- Responsive layout (mobile-friendly)
- Credentials never touch the frontend — authentication happens entirely server-side

---

## Project Structure

```
language-translator/
├── app.py                 # Flask backend + Google Translation API integration
├── requirements.txt       # Python dependencies
├── .env                   # Local config (NEVER commit this)
├── .gitignore              # Keeps secrets out of version control
├── templates/
│   └── index.html          # Main UI
└── static/
    ├── style.css            # Styling
    └── script.js            # Frontend logic (fetch calls, DOM handling)
```

---

## Prerequisites

- Python 3.9+
- A Google Cloud account with billing enabled (the Translation API has a free monthly quota, but requires a billing account to be attached)

---

## Setup

### 1. Clone / download the project and install dependencies

```bash
cd language-translator
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Create a Google Cloud project and enable the API

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (or select an existing one) and note its **Project ID**.
3. Enable the **Cloud Translation API** for that project:
   Navigation menu → APIs & Services → Library → search "Cloud Translation API" → Enable.

### 3. Create a service account and download credentials

1. Navigation menu → IAM & Admin → Service Accounts → Create Service Account.
2. Give it a name (e.g. `translator-app`).
3. Grant it the role **Cloud Translation API User**.
4. Once created, open it → Keys tab → Add Key → Create new key → JSON.
5. This downloads a `.json` key file. Move it into the project, e.g.:

```bash
mkdir credentials
mv ~/Downloads/your-project-xxxxx.json credentials/service-account.json
```

**This file is a secret. It is already excluded via `.gitignore` — never commit it, never paste its contents into frontend code, and never share it.**

### 4. Configure environment variables

Edit `.env`:

```env
GOOGLE_APPLICATION_CREDENTIALS=credentials/service-account.json
GOOGLE_CLOUD_PROJECT=your-actual-project-id
FLASK_ENV=development
FLASK_DEBUG=True
```

### 5. Run the app

```bash
python app.py
```

Visit **http://127.0.0.1:5000** in your browser.

---

## How It Works

1. User types text, picks source/target languages, clicks **Translate**.
2. `script.js` validates the input client-side and sends a `POST` request to `/api/translate` with `{ text, source, target }`.
3. Flask (`app.py`) re-validates the input server-side (never trusts the client alone).
4. Flask calls the Google Cloud Translation API using the `google-cloud-translate` library, authenticated via the service account key referenced in `.env`.
5. Flask returns JSON: `{ success, translated_text, detected_source }` on success, or `{ success: false, error }` on failure.
6. `script.js` renders the result — or shows the error banner if something went wrong.

### API Reference

**`POST /api/translate`**

Request body:
```json
{
  "text": "Hello, how are you?",
  "source": "en",
  "target": "hi"
}
```
`source` can be `"auto"` to let Google detect the language.

Success response (`200`):
```json
{
  "success": true,
  "translated_text": "नमस्ते, आप कैसे हैं?",
  "detected_source": "en"
}
```

Error response (`400` / `500` / `502`):
```json
{
  "success": false,
  "error": "Text to translate cannot be empty."
}
```

---

## Security Notes

- Google credentials live only in `credentials/service-account.json`, referenced by path in `.env` — they are read server-side by the `google-cloud-translate` library and are never sent to the browser.
- `.gitignore` excludes `.env`, the `credentials/` folder, and any `service-account*.json` / `*-key.json` file.
- All translation requests are validated on the server, not just the client (empty text, length limits, missing/duplicate language codes).
- If you fork or share this repo, double-check `git status` before your first commit to confirm no secret files are staged.

---

## Troubleshooting

| Problem | Likely Cause |
|---|---|
| `500: Translation service is not configured on the server` | `GOOGLE_APPLICATION_CREDENTIALS` path is wrong, or the key file doesn't exist |
| `403 PERMISSION_DENIED` from Google | Service account is missing the "Cloud Translation API User" role, or billing isn't enabled on the project |
| `400 Invalid language code` | Double-check the language code exists ([supported list](https://cloud.google.com/translate/docs/languages)) |
| Translate button does nothing | Open browser dev tools → Console/Network tab to see the actual `fetch` error |
| Text-to-speech doesn't play | Some browsers require a user gesture before first use, and voice availability varies by OS/browser |

---

## Tech Stack

- **Backend:** Python, Flask, python-dotenv, google-cloud-translate
- **Frontend:** Vanilla HTML, CSS, JavaScript (no frameworks)
- **API:** Google Cloud Translation API (v3)

---

## License

Built for internship/learning purposes. Feel free to adapt.
