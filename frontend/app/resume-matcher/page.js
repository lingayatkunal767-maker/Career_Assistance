'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import AppSidebar from '@/components/AppSidebar'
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
            <h1 className="text-[26px] font-bold text-on-surface tracking-tight">Resume Matcher</h1>
            <p className="text-[14px] text-on-surface-variant mt-1">
              Upload your resume and paste a job description. We&apos;ll use NLP and AI to score and give tailored feedback.
            </p>
          </div>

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
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-container-lowest px-4 py-3 border-t border-outline-variant lg:hidden">
        <Link className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface transition-colors" href="/dashboard">
          <span className="material-symbols-outlined text-[22px]">home</span>
          <span className="text-[10px] font-medium">Home</span>
        </Link>
        <Link className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface transition-colors" href="/interview-coach">
          <span className="material-symbols-outlined text-[22px]">psychology</span>
          <span className="text-[10px] font-medium">Coach</span>
        </Link>
        <Link className="flex flex-col items-center gap-0.5 text-primary" href="/resume-matcher">
          <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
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
