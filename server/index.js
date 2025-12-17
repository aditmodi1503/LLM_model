const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

// SSE endpoint
app.get('/sse', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();

  const tokens = [
    'Hello', 'from', 'the', 'LLM', 'stream.', 'This', 'is', 'a', 'simulated', 'token', 'sequence.'
  ];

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
  const tokens = ['Streaming', 'chunk', 'by', 'chunk', 'from', 'server', '...'];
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

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
