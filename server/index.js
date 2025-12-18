const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());

// Load data from JSON file
const dataPath = path.join(__dirname, 'data.json');
let data = {};
try {
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  data = JSON.parse(rawData);
  console.log('✓ Data loaded from data.json');
} catch (err) {
  console.error('✗ Error loading data.json:', err.message);
  process.exit(1);
}

// SSE endpoint
app.get('/sse', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();

  const tokens = data.sse_tokens || [];

  let i = 0;
  const t = setInterval(() => {
    if (i >= tokens.length) {
      res.write('event: done\n');
      res.write('data: [DONE]\n\n');
      clearInterval(t);
      return res.end();
    }
    const payload = JSON.stringify({ token: tokens[i], index: i });
    res.write(`data: ${payload}\n\n`);
    i += 1;
  }, 300);

  req.on('close', () => {
    clearInterval(t);
  });
});

// Chunked text stream (no SSE framing)
app.get('/chunked', (req, res) => {
  res.set({
    'Content-Type': 'text/plain; charset=utf-8',
    'Transfer-Encoding': 'chunked',
    'Cache-Control': 'no-cache',
  });
  const tokens = data.chunked_tokens || [];
  let i = 0;
  const t = setInterval(() => {
    if (i >= tokens.length) {
      clearInterval(t);
      return res.end();
    }
    res.write(tokens[i] + ' ');
    i += 1;
  }, 250);

  req.on('close', () => clearInterval(t));
});

// Readable stream demo (server creates a Readable and pipes it)
const { Readable, Duplex, Transform } = require('stream');

app.get('/readable-stream', (req, res) => {
  res.set({
    'Content-Type': 'text/plain; charset=utf-8',
    'Transfer-Encoding': 'chunked',
    'Cache-Control': 'no-cache',
  });

  const tokens = data.sse_tokens || [];
  // Create a Readable from an array of strings and pipe it to the response
  const readable = Readable.from(tokens.map((t) => t + ' '));
  readable.pipe(res);

  req.on('close', () => {
    readable.destroy();
  });
});

// Writable stream demo (client streams data to server which writes to a file)
app.post('/writable-stream', (req, res) => {
  const uploads = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploads)) fs.mkdirSync(uploads, { recursive: true });
  const outPath = path.join(uploads, `upload_${Date.now()}.txt`);
  const writeStream = fs.createWriteStream(outPath);

  let bytes = 0;
  req.on('data', (chunk) => {
    bytes += chunk.length;
  });

  req.pipe(writeStream);

  writeStream.on('finish', () => {
    res.json({ ok: true, path: outPath, bytes });
  });
  writeStream.on('error', (err) => {
    console.error('Write stream error:', err);
    res.status(500).json({ error: err.message });
  });
});

// Duplex stream demo (server-side Duplex that echoes transformed data)
app.get('/duplex', (req, res) => {
  res.set({
    'Content-Type': 'text/plain; charset=utf-8',
    'Transfer-Encoding': 'chunked',
    'Cache-Control': 'no-cache',
  });

  class UpperDuplex extends Duplex {
    _read() {}
    _write(chunk, encoding, callback) {
      // write side transforms to uppercase and makes available on read side
      this.push(chunk.toString().toUpperCase());
      callback();
    }
    _final(cb) { this.push(null); cb(); }
  }

  const duplex = new UpperDuplex();
  // feed data into duplex's writable side while piping its readable side to response
  const tokens = data.sse_tokens || [];
  let i = 0;
  const t = setInterval(() => {
    if (i >= tokens.length) {
      duplex.end();
      clearInterval(t);
      return;
    }
    duplex.write(tokens[i] + ' ');
    i += 1;
  }, 220);

  duplex.pipe(res);
  req.on('close', () => { clearInterval(t); duplex.destroy(); });
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
