import React, { useState, useEffect, useRef } from 'react'

export default function App() {
  const [sseMessages, setSseMessages] = useState([])
  const [chunkedText, setChunkedText] = useState('')
  const eventSourceRef = useRef(null)

  function startSse() {
    if (eventSourceRef.current) eventSourceRef.current.close()
    const es = new EventSource('http://localhost:3001/sse')
    eventSourceRef.current = es
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        setSseMessages((m) => [...m, data.token])
      } catch (err) {
        // ignore
      }
    }
    es.addEventListener('done', () => es.close())
  }

  async function startChunked() {
    setChunkedText('')
    const res = await fetch('http://localhost:3001/chunked')
    const reader = res.body.getReader()
    const dec = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      setChunkedText((t) => t + dec.decode(value))
    }
  }

  useEffect(() => {
    return () => { if (eventSourceRef.current) eventSourceRef.current.close() }
  }, [])

  return (
    <div style={{ padding: 20 }}>
      <h2>LLM Streaming Demo</h2>
      <div style={{ marginBottom: 12 }}>
        <button onClick={startSse}>Start SSE stream</button>
        <div>
          <strong>SSE tokens:</strong>
          <div>{sseMessages.join(' ')}</div>
        </div>
      </div>

      <div>
        <button onClick={startChunked}>Start chunked stream</button>
        <div>
          <strong>Chunked stream:</strong>
          <div>{chunkedText}</div>
        </div>
      </div>
    </div>
  )
}
