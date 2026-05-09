'use client'

import { useEffect, useState, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

const BACKEND = 'http://127.0.0.1:8000'

// TTS: fetch WAV from backend, play it
async function speakWithVoice(text, onEnd) {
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
    console.error('TTS error:', e)
    onEnd?.()
    return null
  }
}

// STT: send recorded blob to backend
async function transcribeWithVoice(audioBlob) {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  form.append('language_code', 'en-IN')
  const res = await fetch(`${BACKEND}/sarvam/stt`, { method: 'POST', body: form })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    console.warn('STT request failed', detail)
    return '__stt_error__'
  }
  const data = await res.json().catch(() => ({}))
  return data.transcript || ''
}

function VoiceSessionInner() {
  const router = useRouter()
  const params = useSearchParams()
  const { isLoaded, isSignedIn, user } = useUser()

  const sessionId  = params.get('session_id')
  const role       = params.get('role') || 'Software Engineer'
  const difficulty = params.get('difficulty') || 'junior'
  const rawQ       = params.get('questions')
  const resumeUsed = params.get('resume') === '1'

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
      ? `Hello, thanks for joining today. We will start with introductions. ${q.question}`
      : `Next question. ${q.question}`

    setIsPlaying(true)
    speakWithVoice(text, () => {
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

  const handleSubmit = useCallback(async () => {
    setPhase('processing')
    audioRef.current?.pause()

    const blob = await stopRecording()
    const currentQ = questions[idx]
    let userAnswer = '(No answer recorded)'

    // STT
    if (blob && blob.size > 1000) {
      try {
        setTranscript('Transcribing...')
        userAnswer = await transcribeWithVoice(blob)
        if (userAnswer === '__stt_error__') {
          userAnswer = '(Transcription unavailable)'
        }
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
    speakWithVoice(fbText, () => {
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

  if (!isLoaded || !isSignedIn) return null
  if (error) return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-8 text-center">
      <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center text-secondary mb-4">
        <span className="material-symbols-outlined text-[28px]">error</span>
      </div>
      <p className="text-primary text-lg mb-6">{error}</p>
      <button onClick={() => router.push('/interview-coach')} className="px-6 py-3 bg-primary text-on-primary rounded-xl hover:opacity-90 transition">Back to Interview Coach</button>
    </div>
  )

  const totalScore = answers.reduce((s, a) => s + (a.score || 0), 0)
  const maxScore = answers.length * 10
  const avgScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0
  const correctCount = answers.filter(a => a.is_correct).length
  const wrongCount = answers.length - correctCount
  const scoreColor = avgScore >= 70 ? '#4ade80' : avgScore >= 40 ? '#facc15' : '#f87171'

  // DONE SCREEN
  if (phase === 'done') return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">CareerPath</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Professional Hub</p>
          </div>
        </div>

        <ul className="flex flex-col gap-base flex-1">
          <li>
            <Link className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/dashboard">
              <span className="material-symbols-outlined">dashboard</span>
              <span className="font-label-sm text-label-sm">Dashboard</span>
            </Link>
          </li>
          <li>
            <Link className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200" href="/interview-coach">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
              <span className="font-label-sm text-label-sm">Interview Coach</span>
            </Link>
          </li>
          <li>
            <Link href="/resume-matcher" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">description</span>
              <span className="font-label-sm text-label-sm">Resume Matcher</span>
            </Link>
          </li>
          <li>
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          <li>
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">analytics</span>
              <span className="font-label-sm text-label-sm">Feedback</span>
            </Link>
          </li>
        </ul>

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
            Upgrade to Pro
          </button>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">logout</span>
            Logout
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-error rounded-full border-2 border-surface"></span>
            </button>
            <button className="text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">help</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 lg:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>military_tech</span>
                </div>
                <div>
                  <h2 className="text-headline-md font-headline-md text-primary">Interview Complete</h2>
                  <p className="text-[13px] text-on-surface-variant capitalize">{role} - {difficulty} - {questions.length} questions</p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface px-3 py-1 text-[12px] text-on-surface-variant">
                {resumeUsed ? 'Resume aligned' : 'General interview'}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="rounded-xl border border-outline-variant bg-surface p-4">
                <p className="text-[12px] uppercase tracking-wider text-on-surface-variant">Average Score</p>
                <p className="text-2xl font-bold text-primary mt-2">{avgScore}%</p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4">
                <p className="text-[12px] uppercase tracking-wider text-on-surface-variant">Correct</p>
                <p className="text-2xl font-bold text-primary mt-2">{correctCount}</p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4">
                <p className="text-[12px] uppercase tracking-wider text-on-surface-variant">Total Score</p>
                <p className="text-2xl font-bold text-primary mt-2">{totalScore}/{maxScore}</p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            <div className="xl:col-span-2 space-y-gutter">
              {answers.map((a, i) => (
                <div key={i} className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <p className="text-[15px] font-semibold text-on-surface flex-1">Q{i + 1}. {a.question}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-[12px] px-2 py-1 rounded-full border ${a.is_correct ? 'text-primary border-primary/30' : 'text-on-surface-variant border-outline-variant'}`}>
                        {a.is_correct ? 'Strong' : 'Needs work'}
                      </span>
                      <span className="text-[14px] font-semibold text-primary">{a.score}/10</span>
                    </div>
                  </div>
                  <div className="bg-surface rounded-xl border border-outline-variant p-3 mb-3">
                    <p className="text-[11px] text-on-surface-variant uppercase tracking-wider mb-1">Your Answer</p>
                    <p className="text-[14px] text-on-surface">{a.answer}</p>
                  </div>
                  <div className="bg-surface-container-low rounded-xl border border-outline-variant p-3">
                    <p className="text-[11px] text-on-surface-variant uppercase tracking-wider mb-1">Feedback</p>
                    <p className="text-[14px] text-on-surface">{a.feedback}</p>
                  </div>
                </div>
              ))}
            </div>

            <aside className="space-y-gutter">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm">
                <h3 className="text-headline-md font-headline-md text-primary mb-3">Next Steps</h3>
                <p className="text-[13px] text-on-surface-variant mb-5">Use the summary to target improvements and schedule another mock interview.</p>
                <div className="flex flex-col gap-3">
                  <button onClick={() => router.push('/interview-coach')} className="w-full py-3 rounded-xl border border-outline-variant text-on-surface font-label-sm text-label-sm hover:bg-surface-container-low transition-colors">
                    Start a New Session
                  </button>
                  <button onClick={() => router.push('/dashboard')} className="w-full py-3 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-opacity">
                    Back to Dashboard
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  )

  // ACTIVE INTERVIEW SCREEN
  const progress = questions.length > 0 ? ((idx + 1) / questions.length) * 100 : 0
  const isRecording = phase === 'recording'
  const isSpeaking  = phase === 'speaking' || isPlaying
  const isProcessing = phase === 'processing'
  const isResult    = phase === 'result'
  const statusLabel = isSpeaking
    ? 'Interviewer speaking'
    : isRecording
      ? 'Recording response'
      : isProcessing
        ? 'Evaluating response'
        : isResult
          ? 'Feedback ready'
          : 'Preparing session'
  const statusDotClass = isSpeaking || isResult ? 'bg-primary' : 'bg-secondary'
  const currentQuestion = questions[idx]

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">CareerPath</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Professional Hub</p>
          </div>
        </div>

        <ul className="flex flex-col gap-base flex-1">
          <li>
            <Link className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/dashboard">
              <span className="material-symbols-outlined">dashboard</span>
              <span className="font-label-sm text-label-sm">Dashboard</span>
            </Link>
          </li>
          <li>
            <Link className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200" href="/interview-coach">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
              <span className="font-label-sm text-label-sm">Interview Coach</span>
            </Link>
          </li>
          <li>
            <Link href="/resume-matcher" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">description</span>
              <span className="font-label-sm text-label-sm">Resume Matcher</span>
            </Link>
          </li>
          <li>
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          <li>
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">analytics</span>
              <span className="font-label-sm text-label-sm">Feedback</span>
            </Link>
          </li>
        </ul>

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
            Upgrade to Pro
          </button>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">logout</span>
            Logout
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-error rounded-full border-2 border-surface"></span>
            </button>
            <button className="text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">help</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 lg:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[12px] text-on-surface-variant uppercase tracking-wider">Interview Session</p>
                <h2 className="text-headline-lg font-headline-md text-primary mt-1">{role}</h2>
                <p className="text-[13px] text-on-surface-variant capitalize">{difficulty} level</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px] text-on-surface-variant font-medium">Question {idx + 1} of {questions.length}</span>
                <span className="inline-flex items-center rounded-full border border-outline-variant bg-surface px-3 py-1 text-[12px] text-on-surface-variant">
                  {resumeUsed ? 'Resume aligned' : 'General interview'}
                </span>
              </div>
            </div>
            <div className="mt-4 h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }}></div>
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            <div className="xl:col-span-2 space-y-gutter">
              <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isSpeaking ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-high text-secondary'}`}>
                      <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
                    </div>
                    <div>
                      <h3 className="text-headline-md font-headline-md text-primary">Interviewer</h3>
                      <p className="text-[13px] text-on-surface-variant">Structured IT interview flow</p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-outline-variant bg-surface text-[12px] text-on-surface-variant">
                    <span className={`w-2 h-2 rounded-full ${statusDotClass}`}></span>
                    {statusLabel}
                  </div>
                </div>

                <div>
                  <p className="text-[12px] text-on-surface-variant uppercase tracking-wider mb-2">Question {idx + 1}</p>
                  <p className="text-body-lg text-on-surface leading-relaxed">{currentQuestion?.question || 'Preparing your question...'}</p>
                </div>
              </section>

              <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-headline-md font-headline-md text-primary">Candidate Response</h3>
                  {isRecording && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface px-3 py-1 text-[12px] text-on-surface-variant">
                      <span className="w-2 h-2 rounded-full bg-secondary"></span>
                      Recording
                    </span>
                  )}
                </div>

                <div className="rounded-xl border border-outline-variant bg-surface p-4 min-h-[90px]">
                  <p className="text-[12px] text-on-surface-variant uppercase tracking-wider mb-2">Transcript</p>
                  <p className="text-[14px] text-on-surface leading-relaxed">
                    {isProcessing && transcript === 'Transcribing...'
                      ? (
                        <span className="inline-flex items-center gap-2 text-on-surface-variant">
                          <span className="w-3 h-3 border border-outline-variant border-t-transparent rounded-full animate-spin"></span>
                          Transcribing response...
                        </span>
                      )
                      : transcript || <span className="text-on-surface-variant italic">Start speaking to record your answer.</span>}
                  </p>
                </div>

                {isResult && feedback && (
                  <div className="mt-4 rounded-xl border border-outline-variant bg-surface-container-low p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[12px] text-on-surface-variant uppercase tracking-wider">Interviewer Feedback</p>
                      <span className="text-[14px] font-semibold text-primary">{feedback.score}/10</span>
                    </div>
                    <p className="text-[14px] text-on-surface">{feedback.feedback}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 mt-5">
                  {isRecording && (
                    <button onClick={handleSubmit} className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
                      Submit Answer
                    </button>
                  )}
                  {(isRecording || isSpeaking) && (
                    <button onClick={handleSkip} className="px-5 py-3 rounded-xl border border-outline-variant text-on-surface font-label-sm text-label-sm hover:bg-surface-container-low transition-colors">
                      Skip Question
                    </button>
                  )}
                </div>
              </section>
            </div>

            <aside className="space-y-gutter">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm">
                <h3 className="text-headline-md font-headline-md text-primary mb-3">Live Audio</h3>
                <p className="text-[13px] text-on-surface-variant mb-4">
                  {isRecording ? 'Microphone is live. Speak clearly and at a steady pace.' : 'Microphone will activate during your response.'}
                </p>
                <div className="flex items-end gap-1 h-12">
                  {[...Array(8)].map((_, i) => {
                    const base = 6 + (audioLevel * 18)
                    const height = Math.max(6, base - i * 2)
                    return (
                      <div
                        key={i}
                        className={`w-2 rounded-full ${isRecording ? 'bg-secondary' : 'bg-surface-container-high'}`}
                        style={{ height: `${height}px`, opacity: isRecording ? 0.5 + audioLevel * 0.5 : 0.4 }}
                      />
                    )
                  })}
                </div>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm">
                <h3 className="text-headline-md font-headline-md text-primary mb-3">Interview Tips</h3>
                <div className="space-y-3 text-[13px] text-on-surface-variant">
                  <p>Keep answers between 60 and 90 seconds.</p>
                  <p>Use the STAR method for behavioral questions.</p>
                  <p>Quantify impact with metrics when possible.</p>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  )
}

export default function VoiceSessionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center text-on-surface">
          <div className="w-10 h-10 border-2 border-outline-variant border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
          <p className="text-on-surface-variant text-sm">Loading session...</p>
        </div>
      </div>
    }>
      <VoiceSessionInner />
    </Suspense>
  )
}
