# MediMitra

**A voice-first health app for older patients.** Ask about your reports, medicines and visits in English, Hindi or Kannada, find a doctor in your city, and keep every medical file in one place.

<p>
  <a href="https://medimitra-two.vercel.app"><b>Open the web app</b></a>
  &nbsp;|&nbsp;
  <a href="https://medimitra-two.vercel.app/download/MediMitra.apk"><b>Download the Android app (APK)</b></a>
</p>

<img src="docs/screenshots/02-home-desktop.jpg" alt="MediMitra home screen on desktop" width="100%">

---

## Contents

1. [What it does](#what-it-does)
2. [Screens](#screens)
3. [Try it in 1 minute](#try-it-in-1-minute)
4. [Run it on your laptop](#run-it-on-your-laptop)
5. [Build the Android app](#build-the-android-app)
6. [Deploy to Vercel](#deploy-to-vercel)
7. [Settings and keys](#settings-and-keys)
8. [How it works](#how-it-works)
9. [Project map](#project-map)
10. [Known limits](#known-limits)

---

## What it does

| Feature | In one line |
|---|---|
| **Talk to Mitra** | Press the mic, ask a question, hear the answer and see your report on screen. |
| **Find a doctor** | Search by doctor, hospital or problem (heart, sugar, eye). Bidar by default. |
| **Book in two taps** | Every result has *Book appointment*: WhatsApp with the message ready, or Call. |
| **MediLocker** | Photos and PDFs of reports, scans, bills and prescriptions. Stays on the phone. |
| **Live queue** | Token number, doctor delay, and when to leave home. |
| **Medicines** | Today's doses, refill warning, and a prescription reader. |
| **Family and SOS** | Emergency card, one-tap call to 108 and to family. |

[Back to top](#medimitra)

---

## Screens

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/06-talk-to-mitra.jpg" alt="Talk to Mitra showing a sugar report card" width="240"><br><b>Talk to Mitra</b><br><sub>Answer plus the report it is about</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/04-find-doctor.jpg" alt="Find a doctor with Bidar hospitals" width="240"><br><b>Find a doctor</b><br><sub>Real hospitals in your city</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/05-book.jpg" alt="Book appointment sheet with WhatsApp and Call" width="240"><br><b>Book appointment</b><br><sub>WhatsApp or Call</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-medilocker.jpg" alt="MediLocker with sample files" width="240"><br><b>MediLocker</b><br><sub>All records in one place</sub></td>
    <td align="center"><img src="docs/screenshots/03-home.jpg" alt="Home screen on a phone" width="240"><br><b>Home</b><br><sub>Today at a glance</sub></td>
    <td align="center"><img src="docs/screenshots/01-welcome.jpg" alt="Welcome screen with language choice" width="240"><br><b>Welcome</b><br><sub>Pick a language, large text</sub></td>
  </tr>
</table>

[Back to top](#medimitra)

---

## Try it in 1 minute

1. Open **https://medimitra-two.vercel.app** (use Chrome or Edge for the best voice).
2. Tap **Get started**.
3. Tap **Talk to Mitra** and say: *"What did my sugar report say?"*
4. Go to **Find doctor**, tap **Heart**, then **Book appointment**.
5. Open **MediLocker** to see the sample files.

On Android: download the [APK](https://medimitra-two.vercel.app/download/MediMitra.apk), allow installs from your browser when asked, and open it. It connects to the live server by itself.

[Back to top](#medimitra)

---

## Run it on your laptop

You need **Node 18 or newer**.

```bash
npm install
```

```bash
cp .env.example .env
```

Open `.env` and add at least `GROQ_API_KEY` ([get a free key](https://console.groq.com/keys)).

```bash
npm run build && npm run gateway
```

Open **http://localhost:8787**. One process serves the app and the AI server.

> **Editing the UI?** Run `npm run gateway` in one terminal and `npm run dev` in another for hot reload.

[Back to top](#medimitra)

---

## Build the Android app

Needs **JDK 21** and the **Android SDK**.

```bash
VITE_GATEWAY_URL=https://medimitra-two.vercel.app npm run android
```

```bash
cd android && ./gradlew assembleDebug
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

- `VITE_GATEWAY_URL` tells the app which server to use. Leave it out and set it later in **Settings → AI and map gateway**.
- Without any server, the app still answers common questions offline.

[Back to top](#medimitra)

---

## Deploy to Vercel

```bash
npx vercel link
```

```bash
npx vercel env add GROQ_API_KEY production
```

```bash
npx vercel deploy --prod
```

`vercel.json` already sets everything up:

- Builds the web app into `dist`.
- Runs the AI server as functions in `api/`.
- Serves `MediMitra-debug.apk` at `/download/MediMitra.apk`.

[Back to top](#medimitra)

---

## Settings and keys

Put these in `.env` locally, and in Vercel's environment variables when deployed. **Never commit `.env`.**

| Key | Needed? | What it unlocks |
|---|---|---|
| **Yes** | AI answers and voice-to-text (Whisper). Free tier. |
| `GROQ_MODEL` | No | Main model. Default `qwen/qwen3.8-27b`. |
| `GROQ_MODEL_2` | No | Backup model, e.g. `openai/gpt-oss-120b`. |
| `MISTRAL_API_KEY` | No | Second AI provider if Groq is busy. Needs the free Experiment plan. |
| `NVIDIA_API_KEY` | No | Third AI provider. |
| `OLLAMA_MODEL` | No | A model running on your own laptop. Local only. |
| `GOOGLE_MAPS_API_KEY` | Recommended | Phone numbers for hospitals, so WhatsApp and Call work. Enable **Places API (New)**. |
| `RATE_PER_MIN` | No | Requests per minute per person. Default 40. |

[Back to top](#medimitra)

---

## How it works

```
Phone or browser ──► /api/chat    ──► Groq ► Groq backup ► Mistral ► NVIDIA ► Ollama
                 ──► /api/stt     ──► Groq Whisper (voice to text)
                 ──► /api/places  ──► Google Places, or OpenStreetMap
```

- **Keys stay on the server.** The app never sees them.
- **The AI cannot invent numbers.** It only chooses *which* card to show. Cards are drawn from the patient's real records.
- **Voice:** Chrome and Edge use built-in speech recognition. Brave, Firefox and some phones record audio and the server transcribes it.
- **Offline:** if no server is reachable, a built-in keyword engine still answers.
- **Bidar is cached** in `server/bidar-osm.json`, so the doctor search works even when OpenStreetMap is slow.

[Back to top](#medimitra)

---

## Project map

```
src/
  screens/        Home, Doctors, Locker (MediLocker), Pages (visits, family, settings)
  components/     Assistant (Talk to Mitra), InfoCards, Places (search + booking), ui
  voice.js        Listen and speak, with the recording fallback
  ai.js           Calls the server, offline answers
  locker*.js      MediLocker storage and sample files
  data.js         Demo patient, medicines, reports
  tokens.css      Colours, type, spacing
server/
  handler.mjs     All API routes (shared by local server and Vercel)
  gateway.mjs     Local server: node server/gateway.mjs
  places.mjs      Doctor and hospital search
api/              Vercel functions, one per route
android/          Capacitor Android project
docs/screenshots/ Images in this README
```

[Back to top](#medimitra)

---

## Known limits

- **WhatsApp and Call stay greyed out** until `GOOGLE_MAPS_API_KEY` is set. OpenStreetMap has no phone numbers.
- **The microphone needs `https` or `localhost`.** Opening the site on a phone by laptop IP blocks the mic; use the APK or the Vercel link.
- **Patient data is a demo** (Ramesh Kulkarni, 68). Real records would come from ABHA or the clinic.
- **Sample MediLocker files are made up** and marked *Sample*. Tap *Remove samples* to clear them.

[Back to top](#medimitra)
