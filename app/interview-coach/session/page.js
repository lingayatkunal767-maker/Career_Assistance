'use client'

import { useEffect, useState, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useUser } from '@clerk/nextjs'

const BACKEND = 'http://127.0.0.1:8000'

// ── Sarvam TTS: fetch WAV from backend, play it ────────────────────────────
async function speakWithSarvam(text, onEnd) {
  try {
    const res = await fetch(`${BACKEND}/sarvam/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, speaker: 'simran', pace: 1.0, language_code: 'en-IN' }),
    })
    if (!res.ok) throw new Error('TTS failed')
    const { audio_base64 } = await res.json()
    const bytes = Uint8Array.from(atob(audio_base64), c => c.charCodeAt(0))
    const blob = new Blob([bytes], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.onended = () => { URL.revokeObjectURL(url); onEnd?.() }
    audio.onerror = () => { URL.revokeObjectURL(url); onEnd?.() }
    audio.play()
    return audio
  } catch (e) {
    console.error('Sarvam TTS error:', e)
    onEnd?.()
    return null
  }
}

// ── Sarvam STT: send recorded blob to backend ─────────────────────────────
async function transcribeWithSarvam(audioBlob) {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  form.append('language_code', 'en-IN')
  const res = await fetch(`${BACKEND}/sarvam/stt`, { method: 'POST', body: form })
  if (!res.ok) throw new Error('STT failed')
  const data = await res.json()
  return data.transcript || ''
}

// ── Main component ─────────────────────────────────────────────────────────
function VoiceSessionInner() {
  const router = useRouter()
  const params = useSearchParams()
  const { isLoaded, isSignedIn, user } = useUser()

  const sessionId  = params.get('session_id')
  const role       = params.get('role') || 'Software Engineer'
  const difficulty = params.get('difficulty') || 'junior'
  const rawQ       = params.get('questions')

  const [questions,   setQuestions]   = useState([])
  const [idx,         setIdx]         = useState(0)
  const [phase,       setPhase]       = useState('loading')  // loading|speaking|recording|processing|result|done
  const [transcript,  setTranscript]  = useState('')
  const [answers,     setAnswers]     = useState([])
  const [feedback,    setFeedback]    = useState(null)
  const [audioLevel,  setAudioLevel]  = useState(0)
  const [error,       setError]       = useState('')
  const [isPlaying,   setIsPlaying]   = useState(false)

  const mediaRecRef  = useRef(null)
  const chunksRef    = useRef([])
  const audioRef     = useRef(null)
  const animRef      = useRef(null)
  const analyserRef  = useRef(null)
  const streamRef    = useRef(null)
  const vizStreamRef = useRef(null)
  const audioCtxRef  = useRef(null)
  const startedRef   = useRef(false)

  // parse questions
  useEffect(() => {
    if (!rawQ) { setError('No questions. Go back and start a new session.'); return }
    try {
      setQuestions(JSON.parse(decodeURIComponent(rawQ)))
      setPhase('speaking')
    } catch { setError('Could not load questions. Please retry.') }
  }, [rawQ])

  // auth guard
  useEffect(() => {
    if (isLoaded && !isSignedIn) router.push('/')
  }, [isLoaded, isSignedIn, router])

  // ask question whenever phase=speaking and idx changes
  useEffect(() => {
    if (phase !== 'speaking' || questions.length === 0) return
    if (startedRef.current === idx) return
    startedRef.current = idx

    setTranscript('')
    setFeedback(null)
    const q = questions[idx]
    const text = idx === 0
      ? `Welcome to your ${difficulty} level ${role} interview. Question 1. ${q.question}`
      : `Question ${idx + 1}. ${q.question}`

    setIsPlaying(true)
    speakWithSarvam(text, () => {
      setIsPlaying(false)
      setPhase('recording')
    }).then(a => { audioRef.current = a })
  }, [phase, idx, questions])

  // recording phase: start mic + timer + visualizer
  useEffect(() => {
    if (phase === 'recording') { startRecording(); startViz() }
    else { stopViz() }
    return () => { stopViz() }
  }, [phase])

  // ── Recording ─────────────────────────────────────────────────────────────
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const rec = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      rec.start(200)
      mediaRecRef.current = rec
    } catch (e) { setError('Microphone access denied. Please allow mic permissions.') }
  }

  function stopRecording() {
    return new Promise(resolve => {
      const rec = mediaRecRef.current
      if (!rec || rec.state === 'inactive') { resolve(null); return }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        streamRef.current?.getTracks().forEach(t => t.stop())
        resolve(blob)
      }
      rec.stop()
    })
  }

  // ── Audio Visualizer ─────────────────────────────────────────────────────
  async function startViz() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      vizStreamRef.current = stream
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 128
      analyserRef.current = analyser
      ctx.createMediaStreamSource(stream).connect(analyser)
      const data = new Uint8Array(analyser.frequencyBinCount)
      const tick = () => {
        analyser.getByteFrequencyData(data)
        const avg = data.reduce((a, b) => a + b, 0) / data.length
        setAudioLevel(Math.min(avg / 70, 1))
        animRef.current = requestAnimationFrame(tick)
      }
      tick()
    } catch {}
  }

  function stopViz() {
    if (animRef.current) cancelAnimationFrame(animRef.current)
    if (vizStreamRef.current) {
      vizStreamRef.current.getTracks().forEach(t => t.stop())
      vizStreamRef.current = null
    }
    const ctx = audioCtxRef.current
    if (ctx && ctx.state !== 'closed') {
      try { ctx.close() } catch {}
    }
    audioCtxRef.current = null
    setAudioLevel(0)
  }

  // ── Submit answer ─────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    setPhase('processing')
    audioRef.current?.pause()

    const blob = await stopRecording()
    const currentQ = questions[idx]
    let userAnswer = '(No answer recorded)'

    // STT via Sarvam
    if (blob && blob.size > 1000) {
      try {
        setTranscript('Transcribing...')
        userAnswer = await transcribeWithSarvam(blob)
        setTranscript(userAnswer || '(No speech detected)')
      } catch (e) {
        console.error('STT error:', e)
        setTranscript('(Transcription failed)')
      }
    } else {
      setTranscript('(No audio captured)')
    }

    // Evaluate via Gemini
    let evalResult = { score: 5, feedback: 'Answer recorded.', is_correct: false, match_score: 0 }
    try {
      const res = await fetch(`${BACKEND}/interview/submit-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: currentQ.question_id || currentQ.question_bank_id || sessionId || 'local',
          question_text: currentQ.question,
          expected_answer: currentQ.expected_answer || '',
          keywords: currentQ.keywords || [],
          topic: currentQ.topic || null,
          skills: currentQ.skills || [],
          jd_tags: currentQ.jd_tags || [],
          user_answer: userAnswer,
        }),
      })
      if (res.ok) { const d = await res.json(); if (d.score !== undefined) evalResult = d }
    } catch {}

    const entry = {
      question: currentQ.question,
      answer: userAnswer,
      score: evalResult.score ?? 5,
      feedback: evalResult.feedback ?? '',
      is_correct: !!evalResult.is_correct,
      match_score: evalResult.match_score ?? 0,
    }
    setFeedback(entry)
    setAnswers(prev => [...prev, entry])
    setPhase('result')

    const verdict = entry.is_correct ? 'Correct.' : 'Incorrect.'
    const fbText = `${verdict} Score: ${entry.score} out of 10. ${(entry.feedback || '').slice(0, 150)}`
    const isLast = idx >= questions.length - 1
    setIsPlaying(true)
    speakWithSarvam(fbText, () => {
      setIsPlaying(false)
      if (isLast) { setPhase('done') }
      else { setIdx(i => i + 1); setPhase('speaking') }
    })
  }, [idx, questions, sessionId])

  const handleSkip = useCallback(async () => {
    audioRef.current?.pause()
    await stopRecording()
    const isLast = idx >= questions.length - 1
    setAnswers(prev => [...prev, { question: questions[idx]?.question || '', answer: '(Skipped)', score: 0, feedback: 'Skipped.' }])
    if (isLast) { setPhase('done') }
    else { setIdx(i => i + 1); setPhase('speaking') }
  }, [idx, questions])

  // ─────────────────────────────────────────────────────────────────────────
  if (!isLoaded || !isSignedIn) return null
  if (error) return (
    <div className="min-h-screen bg-[#0a0a12] flex flex-col items-center justify-center p-8 text-center">
      <p className="text-5xl mb-4">⚠️</p>
      <p className="text-red-400 text-lg mb-6">{error}</p>
      <button onClick={() => router.push('/interview-coach')} className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition">← Back</button>
    </div>
  )

  const totalScore = answers.reduce((s, a) => s + (a.score || 0), 0)
  const maxScore = answers.length * 10
  const avgScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0
  const correctCount = answers.filter(a => a.is_correct).length
  const wrongCount = answers.length - correctCount
  const scoreColor = avgScore >= 70 ? '#4ade80' : avgScore >= 40 ? '#facc15' : '#f87171'

  // ── DONE SCREEN ──────────────────────────────────────────────────────────
  if (phase === 'done') return (
    <div className="min-h-screen bg-[#0a0a12] text-white flex flex-col items-center justify-center p-6" style={{ fontFamily: "'Inter',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');`}</style>
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🎉</div>
          <h1 className="text-3xl font-extrabold mb-1">Interview Complete!</h1>
          <p className="text-gray-400">{role} · {difficulty} · {questions.length} questions</p>
        </div>
        <div className="flex justify-center mb-6">
          <div className="relative w-32 h-32">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1e1e2e" strokeWidth="3"/>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke={scoreColor} strokeWidth="3" strokeDasharray={`${avgScore},100`} strokeLinecap="round"/>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black" style={{ color: scoreColor }}>{avgScore}%</span>
              <span className="text-xs text-gray-400 uppercase tracking-widest">Score</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          <div className="bg-[#13131f] border border-white/10 rounded-full px-4 py-2 text-sm text-gray-300">
            ✅ Correct: <span className="font-semibold text-white">{correctCount}</span>
          </div>
          <div className="bg-[#13131f] border border-white/10 rounded-full px-4 py-2 text-sm text-gray-300">
            ❌ Wrong: <span className="font-semibold text-white">{wrongCount}</span>
          </div>
          <div className="bg-[#13131f] border border-white/10 rounded-full px-4 py-2 text-sm text-gray-300">
            Total Score: <span className="font-semibold text-white">{totalScore}/{maxScore}</span>
          </div>
        </div>
        <div className="space-y-4 mb-8">
          {answers.map((a, i) => (
            <div key={i} className="bg-[#13131f] border border-white/10 rounded-2xl p-5">
              <div className="flex justify-between items-start gap-3 mb-3">
                <p className="text-sm font-semibold text-gray-300 flex-1">Q{i + 1}. {a.question}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full border ${a.is_correct ? 'text-emerald-300 border-emerald-400/40' : 'text-rose-300 border-rose-400/40'}`}>
                    {a.is_correct ? 'Correct' : 'Wrong'}
                  </span>
                  <span className="font-black text-lg shrink-0" style={{ color: a.score >= 7 ? '#4ade80' : a.score >= 4 ? '#facc15' : '#f87171' }}>{a.score}/10</span>
                </div>
              </div>
              <div className="bg-[#0a0a18] rounded-xl p-3 mb-3">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Your Answer</p>
                <p className="text-sm text-gray-300">{a.answer}</p>
              </div>
              <div className="flex gap-2">
                <span className="text-indigo-400">💡</span>
                <p className="text-sm text-indigo-300">{a.feedback}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-4">
          <button onClick={() => router.push('/interview-coach')} className="flex-1 py-3 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 transition font-semibold">← New Session</button>
          <button onClick={() => router.push('/dashboard')} className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition font-semibold">Dashboard</button>
        </div>
      </div>
    </div>
  )

  // ── ACTIVE INTERVIEW SCREEN ───────────────────────────────────────────────
  const progress = questions.length > 0 ? (idx / questions.length) * 100 : 0
  const isRecording = phase === 'recording'
  const isSpeaking  = phase === 'speaking' || isPlaying
  const isProcessing = phase === 'processing'
  const isResult    = phase === 'result'

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white flex flex-col" style={{ fontFamily: "'Inter',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
        @keyframes pulse-ring { 0%{box-shadow:0 0 0 0 rgba(99,102,241,.5)} 70%{box-shadow:0 0 0 22px rgba(99,102,241,0)} 100%{box-shadow:0 0 0 0 rgba(99,102,241,0)} }
        .pulse { animation: pulse-ring 1.5s ease infinite; }
        @keyframes wave { 0%,100%{transform:scaleY(.3)} 50%{transform:scaleY(1)} }
        .wave { animation: wave 1.1s ease-in-out infinite; transform-origin:bottom; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
        .fade-up { animation: fadeUp .4s ease both; }
        @keyframes spin { to{transform:rotate(360deg)} }
        .spin { animation: spin 1s linear infinite; }
      `}</style>

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0d0d1a]">
        <div className="flex items-center gap-3">
          <button onClick={() => { audioRef.current?.pause(); router.push('/interview-coach') }} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 transition">✕</button>
          <div>
            <p className="font-bold text-sm">{role}</p>
            <p className="text-xs text-gray-500 capitalize">{difficulty} level</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400 font-medium">{idx + 1} / {questions.length}</span>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-0.5 bg-white/5"><div className="h-full bg-indigo-500 transition-all duration-700" style={{ width: `${progress}%` }}/></div>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 max-w-xl mx-auto w-full">

        {/* Avatar */}
        <div className="relative mb-8 flex items-center justify-center">
          {(isSpeaking || isRecording) && (
            <div className="absolute w-40 h-40 rounded-full border border-indigo-500/20 animate-ping" style={{ animationDuration: '2s' }}/>
          )}
          {isRecording && <div className="absolute w-28 h-28 rounded-full bg-violet-600/20 pulse"/>}
          <div className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl z-10 border-2 transition-all duration-500
            ${isSpeaking ? 'bg-indigo-600 border-indigo-400 shadow-[0_0_30px_rgba(99,102,241,.5)]'
              : isRecording ? 'bg-violet-700 border-violet-400 shadow-[0_0_25px_rgba(139,92,246,.5)]'
              : isProcessing ? 'bg-amber-600/80 border-amber-400' : isResult ? 'bg-emerald-700 border-emerald-400' : 'bg-[#1a1a2e] border-white/10'}`}>
            {isSpeaking ? '🤖' : isRecording ? '🎤' : isProcessing ? '⚙️' : isResult ? '✅' : '🤖'}
          </div>

          {/* Sarvam badge */}
          <div className="absolute -bottom-6 flex items-center gap-1 bg-[#13131f] border border-white/10 rounded-full px-2.5 py-0.5">
            <span className="text-[10px] text-indigo-400 font-semibold">Powered by Sarvam AI</span>
          </div>

          {/* Voice bars while recording */}
          {isRecording && (
            <div className="absolute -bottom-12 flex items-end gap-0.5" style={{ height: 24 }}>
              {[...Array(9)].map((_, i) => (
                <div key={i} className="w-1 bg-violet-400 rounded-full wave"
                  style={{ height: `${6 + audioLevel * 18}px`, animationDelay: `${i * 0.1}s`, opacity: 0.5 + audioLevel * 0.5 }}/>
              ))}
            </div>
          )}
        </div>

        {/* Status label */}
        <p className="text-xs font-semibold uppercase tracking-widest mt-6 mb-5"
          style={{ color: isSpeaking ? '#818cf8' : isRecording ? '#a78bfa' : isProcessing ? '#fbbf24' : isResult ? '#4ade80' : '#6b7280' }}>
          {isSpeaking ? '🔊 Sarvam AI is speaking...' : isRecording ? '🎤 Recording — speak now' : isProcessing ? '⚙️ Transcribing & evaluating...' : isResult ? '✅ Feedback ready' : 'Loading...'}
        </p>

        {/* Question card */}
        {questions[idx] && (
          <div key={idx} className="fade-up w-full bg-[#13131f] border border-white/10 rounded-2xl p-6 mb-5 shadow-xl">
            <p className="text-xs text-indigo-400 font-semibold uppercase tracking-wider mb-3">Question {idx + 1}</p>
            <p className="text-lg font-semibold leading-relaxed">{questions[idx].question}</p>
          </div>
        )}

        {/* Transcript */}
        {(isRecording || isProcessing || isResult) && (
          <div className="fade-up w-full bg-[#0d0d1a] border border-white/5 rounded-xl p-4 mb-5 min-h-[70px]">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Your Answer</p>
            <p className="text-sm text-gray-300 leading-relaxed">
              {isProcessing && transcript === 'Transcribing...'
                ? <span className="flex items-center gap-2 text-amber-400"><span className="w-3 h-3 border border-amber-400 border-t-transparent rounded-full spin inline-block"/>Transcribing via Sarvam...</span>
                : transcript || <span className="text-gray-600 italic">Start speaking...</span>}
            </p>
          </div>
        )}

        {/* Feedback */}
        {isResult && feedback && (
          <div className="fade-up w-full bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-4 mb-5">
            <div className="flex justify-between mb-2">
              <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">AI Feedback</p>
              <span className="text-emerald-400 font-black">{feedback.score}/10</span>
            </div>
            <p className="text-sm text-emerald-200">{feedback.feedback}</p>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-3 w-full">
          {isRecording && (
            <button onClick={handleSubmit} className="flex-1 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 transition font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(99,102,241,.4)]">
              ✓ Submit Answer
            </button>
          )}
          {(isRecording || isSpeaking) && (
            <button onClick={handleSkip} className="px-5 py-4 rounded-2xl border border-white/10 text-gray-400 hover:bg-white/5 transition font-semibold">
              Skip →
            </button>
          )}
        </div>
      </main>
    </div>
  )
}

export default function VoiceSessionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a12] flex items-center justify-center">
        <div className="text-center text-white">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
          <p className="text-gray-400 text-sm">Loading session...</p>
        </div>
      </div>
    }>
      <VoiceSessionInner />
    </Suspense>
  )
}
