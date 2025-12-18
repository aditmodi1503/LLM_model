# Node + React Streaming LLM Demo

This repo demonstrates how streaming responses (SSE and chunked) from a backend LLM-like service can be consumed by a React frontend.

Quick start:

Server endpoints (demo)

- `GET /sse` — Server-Sent Events streaming tokens (EventSource client)
- `GET /chunked` — chunked Transfer-Encoding plain text stream (fetch + reader)
- `GET /readable-stream` — server constructs a Node `Readable` and pipes it to the response
- `POST /writable-stream` — client streams an HTTP request body to the server; server writes to a file (uploads/)
- `GET /duplex` — server demonstrates a `Duplex`-like transform (uppercases written tokens) and streams the transformed output

Notes

- The server reads example token data from `server/data.json` at startup. Edit that file and restart the server to try different streamed content.
- The writable-stream demo requires a browser that supports streaming request bodies. The client includes a fallback that sends a Blob if streaming requests aren't supported.

Testing each demo

- SSE: open the client at `http://localhost:5173` and click "Start SSE Stream" — tokens appear as SSE events.
- Chunked: click "Start Chunked Stream" — text arrives incrementally via the fetch stream reader.
- Readable: click "Start Readable Stream" — server-created Readable is piped to the response and displayed.
- Writable: click "Send Writable Stream" — the client streams chunks to `POST /writable-stream`; the server writes the upload to `server/uploads/upload_<timestamp>.txt` and returns JSON with the saved `path` and `bytes`.
- Duplex: click "Start Duplex Stream" — server writes tokens into a Duplex transform which uppercases data; the client displays the transformed stream.

Run & verify

```bash
# server
cd /LLM_model/server
npm install
npm start

# client (separate terminal)
cd /LLM_model/client
npm install
npm run dev

# open http://localhost:5173 in your browser
```
