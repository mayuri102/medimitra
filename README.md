# MediMitra — voice-first health companion (hackathon draft)

## Run (web + AI gateway, one process)
    npm install
    cp .env.example .env      # add GROQ_API_KEY and/or MISTRAL_API_KEY
    npm run build
    npm run gateway           # http://localhost:8787  (serves the app + /api/chat)

Dev with hot reload: `npm run gateway` in one terminal, `npm run dev` in another (Vite proxies /api).

## Doctor & hospital search (Find doctor)
- With `GOOGLE_MAPS_API_KEY` (Places API (New) enabled): real places with phone numbers, so Book appointment → WhatsApp / Call work.
- Without it: real places from OpenStreetMap (no phone numbers). Bidar is cached in `server/bidar-osm.json`, so the demo works offline.

## AI providers (fallback order)
Groq (qwen/qwen3.8-27b, then openai/gpt-oss-120b) → Mistral → NVIDIA NIM → local Ollama → built-in offline answers.
Keys stay on the gateway, never in the app. The model only picks *which* card to show;
cards are drawn from real records, so it cannot invent lab values on screen.

## Android APK
    npm run android
    cd android && ./gradlew assembleDebug
APK: android/app/build/outputs/apk/debug/app-debug.apk
In the app: Settings → AI gateway → http://<your-laptop-LAN-IP>:8787 (or a deployed URL).
Without a gateway the app still answers from on-device offline intents.
