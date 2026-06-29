'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'
import ResumeUpload from '@/components/ResumeUpload'
import ATSScore from '@/components/ATSScore'
import SkillGap from '@/components/SkillGap'

export default function ResumeMatcherPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const apiUrl = '/api/resume/analyze'
  
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [analysisResult, setAnalysisResult] = useState(null)
  
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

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
      formData.append('resume', resumeFile) // Updated to match FastAPI backend 'resume' field

      const response = await fetch(apiUrl, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || `Backend returned ${response.status}`)
      }

      const data = await response.json()
      setAnalysisResult(data) // Using the complete response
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

  // Format AI Feedback into bullet points for display if needed
  const renderAIFeedback = (feedback) => {
    if (!feedback) return null;
    
    // Simple parser for markdown-like feedback
    const processLine = (line, idx) => {
      // Bold text
      let formatted = line.replace(/\*\*(.*?)\*\*/g, '<strong class="text-primary font-bold">$1</strong>');
      
      // Headings
      if (formatted.startsWith('###')) {
        return <h4 key={idx} className="text-title-md font-bold text-primary mt-6 mb-3" dangerouslySetInnerHTML={{ __html: formatted.replace(/###\s*/, '') }} />;
      }
      
      // Bullet points
      if (formatted.trim().startsWith('*') || formatted.trim().startsWith('-')) {
        return (
          <li key={idx} className="mb-2 text-body-md text-on-surface-variant leading-relaxed list-disc ml-6" dangerouslySetInnerHTML={{ __html: formatted.replace(/^[\*\-]\s*/, '') }} />
        );
      }

      // Normal text
      return <p key={idx} className="mb-3 text-body-md text-on-surface-variant leading-relaxed" dangerouslySetInnerHTML={{ __html: formatted }} />;
    };

    const lines = feedback.split('\n').filter(line => line.trim().length > 0 && line.trim() !== '---');

    return (
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3 border-b border-outline-variant/50 pb-4 mb-5">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
             <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
          </div>
          <h3 className="text-title-lg font-headline-md text-primary">AI Suggestions</h3>
        </div>
        <div className="columns-1 md:columns-2 gap-8 prose prose-sm dark:prose-invert max-w-none text-on-surface-variant">
          <ul className="space-y-1 list-none p-0 m-0">
            {lines.map((line, idx) => processLine(line, idx))}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      {/* ===== SIDEBAR (Desktop) ===== */}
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
            <Link href="/activity" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          
        </ul>

        {/* Bottom sidebar actions */}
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

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* Top Bar */}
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

        {/* Main Area */}
        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          
          {/* Header Hero */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 relative overflow-hidden shadow-sm">
            <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-secondary-container/20 to-transparent pointer-events-none"></div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-14 h-14 bg-secondary-container text-on-secondary-container rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>troubleshoot</span>
              </div>
              <div>
                <h2 className="text-display-xl font-display-xl text-primary mb-1">Resume Matcher</h2>
                <p className="text-body-lg text-on-surface-variant max-w-2xl">
                  Upload your resume and paste a job description. We&apos;ll use NLP and AI to score your resume and give you tailored feedback.
                </p>
              </div>
            </div>
          </section>

          {!analysisResult && (
            <ResumeUpload 
              resumeFile={resumeFile}
              setResumeFile={setResumeFile}
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              handleAnalyze={handleAnalyze}
              isAnalyzing={isAnalyzing}
            />
          )}

          {isAnalyzing && (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-6 text-center bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-sm">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full animate-spin text-primary" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="none" r="45" stroke="var(--outline-variant, #e0e3e5)" strokeWidth="8" />
                  <circle cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeDasharray="283" strokeDashoffset="75" strokeWidth="8" strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl animate-pulse">model_training</span>
                </div>
              </div>
              <div>
                <h3 className="text-headline-md font-headline-md text-on-surface mb-2">Analyzing Profile using NLP...</h3>
                <p className="text-body-md text-on-surface-variant">Extracting skills and calculating cosine similarity embeddings...</p>
              </div>
            </div>
          )}

          {analysisResult && (
            <div className="space-y-gutter animate-fade-in-up">
              {/* Top Row: ATS Score + Skill Gap side by side */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter items-start">
                {/* Left: ATS Score */}
                <div className="lg:col-span-1">
                  <ATSScore 
                    score={analysisResult.ats_score} 
                    handleReset={handleReset} 
                  />
                </div>

                {/* Right: Skills Gap */}
                <div className="lg:col-span-2">
                  <SkillGap 
                    matchedSkills={analysisResult.resume_skills || []}
                    missingSkills={analysisResult.missing_skills || []}
                  />
                </div>
              </div>

              {/* Bottom Row: AI Suggestions full width */}
              {renderAIFeedback(analysisResult.ai_feedback)}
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
      </nav>
    </div>
  )
}
