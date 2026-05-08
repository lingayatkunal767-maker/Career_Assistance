'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'
import { supabase } from '@/utils/supabase/client'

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
      alert("Please enter a Target Role.")
      return
    }

    setIsStarting(true)
    
    try {
      // Call the Python FastAPI backend instead of direct Supabase insertion
      const response = await fetch('http://localhost:8000/interview/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clerk_id: user.id,
          target_role: targetRole,
          target_company: targetCompany,
          difficulty: difficulty
        }),
      })
      
      if (!response.ok) {
        throw new Error('Failed to start interview via Backend API')
      }
      
      const data = await response.json()

      alert(`Session created successfully! Session ID: ${data.session_id}\nQuestions generated: ${data.questions.length}`)
      
      // Optionally route to a new session page
      // router.push(`/interview-coach/session/${data.session_id}`)
    } catch (error) {
      console.error('Error creating session:', error)
      alert('Failed to connect to backend. Make sure the FastAPI server is running on port 8000!')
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
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300 text-left w-full">
            <span className="material-symbols-outlined">history</span>
            Activity
          </button>
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300 text-left w-full">
            <span className="material-symbols-outlined">analytics</span>
            Feedback
          </button>
        </div>

        <div className="mt-auto flex flex-col gap-stack-xs">
          <button onClick={() => alert('Coming soon')} className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-4 hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
            <span className="material-symbols-outlined">workspace_premium</span>
            Upgrade to Pro
          </button>
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 text-left w-full">
            <span className="material-symbols-outlined">settings</span>
            Settings
          </button>
        </div>
      </nav>

      {/* TopNavBar for Mobile */}
      <nav className="lg:hidden sticky top-0 z-50 flex justify-between items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
        <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
        <div className="flex gap-2 items-center">
          <button className="p-2 text-primary hover:bg-surface-container-highest rounded-full transition-colors relative">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-1 right-2 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <ThemeToggle isInline={true} />
          <div className="ml-1 flex items-center justify-center">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="lg:ml-64 bg-pattern min-h-screen pb-24 lg:pb-8 flex flex-col">
        {/* Header Section */}
        <header className="bg-surface-container-lowest border-b border-outline-variant pt-16 pb-12 px-margin lg:px-12 relative overflow-hidden">
          {/* Top Actions for Desktop */}
          <div className="hidden lg:flex absolute top-4 right-6 items-center gap-2 z-20">
            <button aria-label="Notifications" className="p-2 text-primary hover:bg-surface-container-highest rounded-full transition-colors relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
            </button>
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
                  Sharpen your responses and build confidence with real-time, AI-driven feedback tailored to your target role.
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-container-max mx-auto px-margin lg:px-12 py-stack-md grid grid-cols-1 lg:grid-cols-3 gap-gutter">
          {/* Left Column: Setup & Modes */}
          <div className="lg:col-span-2 flex flex-col gap-stack-lg">
            {/* Setup Session Card */}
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

            {/* Practice Modes */}
            <section>
              <h3 className="text-headline-md font-headline-md text-on-surface mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">category</span>
                Practice Modes
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Mode Card 1 */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 card-hover cursor-pointer relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-tertiary-fixed/20 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                  <div className="w-10 h-10 bg-tertiary-fixed text-on-tertiary-fixed rounded-lg flex items-center justify-center mb-4 relative z-10">
                    <span className="material-symbols-outlined">groups</span>
                  </div>
                  <h4 className="font-headline-md text-[18px] text-on-surface mb-2 relative z-10">Behavioral</h4>
                  <p className="font-body-md text-[14px] text-secondary relative z-10">
                    Master STAR method responses for leadership and conflict scenarios.
                  </p>
                </div>

                {/* Mode Card 2 */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 card-hover cursor-pointer relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-secondary-fixed/30 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                  <div className="w-10 h-10 bg-secondary-fixed text-on-secondary-fixed rounded-lg flex items-center justify-center mb-4 relative z-10">
                    <span className="material-symbols-outlined">terminal</span>
                  </div>
                  <h4 className="font-headline-md text-[18px] text-on-surface mb-2 relative z-10">Technical Drill</h4>
                  <p className="font-body-md text-[14px] text-secondary relative z-10">
                    Role-specific knowledge checks and rapid-fire questions.
                  </p>
                </div>

                {/* Mode Card 3 */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 card-hover cursor-pointer relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                  <div className="w-10 h-10 bg-primary-container text-primary rounded-lg flex items-center justify-center mb-4 relative z-10">
                    <span className="material-symbols-outlined">videocam</span>
                  </div>
                  <h4 className="font-headline-md text-[18px] text-on-surface mb-2 relative z-10">Full Mock</h4>
                  <p className="font-body-md text-[14px] text-secondary relative z-10">
                    A complete 45-minute simulation with detailed post-analysis.
                  </p>
                </div>
              </div>
            </section>

            {/* Featured Banner */}
            <section className="rounded-2xl overflow-hidden relative h-64 border border-outline-variant hidden md:block bg-surface-container-low">
              <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/90 via-surface-container-lowest/50 to-transparent p-8 flex flex-col justify-center">
                <h3 className="text-headline-md font-headline-md text-on-surface mb-2">Unlock Advanced Analytics</h3>
                <p className="text-body-md text-secondary max-w-sm mb-4">
                  Get word-choice analysis, pacing metrics, and eye-contact tracking with Pro.
                </p>
                <button className="bg-surface-variant text-on-surface-variant px-6 py-2 rounded-lg font-label-sm w-max border border-outline-variant hover:bg-surface-container-high transition-colors">
                  Explore Pro
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Recent Performance */}
          <div className="lg:col-span-1">
            <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
              <h3 className="text-headline-md font-[18px] text-on-surface mb-6 flex items-center gap-2 border-b border-outline-variant pb-4">
                <span className="material-symbols-outlined text-secondary">monitoring</span>
                Recent Performance
              </h3>

              {/* Overall Score */}
              <div className="flex items-center justify-center mb-8">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path className="text-surface-variant" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                    <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="78, 100" strokeWidth="3"></path>
                  </svg>
                  <div className="absolute text-center">
                    <span className="block text-headline-lg font-headline-lg text-primary">78%</span>
                    <span className="block text-[10px] text-secondary uppercase tracking-wider">Avg Score</span>
                  </div>
                </div>
              </div>

              {/* Metrics */}
              <div className="space-y-4 mb-8">
                <div>
                  <div className="flex justify-between text-label-sm font-label-sm mb-1">
                    <span className="text-secondary">Clarity</span>
                    <span className="text-on-surface font-bold">85%</span>
                  </div>
                  <div className="w-full bg-surface-variant rounded-full h-1.5">
                    <div className="bg-primary h-1.5 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-label-sm font-label-sm mb-1">
                    <span className="text-secondary">Relevance</span>
                    <span className="text-on-surface font-bold">72%</span>
                  </div>
                  <div className="w-full bg-surface-variant rounded-full h-1.5">
                    <div className="bg-primary h-1.5 rounded-full" style={{ width: '72%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-label-sm font-label-sm mb-1">
                    <span className="text-secondary">Pacing</span>
                    <span className="text-on-surface font-bold">90%</span>
                  </div>
                  <div className="w-full bg-surface-variant rounded-full h-1.5">
                    <div className="bg-primary h-1.5 rounded-full" style={{ width: '90%' }}></div>
                  </div>
                </div>
              </div>

              {/* History List */}
              <h4 className="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider mb-4">Previous Sessions</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer">
                  <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined text-sm">groups</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-on-surface truncate">Product Manager</p>
                    <p className="text-[12px] text-secondary">Behavioral • 2 days ago</p>
                  </div>
                  <span className="text-label-sm font-label-sm text-primary">82%</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer">
                  <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined text-sm">terminal</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-on-surface truncate">Data Analyst</p>
                    <p className="text-[12px] text-secondary">Technical • 1 week ago</p>
                  </div>
                  <span className="text-label-sm font-label-sm text-on-surface">68%</span>
                </div>
              </div>
              <button className="w-full mt-6 py-2 border border-outline-variant text-secondary rounded-lg font-label-sm text-label-sm hover:bg-surface-container-high transition-colors">
                View Full History
              </button>
            </aside>
          </div>
        </div>
      </main>

      {/* BottomNavBar for Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary" href="/dashboard">
          <span className="material-symbols-outlined mb-1">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1" href="/interview-coach">
          <span className="material-symbols-outlined mb-1" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <button onClick={() => alert('Coming soon')} className="flex flex-col items-center justify-center text-secondary">
          <span className="material-symbols-outlined mb-1">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </button>
        <Link className="flex flex-col items-center justify-center text-secondary" href="/dashboard">
          <span className="material-symbols-outlined mb-1">person</span>
          <span className="font-label-sm text-[10px]">Profile</span>
        </Link>
      </nav>

      <style jsx global>{`
        .bg-pattern {
          background-image: radial-gradient(var(--pattern-color, #e0e3e5) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        .card-hover:hover {
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.04), 0 4px 6px -4px rgba(0, 0, 0, 0.04);
          transform: translateY(-2px);
          transition: all 300ms ease;
        }
        [data-theme="dark"] .bg-pattern {
          --pattern-color: #2d3133;
        }
      `}</style>
    </div>
  )
}
