import React, { useState, useEffect, useRef } from 'react'
import './App.css'

export default function App() {
  const [sseTokens, setSseTokens] = useState([])
  const [chunkedText, setChunkedText] = useState('')
  const [readableText, setReadableText] = useState('')
  const [duplexText, setDuplexText] = useState('')

  const [sseLoading, setSseLoading] = useState(false)
  const [chunkedLoading, setChunkedLoading] = useState(false)
  const [readableLoading, setReadableLoading] = useState(false)
  const [duplexLoading, setDuplexLoading] = useState(false)

  const [sseError, setSseError] = useState('')
  const [chunkedError, setChunkedError] = useState('')
  const [readableError, setReadableError] = useState('')
  const [duplexError, setDuplexError] = useState('')

  const [writableStatus, setWritableStatus] = useState('')
  const [writableResult, setWritableResult] = useState(null)

  const eventSourceRef = useRef(null)

  function startSse() {
    setSseTokens([])
    setSseError('')
    setSseLoading(true)
    if (eventSourceRef.current) eventSourceRef.current.close()
    
    try {
      const es = new EventSource('http://localhost:3001/sse')
      eventSourceRef.current = es
      
      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data)
          setSseTokens((m) => [...m, data.token])
        } catch (err) {
          console.error('Parse error:', err)
        }
      }
      
      es.addEventListener('done', () => {
        es.close()
        setSseLoading(false)
      })
      
      es.onerror = (err) => {
        console.error('EventSource error:', err)
        setSseError('Stream error')
        es.close()
        setSseLoading(false)
      }
    } catch (err) {
      console.error('SSE setup error:', err)
      setSseError('Failed to start stream')
      setSseLoading(false)
    }
  }

  async function startChunked() {
    setChunkedText('')
    setChunkedError('')
    setChunkedLoading(true)
    
    try {
      const res = await fetch('http://localhost:3001/chunked')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = dec.decode(value)
        setChunkedText((t) => t + chunk)
      }
      setChunkedLoading(false)
    } catch (err) {
      console.error('Chunked error:', err)
      setChunkedError('Failed: ' + err.message)
      setChunkedLoading(false)
    }
  }

  async function startReadable() {
    setReadableText('')
    setReadableError('')
    setReadableLoading(true)
    try {
      const res = await fetch('http://localhost:3001/readable-stream')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setReadableText((t) => t + dec.decode(value))
      }
      setReadableLoading(false)
    } catch (err) {
      console.error('Readable error:', err)
      setReadableError(err.message)
      setReadableLoading(false)
    }
  }

  async function sendWritableStream() {
    setWritableStatus('sending')
    setWritableResult(null)
    try {
      const chunks = [
        'This ', 'is ', 'a ', 'client-side ', 'writable ', 'stream ', 'test.\n'
      ]

      const stream = new ReadableStream({
        start(controller) {
          let i = 0
          const id = setInterval(() => {
            if (i >= chunks.length) { controller.close(); clearInterval(id); return }
            controller.enqueue(new TextEncoder().encode(chunks[i]))
            i += 1
          }, 180)
        }
      })

      // `duplex: 'half'` is required in browsers for streaming request bodies
      // (Chrome/Edge support). If the browser doesn't support it, fall back
      // to sending a Blob instead.
      let res = null
      try {
        res = await fetch('http://localhost:3001/writable-stream', { method: 'POST', body: stream, duplex: 'half' })
      } catch (err) {
        console.warn('Streaming request failed, falling back to non-streaming upload:', err)
        // Fallback: collect chunks into a Blob and send normally
        const blob = new Blob(chunks.map((s) => new TextEncoder().encode(s)))
        res = await fetch('http://localhost:3001/writable-stream', { method: 'POST', body: blob })
      }
      const json = await res.json()
      setWritableResult(json)
      setWritableStatus('done')
    } catch (err) {
      console.error('Writable send error:', err)
      setWritableStatus('error')
      setWritableResult({ error: err.message })
    }
  }

  async function startDuplex() {
    setDuplexText('')
    setDuplexError('')
    setDuplexLoading(true)
    try {
      const res = await fetch('http://localhost:3001/duplex')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setDuplexText((t) => t + dec.decode(value))
      }
      setDuplexLoading(false)
    } catch (err) {
      console.error('Duplex error:', err)
      setDuplexError(err.message)
      setDuplexLoading(false)
    }
  }

  useEffect(() => {
    return () => { if (eventSourceRef.current) eventSourceRef.current.close() }
  }, [])

  return (
    <div className="container">
      <h1>⚡ LLM Streaming Demo</h1>
      <p className="info">
        This demo shows how large language models stream responses. Instead of waiting for the entire response,
        the server sends data in small chunks (tokens/words) in real-time, so you see the output appear incrementally.
      </p>

      <div className="demo-section">
        <h2>1. Server-Sent Events (SSE)</h2>
        <p className="desc">Real-time event-based streaming</p>
        <button onClick={startSse} disabled={sseLoading}>
          {sseLoading ? 'Streaming...' : 'Start SSE Stream'}
        </button>
        {sseError && <div className="error">{sseError}</div>}
        <div className="output">
          <strong>Response:</strong>
          <div className="text">{sseTokens.join(' ') || '(waiting for stream...)'}</div>
        </div>
      </div>

      <div className="demo-section">
        <h2>2. Chunked Transfer Encoding</h2>
        <p className="desc">HTTP chunked streaming (plain text)</p>
        <button onClick={startChunked} disabled={chunkedLoading}>
          {chunkedLoading ? 'Streaming...' : 'Start Chunked Stream'}
        </button>
        {chunkedError && <div className="error">{chunkedError}</div>}
        <div className="output">
          <strong>Response:</strong>
          <div className="text">{chunkedText || '(waiting for stream...)'}</div>
        </div>
      </div>

      <div className="demo-section">
        <h2>3. Readable stream (server-side Readable)</h2>
        <p className="desc">Server constructs a Readable stream and pipes it to the response</p>
        <button onClick={startReadable} disabled={readableLoading}>
          {readableLoading ? 'Streaming...' : 'Start Readable Stream'}
        </button>
        {readableError && <div className="error">{readableError}</div>}
        <div className="output">
          <strong>Response:</strong>
          <div className="text">{readableText || '(waiting for stream...)'}</div>
        </div>
      </div>

      <div className="demo-section">
        <h2>4. Writable stream (client → server)</h2>
        <p className="desc">Client streams data to the server; server writes to a file</p>
        <button onClick={sendWritableStream} disabled={writableStatus === 'sending'}>
          {writableStatus === 'sending' ? 'Sending...' : 'Send Writable Stream'}
        </button>
        <div className="output">
          <strong>Status:</strong>
          <div className="text">{writableStatus || '(idle)'}</div>
          {writableResult && <pre style={{ marginTop: 10 }}>{JSON.stringify(writableResult, null, 2)}</pre>}
        </div>
      </div>

      <div className="demo-section">
        <h2>5. Duplex stream (server-side Duplex)</h2>
        <p className="desc">Server exposes a Duplex-like stream that transforms data (to uppercase)</p>
        <button onClick={startDuplex} disabled={duplexLoading}>
          {duplexLoading ? 'Streaming...' : 'Start Duplex Stream'}
        </button>
        {duplexError && <div className="error">{duplexError}</div>}
        <div className="output">
          <strong>Response:</strong>
          <div className="text">{duplexText || '(waiting for stream...)'}</div>
        </div>
      </div>
    </div>
  )
}
