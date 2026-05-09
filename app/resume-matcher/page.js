'use client'

import { useEffect, useState } from 'react'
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

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  if (!isLoaded || !isSignedIn || !user) return null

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

  const matchedSkills = analysisResult?.matched_skills || []
  const missingSkills = analysisResult?.missing_skills || []

  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col lg:flex-row font-body-md">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex flex-col gap-stack-sm mb-stack-md pt-4">
          <h1 className="text-headline-md font-headline-md font-black text-primary px-4">CareerPath</h1>
          <p className="font-label-sm text-label-sm text-secondary px-4">Professional Hub</p>
        </div>

        <div className="flex flex-col gap-stack-xs flex-1">
          <Link className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/dashboard">
            <span className="material-symbols-outlined pb-[2px]">dashboard</span>
            Dashboard
          </Link>
          <Link className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/interview-coach">
            <span className="material-symbols-outlined pb-[2px]">psychology</span>
            Interview Coach
          </Link>
          <Link className="bg-secondary-container text-on-secondary-container font-label-sm text-label-sm rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/resume-matcher">
            <span className="material-symbols-outlined pb-[2px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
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

      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface border-t border-outline-variant shadow-lg px-4 py-3 pb-safe lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined pb-[2px]" style={{ fontVariationSettings: "'FILL' 0" }}>home</span>
          <span className="font-label-sm text-label-sm mt-1">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined pb-[2px]" style={{ fontVariationSettings: "'FILL' 0" }}>record_voice_over</span>
          <span className="font-label-sm text-label-sm mt-1">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined pb-[2px]" style={{ fontVariationSettings: "'FILL' 1" }}>document_scanner</span>
          <span className="font-label-sm text-label-sm mt-1">Scanner</span>
        </Link>
      </nav>

      <main className="flex-1 lg:ml-64 bg-background min-h-screen pb-24 lg:pb-8 relative">
        <div className="hidden lg:flex absolute top-4 right-6 items-center gap-2 z-20">
          <ThemeToggle isInline={true} />
          <div className="ml-2 flex items-center justify-center">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>

        <div className="max-w-container-max mx-auto px-margin pt-margin lg:pt-16">
          {!analysisResult && !isAnalyzing && (
            <div className="flex flex-col gap-stack-lg max-w-4xl mx-auto mt-4">
              <header className="mb-stack-md text-center">
                <div className="w-16 h-16 bg-primary-container text-on-primary-container rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <span className="material-symbols-outlined text-4xl">document_scanner</span>
                </div>
                <h2 className="text-display-xl font-display-xl text-on-surface mb-stack-xs">Resume Matcher</h2>
                <p className="text-body-lg font-body-lg text-secondary">Upload your resume and paste a job description to see how well you match.</p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                <div className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm flex flex-col gap-4">
                  <h3 className="text-headline-md font-headline-md text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined pb-[2px] text-primary">upload_file</span>
                    1. Your Resume
                  </h3>

                  <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl p-8 hover:border-primary hover:bg-surface-container-low transition-colors cursor-pointer min-h-[200px]">
                    <span className="material-symbols-outlined text-4xl text-secondary mb-2">cloud_upload</span>
                    <span className="font-label-sm text-label-sm text-on-surface mb-1">
                      {resumeFile ? resumeFile.name : 'Click to upload or drag and drop'}
                    </span>
                    <span className="text-body-md text-secondary text-sm">PDF up to 10MB</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setResumeFile(e.target.files[0])
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm flex flex-col gap-4">
                  <h3 className="text-headline-md font-headline-md text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined pb-[2px] text-primary">description</span>
                    2. Job Description
                  </h3>

                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the target job description here..."
                    className="flex-1 w-full bg-surface-container border border-outline-variant text-on-surface rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent font-body-md text-body-md resize-none min-h-[200px]"
                  />
                </div>
              </div>

              <div className="flex justify-center mt-4 mb-12">
                <button
                  onClick={handleAnalyze}
                  disabled={!resumeFile || !jobDescription.trim()}
                  className="bg-primary text-on-primary px-8 py-4 rounded-xl font-label-sm text-label-sm text-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
                >
                  <span className="material-symbols-outlined pb-[2px]">psychology</span>
                  Analyze Match
                </button>
              </div>
            </div>
          )}

          {isAnalyzing && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full animate-spin text-primary" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="none" r="45" stroke="var(--color-surface-container-high, #e0e3e5)" strokeWidth="10" />
                  <circle cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeDasharray="283" strokeDashoffset="75" strokeWidth="10" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl animate-pulse pb-[2px]">document_scanner</span>
                </div>
              </div>
              <div>
                <h3 className="text-headline-lg font-headline-lg text-on-surface mb-2">Analyzing Profile</h3>
                <p className="text-body-lg text-secondary">Cross-referencing your experience with the role requirements...</p>
              </div>
            </div>
          )}

          {analysisResult && (
            <div className="fade-in-up">
              <header className="mb-stack-lg">
                <h2 className="text-headline-lg font-headline-lg text-on-surface mb-stack-xs">Match Results</h2>
                <p className="text-body-lg font-body-lg text-secondary">Analysis complete. Review the score and recommendations below.</p>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
                <section className="lg:col-span-2 border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm">
                  <div className="flex flex-col md:flex-row items-center gap-gutter">
                    <div className="relative flex items-center justify-center w-40 h-40">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" fill="none" r="45" stroke="var(--color-surface-container-high, #e0e3e5)" strokeWidth="10" />
                        <circle
                          className="transition-all duration-1000 ease-out"
                          cx="50"
                          cy="50"
                          fill="none"
                          r="45"
                          stroke="var(--color-primary, currentColor)"
                          strokeDasharray="283"
                          strokeDashoffset={Math.max(0, 283 - Math.round((Number(analysisResult.score || 0) / 100) * 283))}
                          strokeWidth="10"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-display-xl font-display-xl text-primary">{Number(analysisResult.score || 0)}%</span>
                        <span className="text-label-sm font-label-sm text-secondary uppercase tracking-wider">Match Score</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-headline-md font-headline-md text-on-surface mb-stack-sm">Summary</h3>
                      <p className="text-body-md font-body-md text-on-surface-variant mb-stack-md">
                        {analysisResult.recommendations || 'Add more role-relevant keywords and measurable impact to improve the match.'}
                      </p>
                      <div className="flex flex-wrap gap-stack-sm">
                        <button
                          onClick={handleReset}
                          className="bg-primary text-on-primary px-6 py-3 rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined pb-[2px]">upload_file</span>
                          New Analysis
                        </button>
                        <button
                          onClick={() => setAnalysisResult(null)}
                          className="border border-outline text-on-surface px-6 py-3 rounded-lg font-label-sm text-label-sm hover:bg-surface-container-low transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined pb-[2px]">edit_document</span>
                          Edit Job Description
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm">
                  <h3 className="text-headline-md font-headline-md text-on-surface mb-stack-md">Skills Breakdown</h3>
                  <div className="space-y-stack-md">
                    <div>
                      <h4 className="text-label-sm font-label-sm text-secondary mb-stack-sm uppercase tracking-wider">Matched</h4>
                      <div className="flex flex-wrap gap-2">
                        {matchedSkills.length === 0 && (
                          <span className="text-body-md text-secondary">No matched skills returned.</span>
                        )}
                        {matchedSkills.map((skill) => (
                          <span key={skill} className="bg-[#e6f4ea] text-[#137333] px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px] pb-[1px]">check_circle</span> {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-label-sm font-label-sm text-secondary mb-stack-sm uppercase tracking-wider">Missing or Weak</h4>
                      <div className="flex flex-wrap gap-2">
                        {missingSkills.length === 0 && (
                          <span className="text-body-md text-secondary">No missing skills returned.</span>
                        )}
                        {missingSkills.map((skill) => (
                          <span key={skill} className="bg-error-container text-on-error-container px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px] pb-[1px]">warning</span> {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
