'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

export default function InterviewCoachPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [targetRole, setTargetRole] = useState('')
  const [targetCompany, setTargetCompany] = useState('')
  const [difficulty, setDifficulty] = useState('junior')
  const [isStarting, setIsStarting] = useState(false)

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  const handleBeginSession = async () => {
    if (!targetRole.trim()) {
      alert('Please enter a Target Role.')
      return
    }

    setIsStarting(true)

    try {
      const response = await fetch('http://127.0.0.1:8000/interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_id: user.id,
          target_role: targetRole,
          target_company: targetCompany,
          difficulty: difficulty
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || `Backend returned ${response.status}`)
      }

      const data = await response.json()

      const params = new URLSearchParams({
        session_id: data.session_id,
        role: targetRole,
        difficulty: difficulty,
        questions: encodeURIComponent(JSON.stringify(data.questions))
      })
      router.push(`/interview-coach/session?${params.toString()}`)
    } catch (error) {
      console.error('Error creating session:', error)
    } finally {
      setIsStarting(false)
    }
  }

  if (!isLoaded || !isSignedIn || !user) return null

  return (
    <div className="bg-background text-on-surface min-h-screen">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex flex-col gap-stack-sm mb-stack-md pt-4">
          <h1 className="text-headline-md font-headline-md font-black text-primary px-4">CareerPath</h1>
          <p className="font-label-sm text-label-sm text-secondary px-4">Professional Hub</p>
        </div>

        <div className="flex flex-col gap-stack-xs flex-1">
          <Link className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/dashboard">
            <span className="material-symbols-outlined">dashboard</span>
            Dashboard
          </Link>
          <Link className="bg-secondary-container text-on-secondary-container font-label-sm text-label-sm rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/interview-coach">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
            Interview Coach
          </Link>
          <Link href="/resume-matcher" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300 text-left w-full">
            <span className="material-symbols-outlined">description</span>
            Resume Matcher
          </Link>
        </div>
      </nav>

      <nav className="lg:hidden sticky top-0 z-50 flex justify-between items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
        <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
        <div className="flex gap-2 items-center">
          <ThemeToggle isInline={true} />
          <div className="ml-1 flex items-center justify-center">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </nav>

      <main className="lg:ml-64 bg-pattern min-h-screen pb-24 lg:pb-8 flex flex-col">
        <header className="bg-surface-container-lowest border-b border-outline-variant pt-16 pb-12 px-margin lg:px-12 relative overflow-hidden">
          <div className="hidden lg:flex absolute top-4 right-6 items-center gap-2 z-20">
            <ThemeToggle isInline={true} />
            <div className="ml-2 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>

          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-secondary-container/30 to-transparent pointer-events-none"></div>
          <div className="max-w-container-max mx-auto relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-primary-container text-on-primary-container rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">psychology</span>
              </div>
              <div>
                <h2 className="text-headline-lg font-headline-lg text-on-surface">AI Interview Coach</h2>
                <p className="text-body-lg font-body-lg text-secondary mt-1 max-w-2xl">
                  Sharpen your responses with real-time, AI-driven feedback tailored to your target role.
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-container-max mx-auto px-margin lg:px-12 py-stack-md grid grid-cols-1 gap-gutter">
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm">
            <div className="flex items-center justify-between mb-6 border-b border-outline-variant pb-4">
              <h3 className="text-headline-md font-headline-md text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">tune</span>
                Setup Your Session
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md mb-8">
              <div>
                <label className="block text-label-sm font-label-sm text-on-surface-variant mb-2">Target Role</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-3 text-secondary">work</span>
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-outline-variant bg-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all font-body-md text-on-surface placeholder:text-outline"
                    placeholder="e.g. Product Manager"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-label-sm font-label-sm text-on-surface-variant mb-2">
                  Target Company <span className="text-outline font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-3 text-secondary">domain</span>
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-outline-variant bg-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all font-body-md text-on-surface placeholder:text-outline"
                    placeholder="e.g. Google, Stripe"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-label-sm font-label-sm text-on-surface-variant mb-4">Select Difficulty</label>
              <div className="grid grid-cols-3 gap-4">
                <label className="cursor-pointer group">
                  <input
                    type="radio"
                    name="difficulty"
                    value="junior"
                    checked={difficulty === 'junior'}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="peer sr-only"
                  />
                  <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                    <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">school</span>
                    <span className="font-label-sm text-label-sm text-on-surface peer-checked:font-bold">Junior</span>
                  </div>
                </label>
                <label className="cursor-pointer group">
                  <input
                    type="radio"
                    name="difficulty"
                    value="mid-level"
                    checked={difficulty === 'mid-level'}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="peer sr-only"
                  />
                  <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                    <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">trending_up</span>
                    <span className="font-label-sm text-label-sm text-on-surface peer-checked:font-bold">Mid-level</span>
                  </div>
                </label>
                <label className="cursor-pointer group">
                  <input
                    type="radio"
                    name="difficulty"
                    value="senior"
                    checked={difficulty === 'senior'}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="peer sr-only"
                  />
                  <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                    <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">emoji_events</span>
                    <span className="font-label-sm text-label-sm text-on-surface peer-checked:font-bold">Senior</span>
                  </div>
                </label>
              </div>
            </div>

            <button
              onClick={handleBeginSession}
              disabled={isStarting}
              className="w-full bg-primary text-on-primary font-headline-md text-headline-md py-4 rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isStarting ? (
                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  Starting...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">play_arrow</span>
                  Begin Session
                </>
              )}
            </button>
          </section>
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary" href="/dashboard">
          <span className="material-symbols-outlined mb-1">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1" href="/interview-coach">
          <span className="material-symbols-outlined mb-1" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary" href="/resume-matcher">
          <span className="material-symbols-outlined mb-1">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </Link>
      </nav>

      <style jsx global>{`
        .bg-pattern {
          background-image: radial-gradient(var(--pattern-color, #e0e3e5) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        [data-theme="dark"] .bg-pattern {
          --pattern-color: #2d3133;
        }
      `}</style>
    </div>
  )
}
