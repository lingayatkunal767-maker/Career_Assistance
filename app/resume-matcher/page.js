'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'

export default function ResumeMatcherPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  
  // Feature states
  const [showResults, setShowResults] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState(null)

  useEffect(() => {
    const session = localStorage.getItem('ca-session')
    if (!session) {
      router.push('/signin')
      return
    }
    setUser(JSON.parse(session))
  }, [router])

  const handleSignOut = () => {
    localStorage.removeItem('ca-session')
    router.push('/')
  }

  const handleAnalyze = () => {
    if (!resumeFile || !jobDescription.trim()) {
      alert("Please upload a resume and provide a job description.")
      return
    }
    
    setIsAnalyzing(true)
    
    // Simulate AI extraction and analysis process
    setTimeout(() => {
      setIsAnalyzing(false)
      setShowResults(true)
    }, 2500)
  }

  const handleReset = () => {
    setShowResults(false)
    setResumeFile(null)
    setJobDescription('')
  }

  if (!user) return null

  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col lg:flex-row font-body-md">
      
      {/* SideNavBar */}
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
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300 text-left w-full">
            <span className="material-symbols-outlined pb-[2px]">history</span>
            Activity
          </button>
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300 text-left w-full">
            <span className="material-symbols-outlined pb-[2px]">analytics</span>
            Feedback
          </button>
        </div>

        <div className="mt-auto flex flex-col gap-stack-xs">
          <button onClick={() => alert('Coming soon')} className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-4 hover:opacity-90 transition-opacity w-full text-center">
            Upgrade to Pro
          </button>
          <button onClick={() => alert('Coming soon')} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 text-left w-full">
            <span className="material-symbols-outlined pb-[2px]">settings</span>
            Settings
          </button>
          <button onClick={handleSignOut} className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 text-left w-full">
            <span className="material-symbols-outlined pb-[2px]">logout</span>
            Logout
          </button>
        </div>
      </nav>

      {/* TopNavBar for Mobile */}
      <nav className="lg:hidden sticky top-0 z-50 flex justify-between items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
        <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
        <div className="flex gap-2 items-center">
          <button onClick={() => alert('Coming soon')} className="p-2 text-primary hover:bg-surface-container-highest rounded-full transition-colors relative">
            <span className="material-symbols-outlined pb-[2px]">notifications</span>
            <span className="absolute top-1 right-2 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <ThemeToggle isInline={true} />
          <button className="ml-1 focus:outline-none">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-outline-variant bg-primary text-on-primary text-xs font-bold">
              {user?.name ? user.name[0].toUpperCase() : '?'}
            </span>
          </button>
        </div>
      </nav>

      {/* BottomNavBar (Mobile) */}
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
        <button onClick={() => alert('Coming soon')} className="flex flex-col items-center justify-center text-secondary active:scale-90 transition-transform duration-150">
          <span className="material-symbols-outlined pb-[2px]" style={{ fontVariationSettings: "'FILL' 0" }}>person</span>
          <span className="font-label-sm text-label-sm mt-1">Profile</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 lg:ml-64 bg-background min-h-screen pb-24 lg:pb-8 relative">
        <div className="hidden lg:flex absolute top-4 right-6 items-center gap-2 z-20">
          <button aria-label="Notifications" onClick={() => alert('Coming soon')} className="p-2 text-primary hover:bg-surface-container-highest rounded-full transition-colors relative">
            <span className="material-symbols-outlined pb-[2px]">notifications</span>
            <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <ThemeToggle isInline={true} />
          <button className="focus:outline-none ml-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-outline-variant bg-primary text-on-primary text-xs font-bold">
              {user?.name ? user.name[0].toUpperCase() : '?'}
            </span>
          </button>
        </div>

        <div className="max-w-container-max mx-auto px-margin pt-margin lg:pt-16">
          {!showResults && !isAnalyzing && (
            <div className="flex flex-col gap-stack-lg max-w-4xl mx-auto mt-4">
              <header className="mb-stack-md text-center">
                <div className="w-16 h-16 bg-primary-container text-on-primary-container rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <span className="material-symbols-outlined text-4xl">document_scanner</span>
                </div>
                <h2 className="text-display-xl font-display-xl text-on-surface mb-stack-xs">Resume Matcher</h2>
                <p className="text-body-lg font-body-lg text-secondary">Upload your resume and paste a job description to see how well you match.</p>
              </header>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                 {/* Resume Upload Box */}
                 <div className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm flex flex-col gap-4">
                   <h3 className="text-headline-md font-headline-md text-on-surface flex items-center gap-2">
                     <span className="material-symbols-outlined pb-[2px] text-primary">upload_file</span>
                     1. Your Resume
                   </h3>
                   
                   <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl p-8 hover:border-primary hover:bg-surface-container-low transition-colors cursor-pointer min-h-[200px]">
                     <span className="material-symbols-outlined text-4xl text-secondary mb-2">cloud_upload</span>
                     <span className="font-label-sm text-label-sm text-on-surface mb-1">
                       {resumeFile ? resumeFile.name : "Click to upload or drag and drop"}
                     </span>
                     <span className="text-body-md text-secondary text-sm">PDF, DOCX up to 10MB</span>
                     <input 
                       type="file" 
                       className="hidden" 
                       accept=".pdf,.doc,.docx"
                       onChange={(e) => {
                         if (e.target.files && e.target.files[0]) {
                           setResumeFile(e.target.files[0])
                         }
                       }}
                     />
                   </label>
                 </div>
                 
                 {/* Job Desc Box */}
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

          {showResults && (
            <div className="fade-in-up">
              <header className="mb-stack-lg">
                <h2 className="text-headline-lg font-headline-lg text-on-surface mb-stack-xs">Match Results</h2>
                <p className="text-body-lg font-body-lg text-secondary">Analysis complete for Senior Product Manager role at TechCorp.</p>
              </header>
              
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
                {/* Center/Main Canvas (Takes up 2 columns on XL) */}
                <div className="xl:col-span-2 flex flex-col gap-stack-lg">
                  
                  {/* Hero Score Section */}
                  <section className="border border-outline-variant rounded-xl p-margin flex flex-col md:flex-row items-center gap-gutter bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow duration-200">
                    <div className="relative flex items-center justify-center w-48 h-48">
                      {/* Circular Gauge */}
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" fill="none" r="45" stroke="var(--color-surface-container-high, #e0e3e5)" strokeWidth="10" />
                        <circle className="transition-all duration-1000 ease-out" cx="50" cy="50" fill="none" r="45" stroke="var(--color-primary, currentColor)" strokeDasharray="283" strokeDashoffset="45" strokeWidth="10" />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-display-xl font-display-xl text-primary">84%</span>
                        <span className="text-label-sm font-label-sm text-secondary uppercase tracking-wider">Strong Match</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-headline-md font-headline-md text-on-surface mb-stack-sm">Highly Compatible</h3>
                      <p className="text-body-md font-body-md text-on-surface-variant mb-stack-md">Your profile aligns exceptionally well with the core requirements of this role. You possess the necessary product strategy experience, though some technical specifics could be highlighted further.</p>
                      <div className="flex flex-wrap gap-stack-sm">
                        <button 
                          onClick={() => { setResumeFile(null); setShowResults(false); }}
                          className="bg-primary text-on-primary px-6 py-3 rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined pb-[2px]">upload_file</span>
                          Upload New Resume
                        </button>
                        <button 
                          onClick={() => setShowResults(false)}
                          className="border border-outline text-on-surface px-6 py-3 rounded-lg font-label-sm text-label-sm hover:bg-surface-container-low transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined pb-[2px]">edit_document</span>
                          Edit Job Description
                        </button>
                      </div>
                    </div>
                  </section>

              {/* Keyword Analysis */}
              <section className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm">
                <div className="flex items-center gap-2 mb-stack-md">
                  <span className="material-symbols-outlined text-primary pb-[2px]">key</span>
                  <h3 className="text-headline-md font-headline-md text-on-surface">Keyword Analysis</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                  {/* Matched */}
                  <div>
                    <h4 className="text-label-sm font-label-sm text-secondary mb-stack-sm uppercase tracking-wider">Found in Resume</h4>
                    <div className="flex flex-wrap gap-2">
                      <span className="bg-[#e6f4ea] text-[#137333] px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">check_circle</span> Product Strategy
                      </span>
                      <span className="bg-[#e6f4ea] text-[#137333] px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">check_circle</span> Agile
                      </span>
                      <span className="bg-[#e6f4ea] text-[#137333] px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">check_circle</span> Go-to-Market
                      </span>
                      <span className="bg-[#e6f4ea] text-[#137333] px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">check_circle</span> User Research
                      </span>
                    </div>
                  </div>
                  {/* Missing */}
                  <div>
                    <h4 className="text-label-sm font-label-sm text-secondary mb-stack-sm uppercase tracking-wider">Missing or Weak</h4>
                    <div className="flex flex-wrap gap-2">
                      <span className="bg-error-container text-on-error-container px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">warning</span> B2B SaaS
                      </span>
                      <span className="bg-error-container text-on-error-container px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">warning</span> SQL
                      </span>
                      <span className="bg-error-container text-on-error-container px-3 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] pb-[1px]">warning</span> API Integrations
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Experience Alignment & Recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                <section className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm">
                  <h3 className="text-headline-md font-headline-md text-on-surface mb-stack-md">Experience Alignment</h3>
                  <div className="space-y-stack-md">
                    <div>
                      <div className="flex justify-between mb-stack-xs">
                        <span className="font-label-sm text-label-sm text-on-surface">Years of Experience</span>
                        <span className="font-label-sm text-label-sm text-secondary">6 / 5+ Req</span>
                      </div>
                      <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-primary w-full"></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-stack-xs">
                        <span className="font-label-sm text-label-sm text-on-surface">Leadership Level</span>
                        <span className="font-label-sm text-label-sm text-secondary">Strong Match</span>
                      </div>
                      <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-primary w-[90%]"></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-stack-xs">
                        <span className="font-label-sm text-label-sm text-on-surface">Industry Overlap</span>
                        <span className="font-label-sm text-label-sm text-secondary">Partial</span>
                      </div>
                      <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-secondary w-[60%]"></div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="bg-secondary-container/30 border border-secondary-container rounded-xl p-margin">
                  <div className="flex items-center gap-2 mb-stack-md">
                    <span className="material-symbols-outlined text-primary pb-[2px]">psychology</span>
                    <h3 className="text-headline-md font-headline-md text-on-surface">AI Recommendations</h3>
                  </div>
                  <ul className="space-y-stack-sm">
                    <li className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-secondary mt-0.5 pb-[2px]">tips_and_updates</span>
                      <p className="font-body-md text-body-md text-on-surface-variant">Add more <strong>metrics-driven achievements</strong> in your most recent role to emphasize impact.</p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-secondary mt-0.5 pb-[2px]">tips_and_updates</span>
                      <p className="font-body-md text-body-md text-on-surface-variant">Highlight any experience with <strong>B2B SaaS products</strong>, even if brief.</p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-secondary mt-0.5 pb-[2px]">tips_and_updates</span>
                      <p className="font-body-md text-body-md text-on-surface-variant">Rephrase "managed dev team" to "led cross-functional agile development".</p>
                    </li>
                  </ul>
                </section>
              </div>
            </div>

            {/* Right Sidebar (Takes up 1 column on XL) */}
            <aside className="flex flex-col gap-stack-lg">
              
              {/* Job Details Card */}
              <div className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center gap-4 mb-stack-md">
                  <div className="w-16 h-16 rounded-lg bg-surface-container-highest flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-3xl text-secondary pb-[2px]">domain</span>
                  </div>
                  <div>
                    <h3 className="text-body-lg font-body-lg font-semibold text-on-surface">Senior Product Manager</h3>
                    <p className="text-body-md font-body-md text-secondary">TechCorp Inc.</p>
                  </div>
                </div>
                <div className="space-y-stack-sm mb-stack-md">
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <span className="material-symbols-outlined text-secondary pb-[2px]">location_on</span>
                    <span className="font-body-md text-body-md">San Francisco, CA (Hybrid)</span>
                  </div>
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <span className="material-symbols-outlined text-secondary pb-[2px]">work</span>
                    <span className="font-body-md text-body-md">Full-time • Mid-Senior Level</span>
                  </div>
                </div>
                <a className="text-primary font-label-sm text-label-sm flex items-center gap-1 hover:underline" href="#">
                  View Original Posting <span className="material-symbols-outlined text-[16px] pb-[1px]">open_in_new</span>
                </a>
              </div>

              {/* Quick Stats */}
              <div className="border border-outline-variant rounded-xl p-margin bg-surface-container-lowest shadow-sm">
                <h3 className="text-headline-md font-headline-md text-on-surface mb-stack-md">Quick Stats</h3>
                <div className="space-y-stack-md">
                  <div className="flex justify-between items-center pb-stack-sm border-b border-outline-variant">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary pb-[2px]">payments</span>
                      <span className="font-body-md text-body-md text-on-surface-variant">Salary Match</span>
                    </div>
                    <span className="font-label-sm text-label-sm text-on-surface bg-surface-container px-2 py-1 rounded">Expected: $140k-$160k</span>
                  </div>
                  <div className="flex justify-between items-center pb-stack-sm border-b border-outline-variant">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary pb-[2px]">trophy</span>
                      <span className="font-body-md text-body-md text-on-surface-variant">Competitiveness</span>
                    </div>
                    <span className="font-label-sm text-label-sm text-primary">Top 15%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary pb-[2px]">spellcheck</span>
                      <span className="font-body-md text-body-md text-on-surface-variant">Readability Score</span>
                    </div>
                    <span className="font-label-sm text-label-sm text-on-surface">Excellent (A)</span>
                  </div>
                </div>
              </div>

              {/* Decorative Context Image */}
              <div className="rounded-xl overflow-hidden shadow-sm h-48 relative border border-outline-variant">
                <img 
                  alt="Decorative office image" 
                  className="w-full h-full object-cover" 
                  src="https://lh3.googleusercontent.com/aida/ADBb0uhJLB3T4LZXTJDuJXlRdU_bsfI_DTfFdwVCiNVC-ZfJNq1NUxRKSe6xWb6_CaOrvoWhnERm9kpcQo5RdpIULKoLt3r5X7-3VDu9iIZchiGKfv2d_UgTPDNCLeo9YgUtOLSCcbOyr1vZiMq3FSd1Vs8CD0-6yDNn_JCYHKD4VZ7U9x_wyVDzdvP_grw4vH7M5U9XpNKRPA-SZWas7ls_0EJBto0ADeskHkogQ-XqINor2m8Det7ES5J3JiM" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                  <p className="text-white font-label-sm text-label-sm">Visualize your next step.</p>
                </div>
              </div>
              
            </aside>
          </div>
          </div>
          )}
        </div>
      </main>
    </div>
  )
}