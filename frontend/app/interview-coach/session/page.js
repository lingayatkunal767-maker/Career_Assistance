'use client'

import { useEffect, useState, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000'

// TTS: fetch raw WAV from backend (/tts/stream), play it
const _ttsBlobCache = new Map()
const _ttsBlobCacheOrder = []
const _MAX_TTS_CACHE = 12

function _ttsKey({ text, speaker, pace, language_code }) {
  return `${language_code}::${speaker}::${pace}::${text}`
}

async function _fetchTtsBlob({ text, speaker = 'simran', pace = 1.0, language_code = 'en-IN', signal }) {
  const key = _ttsKey({ text, speaker, pace, language_code })
  const hit = _ttsBlobCache.get(key)
  if (hit) return hit

  // 10-second timeout prevents the interview from hanging if TTS is slow
  const localCtrl = new AbortController()
  const timeout = setTimeout(() => localCtrl.abort(), 10000)
  const mergedSignal = signal || localCtrl.signal

  try {
    const res = await fetch(`${BACKEND}/sarvam/tts/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, speaker, pace, language_code }),
      signal: mergedSignal,
    })
    clearTimeout(timeout)
    if (!res.ok) throw new Error('TTS failed')
    const blob = await res.blob()

    _ttsBlobCache.set(key, blob)
    _ttsBlobCacheOrder.push(key)
    if (_ttsBlobCacheOrder.length > _MAX_TTS_CACHE) {
      const oldest = _ttsBlobCacheOrder.shift()
      if (oldest) _ttsBlobCache.delete(oldest)
    }

    return blob
  } catch (e) {
    clearTimeout(timeout)
    throw e
  }
}

// Browser SpeechSynthesis fallback — used when Sarvam TTS fails or times out
function _speakBrowser(text, onEnd) {
  if (typeof window === 'undefined' || !window.speechSynthesis) { onEnd?.(); return null }
  window.speechSynthesis.cancel()
  const utt = new SpeechSynthesisUtterance(text)
  utt.rate = 1.0
  utt.pitch = 1.0
  utt.onend = () => onEnd?.()
  utt.onerror = () => onEnd?.()
  window.speechSynthesis.speak(utt)
  return utt
}

async function speakWithVoice(text, onEnd, options = {}) {
  try {
    const blob = await _fetchTtsBlob({ text, signal: options.signal })
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.preload = 'auto'
    audio.onended = () => { URL.revokeObjectURL(url); onEnd?.() }
    audio.onerror = () => { URL.revokeObjectURL(url); onEnd?.() }
    await audio.play()
    return audio
  } catch (e) {
    if (e?.name === 'AbortError') { onEnd?.(); return null }
    console.warn('Sarvam TTS unavailable, using browser speech synthesis:', e.message)
    // Fallback: use browser built-in speech so session never gets stuck
    _speakBrowser(text, onEnd)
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
  const [timeLeft, setTimeLeft] = useState(120)

  const mediaRecRef  = useRef(null)
  const chunksRef    = useRef([])
  const audioRef     = useRef(null)
  const animRef      = useRef(null)
  const analyserRef  = useRef(null)
  const micStreamRef = useRef(null)
  const audioCtxRef  = useRef(null)
  const startedRef   = useRef(false)
  const phaseRef     = useRef('loading')
  const endedRef     = useRef(false)
  const ttsAbortRef  = useRef(null)
  const submitLockRef = useRef(false)
  const submittedKeysRef = useRef(new Set())

  useEffect(() => {
    phaseRef.current = phase
    if (phase !== 'recording') setAudioLevel(0)
  }, [phase])

  // Cleanup microphone + audio context on unmount
  useEffect(() => {
    return () => {
      try {
        const rec = mediaRecRef.current
        if (rec && rec.state !== 'inactive') rec.stop()
      } catch {}

      if (animRef.current) cancelAnimationFrame(animRef.current)
      animRef.current = null

      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop())
        micStreamRef.current = null
      }

      const ctx = audioCtxRef.current
      if (ctx && ctx.state !== 'closed') {
        try { ctx.close() } catch {}
      }
      audioCtxRef.current = null
      analyserRef.current = null
    }
  }, [])

  // parse questions
  useEffect(() => {
    if (!rawQ) { setError('No questions. Go back and start a new session.'); return }
    try {
      const parsed = JSON.parse(decodeURIComponent(rawQ));
      const intro = {
        question: "Please introduce yourself and walk me through your background.",
        expected_answer: "Candidate introduces themselves.",
        topic: "Introduction"
      };
      setQuestions([intro, ...parsed.map(q => typeof q === 'string' ? { question: q } : q)]);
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
    if (endedRef.current) return

    setTranscript('')
    setFeedback(null)
    const q = questions[idx]
    const text = idx === 0
      ? `Hello, thanks for joining today. We will start with introductions. ${q.question}`
      : `Next question. ${q.question}`

    setIsPlaying(true)

    // cancel any in-flight TTS before starting a new one
    try { ttsAbortRef.current?.abort() } catch {}
    const ctrl = new AbortController()
    ttsAbortRef.current = ctrl

    speakWithVoice(
      text,
      () => {
        if (endedRef.current) return
        setIsPlaying(false)
        { setPhase('recording'); setTimeLeft(120); }
      },
      { signal: ctrl.signal }
    ).then(a => {
      if (endedRef.current) {
        try {
          if (a?.src?.startsWith('blob:')) URL.revokeObjectURL(a.src)
          a?.pause?.()
        } catch {}
        return
      }
      audioRef.current = a
    })
  }, [phase, idx, questions])

  
  // Timer effect
  useEffect(() => {
    let timer = null
    if (phase === 'recording' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(t => t - 1)
      }, 1000)
    } else if (phase === 'recording' && timeLeft === 0) {
      handleSubmit() // Auto-submit when time is up
    }
    return () => clearInterval(timer)
  }, [phase, timeLeft])

  // Final feedback phase
  useEffect(() => {
    if (phase !== 'final_feedback') return;
    
    let isCancelled = false;
    const ctrl = new AbortController();
    ttsAbortRef.current = ctrl;

    async function fetchAndSpeakFeedback() {
      try {
        setTranscript('Generating final feedback...');
        setIsPlaying(true);
        const res = await fetch(`${BACKEND}/interview/session/${sessionId}/feedback`);
        if (!res.ok) throw new Error('Failed to get feedback');
        const data = await res.json();
        if (isCancelled) return;
        
        setTranscript(data.feedback);
        
        const a = await speakWithVoice(
          data.feedback,
          () => {
            if (isCancelled) return;
            setIsPlaying(false);
            setPhase('done');
            router.push(`/dashboard/result?session_id=${sessionId}`);
          },
          { signal: ctrl.signal }
        );
        if (a) audioRef.current = a;
      } catch (err) {
        if (isCancelled) return;
        console.error(err);
        setPhase('done');
        router.push(`/dashboard/result?session_id=${sessionId}`);
      }
    }
    fetchAndSpeakFeedback();
    
    return () => {
      isCancelled = true;
      try { ctrl.abort(); } catch {}
    }
  }, [phase, sessionId, router]);

  // recording phase: start mic + timer + visualizer
  useEffect(() => {
    if (phase === 'recording') { startRecording() }
  }, [phase])

  async function ensureMicStream() {
    const existing = micStreamRef.current
    if (existing && existing.active) return existing
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    micStreamRef.current = stream

    // Start audio meter once per session
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      const ctx = new Ctx()
      audioCtxRef.current = ctx

      const analyser = ctx.createAnalyser()
      analyser.fftSize = 128
      analyserRef.current = analyser

      const source = ctx.createMediaStreamSource(stream)
      source.connect(analyser)

      const data = new Uint8Array(analyser.frequencyBinCount)
      const tick = () => {
        const a = analyserRef.current
        if (!a) return
        if (phaseRef.current === 'recording') {
          a.getByteFrequencyData(data)
          const avg = data.reduce((x, y) => x + y, 0) / data.length
          setAudioLevel(Math.min(avg / 70, 1))
        }
        animRef.current = requestAnimationFrame(tick)
      }
      tick()
    }

    return stream
  }

  async function startRecording() {
    try {
      const stream = await ensureMicStream()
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
        resolve(blob)
      }
      rec.stop()
    })
  }

  const handleSubmit = useCallback(async () => {
    const currentQ = questions[idx]
    const submitKey = `${idx}::${currentQ?.question_id || currentQ?.question_bank_id || currentQ?.question || ''}`
    if (submitLockRef.current) return
    if (submittedKeysRef.current.has(submitKey)) return
    submitLockRef.current = true

    try {
      setPhase('processing')
      audioRef.current?.pause()

      const blob = await stopRecording()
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

      // Evaluate answer via backend (no fake fallback scores)
      let evalResult = null
      let evalError = ''
      try {
        const res = await fetch(`${BACKEND}/interview/submit-answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId || null,
            clerk_id: user?.id || null,
            resume_used: !!resumeUsed,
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
        if (!res.ok) {
          const detail = await res.text().catch(() => '')
          throw new Error(detail || `Backend returned ${res.status}`)
        }
        const d = await res.json().catch(() => null)
        if (d && (d.score !== undefined || d.overall_score !== undefined)) evalResult = d
        else throw new Error('Invalid evaluation response')
      } catch (e) {
        console.warn('Evaluation failed:', e)
        evalError = 'Evaluation unavailable (backend error).'
      }

      const entry = {
          question: currentQ.question,
          answer: userAnswer,
          technical_accuracy: evalResult?.technical_accuracy ?? 0,
          communication: evalResult?.communication ?? 0,
          confidence: evalResult?.confidence ?? 0,
          problem_solving: evalResult?.problem_solving ?? 0,
          completeness: evalResult?.completeness ?? 0,
          overall_score: evalResult?.score ?? evalResult?.overall_score ?? 0,
          feedback: evalResult?.feedback ?? evalError,
          ideal_answer: evalResult?.correct_answer ?? evalResult?.ideal_answer ?? null,
          strengths: evalResult?.resume_keyword_hits ?? [],
          weaknesses: [],
          evaluated: !!evalResult,
        }
        setAnswers(prev => [...prev, entry])
        submittedKeysRef.current.add(submitKey)
        
        const isLast = idx >= questions.length - 1
        if (isLast) {
          setPhase('final_feedback')
        } else {
          setIdx(i => i + 1)
          setPhase('speaking')
        }
      } finally {
      submitLockRef.current = false
    }
  }, [idx, questions, sessionId, user?.id, resumeUsed])

  const handleSkip = useCallback(async () => {
    audioRef.current?.pause()
    await stopRecording()
    const isLast = idx >= questions.length - 1
    setAnswers(prev => [...prev, {
      question: questions[idx]?.question || '',
      answer: '(Skipped)',
      score: 0,
      feedback: 'Skipped.',
      is_correct: false,
      match_score: 0,
      resume_match_score: null,
      evaluated: false,
    }])
    if (isLast) { setPhase('final_feedback') }
    else { setIdx(i => i + 1); setPhase('speaking') }
  }, [idx, questions])

  const endInterview = useCallback(async () => {
    endedRef.current = true
    setIsPlaying(false)

    try { ttsAbortRef.current?.abort() } catch {}
    ttsAbortRef.current = null

    try {
      const a = audioRef.current
      if (a) {
        a.pause()
        if (a.src?.startsWith('blob:')) URL.revokeObjectURL(a.src)
        a.src = ''
      }
    } catch {}
    audioRef.current = null

    try { await stopRecording() } catch {}

    if (animRef.current) cancelAnimationFrame(animRef.current)
    animRef.current = null

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(t => t.stop())
      micStreamRef.current = null
    }

    const ctx = audioCtxRef.current
    if (ctx && ctx.state !== 'closed') {
      try { await ctx.close() } catch {}
    }
    audioCtxRef.current = null
    analyserRef.current = null
    setAudioLevel(0)

    // End the session immediately (shows summary with collected answers)
    setPhase('done')
  }, [])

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

  const totalScore = answers.reduce((s, a) => s + (a.score || a.overall_score || 0), 0)
  const maxScore = answers.length * 50
  const avgScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0
  const correctCount = answers.filter(a => a.is_correct).length
  const wrongCount = answers.length - correctCount
  const scoreColor = avgScore >= 70 ? '#4ade80' : avgScore >= 40 ? '#facc15' : '#f87171'

  // DONE SCREEN
  if (phase === 'done') return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">Career Assistance</h1>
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
            <Link href="/activity" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          
        </ul>

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
              Upgrade to Pro
            </div>
            <span className="text-[10px] bg-on-primary/20 px-2 py-0.5 rounded-full font-medium tracking-wider uppercase">Coming Soon</span>
          </button>
          <Link href="/settings" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors hover:text-on-surface">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">Career Assistance</h1>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1" aria-label="Notifications">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[10px] leading-4 text-on-primary text-center border-2 border-surface">3</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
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
                      <span className={`text-[12px] px-2 py-1 rounded-full border ${a.evaluated ? (a.is_correct ? 'text-primary border-primary/30' : 'text-on-surface-variant border-outline-variant') : 'text-on-surface-variant border-outline-variant'}`}>
                        {a.evaluated ? (a.is_correct ? 'Strong' : 'Needs work') : 'Not scored'}
                      </span>
                      <span className="text-[14px] font-semibold text-primary">{a.evaluated ? `${a.overall_score || a.score}/50` : '--/50'}</span>
                    </div>
                  </div>
                  <div className="bg-surface rounded-xl border border-outline-variant p-3 mb-3">
                    <p className="text-[11px] text-on-surface-variant uppercase tracking-wider mb-1">Your Answer</p>
                    <p className="text-[14px] text-on-surface">{a.answer}</p>
                  </div>
                  <div className="bg-surface-container-low rounded-xl border border-outline-variant p-3">
                    <p className="text-[11px] text-on-surface-variant uppercase tracking-wider mb-1">Feedback</p>
                    <p className="text-[14px] text-on-surface">{a.feedback}</p>
                    {a.correct_answer && (
                      <div className="mt-3 pt-3 border-t border-outline-variant">
                        <p className="text-[11px] text-primary uppercase tracking-wider mb-1">Ideal Answer Example</p>
                        <p className="text-[14px] text-on-surface">{a.correct_answer}</p>
                      </div>
                    )}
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
  const isSpeaking  = phase === 'speaking' || phase === 'final_feedback' || isPlaying
  const isProcessing = phase === 'processing'
  const isResult    = phase === 'result'
  const statusLabel = isSpeaking
    ? (phase === 'final_feedback' ? 'Giving feedback' : 'Interviewer speaking')
    : isRecording
      ? 'Recording response'
      : isProcessing
        ? 'Analyzing response...'
        : isResult
          ? 'Feedback ready'
          : 'Preparing session'
  const statusDotClass = isSpeaking || isResult ? 'bg-primary' : 'bg-secondary'
  const currentQuestion = questions[idx]

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">Career Assistance</h1>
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
            <Link href="/activity" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          
        </ul>

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
              Upgrade to Pro
            </div>
            <span className="text-[10px] bg-on-primary/20 px-2 py-0.5 rounded-full font-medium tracking-wider uppercase">Coming Soon</span>
          </button>
          <Link href="/settings" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors hover:text-on-surface">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">Career Assistance</h1>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1" aria-label="Notifications">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[10px] leading-4 text-on-primary text-center border-2 border-surface">3</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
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

                  {(isRecording || isSpeaking || isProcessing || isResult) && (
                    <button
                      onClick={endInterview}
                      className="px-5 py-3 rounded-xl border border-outline-variant text-on-surface font-label-sm text-label-sm hover:bg-surface-container-low transition-colors flex items-center gap-2"
                      aria-label="End interview"
                    >
                      <span className="material-symbols-outlined text-[18px]">stop_circle</span>
                      End Interview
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






