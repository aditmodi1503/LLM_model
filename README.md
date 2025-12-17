# Node + React Streaming LLM Demo

This repo demonstrates how streaming responses (SSE and chunked) from a backend LLM-like service can be consumed by a React frontend.

Quick start:

```bash
cd /Users/aditmodi/Downloads/LLM_model
# server
cd server
npm install
npm start

# in another terminal: client
cd /Users/aditmodi/Downloads/LLM_model/client
npm install
npm run dev
```

Server endpoints:
- `GET /sse` — Server-Sent Events streaming tokens
- `GET /chunked` — chunked Transfer-Encoding streaming tokens

To initialize git and push to a remote:

```bash
cd /Users/aditmodi/Downloads/LLM_model
git init
git add .
git commit -m "Initial scaffold: Node + React streaming demo"
git branch -M main
git remote add origin <YOUR_REMOTE_URL>
git push -u origin main
```

If you want me to run `git init` and commit here, say so and I'll do it.
