// MediMitra AI gateway (local). Zero dependencies, Node 18+.
// Keeps API keys on the server and falls back across free providers:
//   Groq (fastest) -> Mistral -> NVIDIA NIM -> local Ollama.
// Run: node server/gateway.mjs   (reads ./.env if present)
import http from 'node:http'
import { handle, banner, PORT } from './handler.mjs'

http.createServer((req, res) => handle(req, res)).listen(PORT, () => console.log(banner()))
