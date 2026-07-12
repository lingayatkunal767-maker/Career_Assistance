'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import AppSidebar from '@/components/AppSidebar'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

export default function InterviewCoachPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  
  const [targetRole, setTargetRole] = useState('')
  const [targetCompany, setTargetCompany] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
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

        response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000'}/interview/start-with-resume`, {
          method: 'POST',
          body: formData,
        })
      } else {
        response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000'}/interview/start`, {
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
    <div className="bg-surface text-on-surface min-h-screen flex">
      {/* ===== SIDEBAR (Desktop) ===== */}
      <AppSidebar />

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col lg:ml-60 min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-50 flex items-center w-full px-6 h-14 bg-surface-container-lowest border-b border-outline-variant">
          <div className="lg:hidden">
            <span className="text-[16px] font-bold text-primary">Career Assistance</span>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
            </div>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 p-6 pb-24 lg:pb-6 overflow-y-auto w-full max-w-5xl mx-auto space-y-5">

          {/* Page Header */}
          <div className="pt-2 pb-1">
            <h1 className="text-[26px] font-bold text-on-surface tracking-tight">Interview Coach</h1>
            <p className="text-[14px] text-on-surface-variant mt-1">
              Sharpen your responses and build confidence with real-time, AI-driven feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left Column: Setup */}
            <div className="lg:col-span-2 flex flex-col gap-5">
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px]">tune</span>
                  <h2 className="text-[15px] font-semibold text-on-surface">Setup Your Session</h2>
                </div>

                {/* Resume Upload */}
                <div className="mb-5">
                  <label className="block text-[12px] font-medium text-on-surface-variant mb-2 uppercase tracking-wider">Upload Resume <span className="normal-case font-normal">(Optional, PDF only)</span></label>
                  <div
                    className="w-full border border-dashed border-outline-variant rounded-xl p-6 text-center cursor-pointer hover:bg-surface-container-low transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />
                    <span className="material-symbols-outlined text-on-surface-variant text-[32px] mb-2">upload_file</span>
                    <p className="text-[14px] font-medium text-on-surface">
                      {resumeFile ? resumeFile.name : "Click to upload your resume"}
                    </p>
                    <p className="text-[12px] text-on-surface-variant mt-1">We&apos;ll tailor the interview based on your skills.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className="block text-[12px] font-medium text-on-surface-variant mb-2 uppercase tracking-wider">Target Role</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-3 text-[18px] text-on-surface-variant">work</span>
                      <input
                        type="text"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-[14px] text-on-surface placeholder:text-on-surface-variant/50"
                        placeholder="e.g. Data Scientist"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-on-surface-variant mb-2 uppercase tracking-wider">Target Company <span className="normal-case font-normal">(Optional)</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-3 text-[18px] text-on-surface-variant">domain</span>
                      <input
                        type="text"
                        value={targetCompany}
                        onChange={(e) => setTargetCompany(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-[14px] text-on-surface placeholder:text-on-surface-variant/50"
                        placeholder="e.g. Google, Stripe"
                      />
                    </div>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-[12px] font-medium text-on-surface-variant mb-3 uppercase tracking-wider">Difficulty</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'beginner', icon: 'child_care', label: 'Beginner' },
                      { value: 'intermediate', icon: 'psychology', label: 'Intermediate' },
                      { value: 'advanced', icon: 'workspace_premium', label: 'Advanced' },
                    ].map(({ value, icon, label }) => (
                      <label key={value} className="cursor-pointer">
                        <input type="radio" name="difficulty" value={value} checked={difficulty === value} onChange={() => setDifficulty(value)} className="peer sr-only" />
                        <div className={`text-center p-3.5 rounded-xl border transition-all ${difficulty === value ? 'border-primary bg-surface-container text-on-surface' : 'border-outline-variant hover:border-outline hover:bg-surface-container-low text-on-surface-variant'}`}>
                          <span className="material-symbols-outlined mb-1.5 block text-[24px]">{icon}</span>
                          <span className="text-[13px] font-medium">{label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleBeginSession}
                  disabled={isStarting}
                  className="w-full bg-primary text-on-primary text-[15px] font-semibold py-3.5 rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isStarting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></div>
                      Starting...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                      Begin Session
                    </>
                  )}
                </button>
              </section>
            </div>

            {/* Right Column: History */}
            <div className="lg:col-span-1">
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm sticky top-20">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-3.5 mb-4">
                  <span className="material-symbols-outlined text-on-surface-variant text-[18px]">history</span>
                  <h3 className="text-[14px] font-semibold text-on-surface">Previous Sessions</h3>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer group">
                    <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant flex-shrink-0">
                      <span className="material-symbols-outlined text-[16px]">groups</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-on-surface truncate">Product Manager</p>
                      <p className="text-[11px] text-on-surface-variant">Mid-level · 2 days ago</p>
                    </div>
                    <span className="text-[12px] font-bold text-on-surface bg-surface-container-high border border-outline-variant px-2 py-0.5 rounded-lg">82%</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer group">
                    <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant flex-shrink-0">
                      <span className="material-symbols-outlined text-[16px]">terminal</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-on-surface truncate">Data Analyst</p>
                      <p className="text-[11px] text-on-surface-variant">Junior · 1 week ago</p>
                    </div>
                    <span className="text-[12px] font-bold text-on-surface-variant bg-surface-container border border-outline-variant px-2 py-0.5 rounded-lg">68%</span>
                  </div>
                </div>

                <Link href="/activity" className="w-full mt-5 py-2.5 flex items-center justify-center gap-1.5 border border-outline-variant text-on-surface-variant rounded-xl text-[13px] font-medium hover:bg-surface-container-low hover:text-on-surface transition-colors">
                  View Full History
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </aside>
            </div>
          </div>
        </main>
      </div>

      {/* ===== BOTTOM NAV (Mobile) ===== */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-container-lowest px-4 py-3 border-t border-outline-variant lg:hidden">
        <Link className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface transition-colors" href="/dashboard">
          <span className="material-symbols-outlined text-[22px]">home</span>
          <span className="text-[10px] font-medium">Home</span>
        </Link>
        <Link className="flex flex-col items-center gap-0.5 text-primary" href="/interview-coach">
          <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
          <span className="text-[10px] font-medium">Coach</span>
        </Link>
        <Link className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface transition-colors" href="/resume-matcher">
          <span className="material-symbols-outlined text-[22px]">description</span>
          <span className="text-[10px] font-medium">Resume</span>
        </Link>
        <Link className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface transition-colors" href="/activity">
          <span className="material-symbols-outlined text-[22px]">history</span>
          <span className="text-[10px] font-medium">Activity</span>
        </Link>
      </nav>
    </div>
  )
}

