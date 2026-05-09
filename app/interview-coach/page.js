'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

export default function InterviewCoachPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  
  const [targetRole, setTargetRole] = useState('')
  const [targetCompany, setTargetCompany] = useState('')
  const [difficulty, setDifficulty] = useState('mid-level')
  const [isStarting, setIsStarting] = useState(false)
  const [resumeFile, setResumeFile] = useState(null)
  
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0])
    }
  }

  const handleBeginSession = async () => {
    if (!targetRole.trim()) {
      alert('Please enter a Target Role.')
      return
    }

    setIsStarting(true)

    try {
      let response

      if (resumeFile) {
        const formData = new FormData()
        formData.append('clerk_id', user.id)
        formData.append('target_role', targetRole)
        formData.append('target_company', targetCompany)
        formData.append('difficulty', difficulty)
        formData.append('resume', resumeFile)

        response = await fetch('http://127.0.0.1:8000/interview/start-with-resume', {
          method: 'POST',
          body: formData,
        })
      } else {
        response = await fetch('http://127.0.0.1:8000/interview/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clerk_id: user.id,
            target_role: targetRole,
            target_company: targetCompany,
            difficulty: difficulty
          }),
        })
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || `Backend returned ${response.status}`)
      }

      const data = await response.json()

      const params = new URLSearchParams({
        session_id: data.session_id,
        role: targetRole,
        difficulty: difficulty,
        questions: encodeURIComponent(JSON.stringify(data.questions)),
        resume: resumeFile ? '1' : '0'
      })
      router.push(`/interview-coach/session?${params.toString()}`)
    } catch (error) {
      console.error('Error creating session:', error)
      alert('Error creating session. Make sure backend is running.')
    } finally {
      setIsStarting(false)
    }
  }

  if (!isLoaded || !isSignedIn || !user) return null

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      {/* ===== SIDEBAR (Desktop) ===== */}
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

        {/* Bottom sidebar actions */}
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

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* Top Bar */}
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

        {/* Main Area */}
        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          
          {/* Header Hero */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 relative overflow-hidden shadow-sm">
            <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-secondary-container/20 to-transparent pointer-events-none"></div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 bg-secondary-container text-on-secondary-container rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
              </div>
              <div>
                <h2 className="text-display-xl font-display-xl text-primary mb-1">AI Interview Coach</h2>
                <p className="text-body-lg text-on-surface-variant max-w-2xl">
                  Sharpen your responses and build confidence with real-time, AI-driven feedback tailored to your target role.
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
            {/* Left Column: Setup */}
            <div className="lg:col-span-2 flex flex-col gap-gutter">
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                  <span className="material-symbols-outlined text-primary text-[24px]">tune</span>
                  <h3 className="text-headline-md font-headline-md text-primary">Setup Your Session</h3>
                </div>

                {/* Resume Upload */}
                <div className="mb-6">
                  <label className="block text-label-sm font-label-sm text-on-surface-variant mb-2">Upload Resume (Optional, PDF only)</label>
                  <div 
                    className="w-full border-2 border-dashed border-outline-variant rounded-xl p-6 text-center cursor-pointer hover:bg-surface-container-low transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      accept=".pdf" 
                      className="hidden" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />
                    <span className="material-symbols-outlined text-secondary text-4xl mb-2">upload_file</span>
                    <p className="text-body-md text-on-surface font-medium">
                      {resumeFile ? resumeFile.name : "Click to upload your resume"}
                    </p>
                    <p className="text-[13px] text-on-surface-variant mt-1">We'll tailor the interview based on your skills.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md mb-6">
                  <div>
                    <label className="block text-label-sm font-label-sm text-on-surface-variant mb-2">Target Role</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-3 text-secondary">work</span>
                      <input 
                        type="text" 
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-outline-variant bg-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all text-[15px] text-on-surface placeholder:text-outline" 
                        placeholder="e.g. Data Scientist" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-label-sm font-label-sm text-on-surface-variant mb-2">Target Company <span className="font-normal opacity-70">(Optional)</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-3 text-secondary">domain</span>
                      <input 
                        type="text" 
                        value={targetCompany}
                        onChange={(e) => setTargetCompany(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-outline-variant bg-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all text-[15px] text-on-surface placeholder:text-outline" 
                        placeholder="e.g. Google, Stripe" 
                      />
                    </div>
                  </div>
                </div>

                <div className="mb-8">
                  <label className="block text-label-sm font-label-sm text-on-surface-variant mb-3">Select Difficulty</label>
                  <div className="grid grid-cols-3 gap-4">
                    <label className="cursor-pointer group">
                      <input type="radio" name="difficulty" value="junior" checked={difficulty === 'junior'} onChange={() => setDifficulty('junior')} className="peer sr-only" />
                      <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                        <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">school</span>
                        <span className="font-label-sm text-[14px] text-on-surface peer-checked:font-bold">Junior</span>
                      </div>
                    </label>
                    <label className="cursor-pointer group">
                      <input type="radio" name="difficulty" value="mid-level" checked={difficulty === 'mid-level'} onChange={() => setDifficulty('mid-level')} className="peer sr-only" />
                      <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                        <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">trending_up</span>
                        <span className="font-label-sm text-[14px] text-on-surface peer-checked:font-bold">Mid-level</span>
                      </div>
                    </label>
                    <label className="cursor-pointer group">
                      <input type="radio" name="difficulty" value="senior" checked={difficulty === 'senior'} onChange={() => setDifficulty('senior')} className="peer sr-only" />
                      <div className="text-center p-4 rounded-xl border-2 border-outline-variant peer-checked:border-primary peer-checked:bg-primary-fixed/20 transition-all">
                        <span className="material-symbols-outlined text-secondary peer-checked:text-primary mb-2 block text-3xl">emoji_events</span>
                        <span className="font-label-sm text-[14px] text-on-surface peer-checked:font-bold">Senior</span>
                      </div>
                    </label>
                  </div>
                </div>

                <button 
                  onClick={handleBeginSession}
                  disabled={isStarting}
                  className="w-full bg-primary text-on-primary font-headline-md text-[18px] py-4 rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 shadow-md disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isStarting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></div>
                      Starting...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[24px]">play_arrow</span>
                      Begin Session
                    </>
                  )}
                </button>
              </section>
            </div>

            {/* Right Column: History */}
            <div className="lg:col-span-1">
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm sticky top-24">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                  <span className="material-symbols-outlined text-secondary text-[20px]">history</span>
                  <h3 className="text-headline-md font-headline-md text-primary text-[18px]">Previous Sessions</h3>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-sm">groups</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium text-on-surface truncate">Product Manager</p>
                      <p className="text-[12px] text-on-surface-variant">Mid-level • 2 days ago</p>
                    </div>
                    <span className="text-[14px] font-bold text-[#166534] bg-[#dcfce7] px-2 py-0.5 rounded-full dark:bg-[rgba(74,222,128,0.15)] dark:text-[#86efac]">82%</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-sm">terminal</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium text-on-surface truncate">Data Analyst</p>
                      <p className="text-[12px] text-on-surface-variant">Junior • 1 week ago</p>
                    </div>
                    <span className="text-[14px] font-bold text-[#92400e] bg-[#fef3c7] px-2 py-0.5 rounded-full dark:bg-[rgba(251,191,36,0.15)] dark:text-[#fcd34d]">68%</span>
                  </div>
                </div>

                <button className="w-full mt-6 py-2 border border-outline-variant text-secondary rounded-lg font-label-sm text-[13px] hover:bg-surface-container-high hover:text-primary transition-colors">
                  View Full History
                </button>
              </aside>
            </div>
          </div>
        </main>
      </div>

      {/* ===== BOTTOM NAV (Mobile) ===== */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="#">
          <span className="material-symbols-outlined">person</span>
          <span className="font-label-sm text-[10px]">Profile</span>
        </Link>
      </nav>
    </div>
  )
}
