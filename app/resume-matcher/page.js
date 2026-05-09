'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

export default function ResumeMatcherPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [analysisResult, setAnalysisResult] = useState(null)
  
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

  const handleAnalyze = async () => {
    if (!resumeFile || !jobDescription.trim()) {
      alert('Please upload a resume and provide a job description.')
      return
    }

    setIsAnalyzing(true)

    try {
      const formData = new FormData()
      formData.append('clerk_id', user.id)
      formData.append('job_description', jobDescription)
      formData.append('file', resumeFile)

      const response = await fetch('http://127.0.0.1:8000/resume/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || `Backend returned ${response.status}`)
      }

      const data = await response.json()
      setAnalysisResult(data.analysis || null)
    } catch (error) {
      console.error('Error analyzing resume:', error)
      alert(`Backend Error: ${error.message}\n\nMake sure the backend is running and .env keys are set.`)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleReset = () => {
    setAnalysisResult(null)
    setResumeFile(null)
    setJobDescription('')
  }

  if (!isLoaded || !isSignedIn || !user) return null

  const matchedSkills = analysisResult?.matched_skills || []
  const missingSkills = analysisResult?.missing_skills || []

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
            <Link className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/interview-coach">
              <span className="material-symbols-outlined">psychology</span>
              <span className="font-label-sm text-label-sm">Interview Coach</span>
            </Link>
          </li>
          <li>
            <Link className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200" href="/resume-matcher">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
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
                <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>document_scanner</span>
              </div>
              <div>
                <h2 className="text-display-xl font-display-xl text-primary mb-1">Resume Matcher</h2>
                <p className="text-body-lg text-on-surface-variant max-w-2xl">
                  Upload your resume and paste a job description to see how well you match the role.
                </p>
              </div>
            </div>
          </section>

          {!analysisResult && !isAnalyzing && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
              {/* Resume Upload */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm flex flex-col">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                  <span className="material-symbols-outlined text-primary text-[24px]">upload_file</span>
                  <h3 className="text-headline-md font-headline-md text-primary">1. Your Resume</h3>
                </div>

                <div 
                  className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl p-8 text-center cursor-pointer hover:bg-surface-container-low transition-colors min-h-[250px]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    accept=".pdf" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                  />
                  <span className="material-symbols-outlined text-secondary text-[48px] mb-4">cloud_upload</span>
                  <p className="text-body-md text-on-surface font-medium mb-1">
                    {resumeFile ? resumeFile.name : "Click to upload or drag and drop"}
                  </p>
                  <p className="text-[13px] text-on-surface-variant">PDF up to 10MB</p>
                </div>
              </div>

              {/* Job Description */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm flex flex-col">
                <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                  <span className="material-symbols-outlined text-primary text-[24px]">description</span>
                  <h3 className="text-headline-md font-headline-md text-primary">2. Job Description</h3>
                </div>

                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the target job description here..."
                  className="flex-1 w-full bg-surface border border-outline-variant text-on-surface rounded-xl p-4 focus:ring-2 focus:ring-primary focus:border-primary transition-all text-[15px] resize-none min-h-[250px] placeholder:text-outline"
                />
              </div>

              <div className="md:col-span-2 flex justify-center mt-2">
                <button
                  onClick={handleAnalyze}
                  disabled={!resumeFile || !jobDescription.trim()}
                  className="w-full md:w-auto bg-primary text-on-primary font-headline-md text-[18px] px-12 py-4 rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 shadow-md disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[24px]">analytics</span>
                  Analyze Match
                </button>
              </div>
            </div>
          )}

          {isAnalyzing && (
            <div className="flex flex-col items-center justify-center min-h-[50vh] gap-6 text-center bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-sm">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full animate-spin text-primary" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="none" r="45" stroke="var(--outline-variant, #e0e3e5)" strokeWidth="8" />
                  <circle cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeDasharray="283" strokeDashoffset="75" strokeWidth="8" strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl animate-pulse">document_scanner</span>
                </div>
              </div>
              <div>
                <h3 className="text-headline-md font-headline-md text-on-surface mb-2">Analyzing Profile</h3>
                <p className="text-body-md text-on-surface-variant">Cross-referencing your experience with the role requirements...</p>
              </div>
            </div>
          )}

          {analysisResult && (
            <div className="space-y-gutter animate-fade-in-up">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
                <section className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-sm">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="relative flex items-center justify-center w-40 h-40">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" fill="none" r="45" stroke="var(--outline-variant, #e0e3e5)" strokeWidth="8" />
                        <circle
                          className="transition-all duration-1000 ease-out"
                          cx="50"
                          cy="50"
                          fill="none"
                          r="45"
                          stroke="var(--primary, currentColor)"
                          strokeDasharray="283"
                          strokeDashoffset={Math.max(0, 283 - Math.round((Number(analysisResult.score || 0) / 100) * 283))}
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-[36px] font-bold text-primary">{Number(analysisResult.score || 0)}%</span>
                        <span className="text-[11px] font-medium text-on-surface-variant uppercase tracking-widest mt-1">Match</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-headline-md font-headline-md text-primary mb-3">Summary</h3>
                      <p className="text-body-md text-on-surface-variant mb-6 leading-relaxed">
                        {analysisResult.recommendations || 'Add more role-relevant keywords and measurable impact to improve the match.'}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={handleReset}
                          className="bg-primary text-on-primary px-6 py-3 rounded-xl font-label-sm text-[14px] hover:opacity-90 transition-opacity flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]">refresh</span>
                          New Analysis
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="lg:col-span-1 bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-sm">
                  <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
                    <span className="material-symbols-outlined text-primary text-[24px]">verified</span>
                    <h3 className="text-headline-md font-headline-md text-primary">Skills</h3>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h4 className="text-[12px] font-medium text-on-surface-variant mb-3 uppercase tracking-widest">Matched</h4>
                      <div className="flex flex-wrap gap-2">
                        {matchedSkills.length === 0 && (
                          <span className="text-[14px] text-on-surface-variant">No matched skills returned.</span>
                        )}
                        {matchedSkills.map((skill) => (
                          <span key={skill} className="bg-[#dcfce7] text-[#166534] dark:bg-[rgba(74,222,128,0.15)] dark:text-[#86efac] px-3 py-1.5 rounded-full font-label-sm text-[13px] flex items-center gap-1.5 border border-[#4ade80]/30">
                            <span className="material-symbols-outlined text-[16px]">check_circle</span> {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[12px] font-medium text-on-surface-variant mb-3 uppercase tracking-widest">Missing or Weak</h4>
                      <div className="flex flex-wrap gap-2">
                        {missingSkills.length === 0 && (
                          <span className="text-[14px] text-on-surface-variant">No missing skills returned.</span>
                        )}
                        {missingSkills.map((skill) => (
                          <span key={skill} className="bg-[#fef3c7] text-[#92400e] dark:bg-[rgba(251,191,36,0.15)] dark:text-[#fcd34d] px-3 py-1.5 rounded-full font-label-sm text-[13px] flex items-center gap-1.5 border border-[#fbbf24]/30">
                            <span className="material-symbols-outlined text-[16px]">warning</span> {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ===== BOTTOM NAV (Mobile) ===== */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined">record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>document_scanner</span>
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
