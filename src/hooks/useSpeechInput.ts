import { useEffect, useRef, useState } from 'react'

export interface SpeechInput {
  supported: boolean
  listening: string | null
  toast: string | null
  toggle: (key: string, currentValue: string, onUpdate: (v: string) => void) => void
}

export function useSpeechInput(): SpeechInput {
  const [supported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
  })

  const [listening, setListening] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const recRef = useRef<any>(null)
  // Committed text = value at recording-start + all finalized speech results so far.
  // Interim (in-progress) words are appended on top for display only.
  const baseRef = useRef('')
  const onUpdateRef = useRef<((v: string) => void) | null>(null)
  // True while the user intends to keep recording. Lets onend restart on mobile Chrome
  // which auto-kills continuous recognition after ~5 s.
  const activeRef = useRef(false)

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(id)
  }, [toast])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeRef.current = false
      if (recRef.current) {
        recRef.current.onend = null
        recRef.current.onerror = null
        try { recRef.current.stop() } catch { /* ignore */ }
      }
    }
  }, [])

  function stopCurrent() {
    activeRef.current = false
    if (recRef.current) {
      // Null out handlers before stop() so the auto-fired onend doesn't clear state again
      recRef.current.onend = null
      recRef.current.onerror = null
      try { recRef.current.stop() } catch { /* ignore */ }
      recRef.current = null
    }
    setListening(null)
    onUpdateRef.current = null
  }

  function startSession(key: string, currentValue: string, onUpdate: (v: string) => void) {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const rec = new SR()
    rec.lang = 'en-IN'
    rec.continuous = true
    rec.interimResults = true

    baseRef.current = currentValue
    onUpdateRef.current = onUpdate
    activeRef.current = true

    rec.onresult = (event: any) => {
      let finalText = ''
      let interimText = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = (event.results[i][0].transcript as string)
        if (event.results[i].isFinal) {
          finalText += t
        } else {
          interimText += t
        }
      }
      if (finalText) {
        const sep = baseRef.current.trim() ? ' ' : ''
        baseRef.current = baseRef.current + sep + finalText.trim()
      }
      const display = interimText.trim()
        ? baseRef.current + (baseRef.current.trim() ? ' ' : '') + interimText
        : baseRef.current
      onUpdateRef.current?.(display)
    }

    rec.onerror = (event: any) => {
      const err = event.error as string
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        activeRef.current = false
        setToast('Please allow microphone access')
        recRef.current = null
        setListening(null)
      } else if (err === 'no-speech') {
        // Let onend restart — just surface feedback
        setToast("Didn't catch that, try again")
      } else if (err === 'aborted') {
        // Intentional stop from stopCurrent(), nothing to do
      } else {
        setToast('Microphone error — try again')
        activeRef.current = false
        recRef.current = null
        setListening(null)
      }
    }

    rec.onend = () => {
      if (activeRef.current) {
        // Mobile Chrome stops continuous recognition after ~5 s; restart transparently.
        try {
          rec.start()
          return
        } catch { /* fall through */ }
      }
      recRef.current = null
      setListening(null)
    }

    try {
      rec.start()
      recRef.current = rec
      setListening(key)
    } catch {
      setToast('Could not start microphone')
      activeRef.current = false
    }
  }

  function toggle(key: string, currentValue: string, onUpdate: (v: string) => void) {
    if (listening === key) {
      stopCurrent()
      return
    }
    if (listening) stopCurrent()
    startSession(key, currentValue, onUpdate)
  }

  return { supported, listening, toast, toggle }
}
