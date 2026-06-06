import React, { useRef } from 'react';
import { FileUp, CloudUpload, FileText, Activity, CheckCircle2 } from 'lucide-react';

export default function ResumeUpload({ resumeFile, setResumeFile, jobDescription, setJobDescription, handleAnalyze, isAnalyzing }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
      {/* Resume Upload */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:border-outline">
        <div className="flex items-center gap-3 border-b border-outline-variant/50 pb-4 mb-5">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <FileUp className="text-primary w-5 h-5" />
          </div>
          <h3 className="text-title-lg font-headline-md text-primary">1. Your Resume</h3>
        </div>

        <div 
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 min-h-[260px] relative overflow-hidden group-hover:bg-surface-container-low"
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            accept=".pdf,.docx" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          {resumeFile ? (
            <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
              <div className="w-16 h-16 bg-[#dcfce7] text-[#166534] dark:bg-[rgba(74,222,128,0.15)] dark:text-[#86efac] rounded-full flex items-center justify-center mb-4 shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-title-md text-primary font-medium mb-1 max-w-[200px] truncate">
                {resumeFile.name}
              </p>
              <p className="text-label-md text-primary/60">Click to change file</p>
            </div>
          ) : (
            <div className="flex flex-col items-center opacity-80 group-hover:opacity-100 transition-opacity">
              <div className="w-16 h-16 bg-surface-container-high text-secondary rounded-full flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform duration-300">
                <CloudUpload className="w-8 h-8" />
              </div>
              <p className="text-title-md text-primary font-medium mb-1">
                Upload your resume
              </p>
              <p className="text-body-sm text-on-surface-variant max-w-[200px]">
                Drag and drop or click to browse (PDF, DOCX)
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Job Description */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:border-outline">
        <div className="flex items-center gap-3 border-b border-outline-variant/50 pb-4 mb-5">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <FileText className="text-primary w-5 h-5" />
          </div>
          <h3 className="text-title-lg font-headline-md text-primary">2. Job Description</h3>
        </div>

        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the target job description here..."
          className="flex-1 w-full bg-surface-container-low border border-outline-variant/60 text-on-surface rounded-xl p-5 focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-body-md resize-none min-h-[260px] placeholder:text-on-surface-variant/50 custom-scrollbar"
        />
      </div>

      {/* Action Area */}
      <div className="lg:col-span-2 flex justify-center mt-6">
        <button
          onClick={handleAnalyze}
          disabled={!resumeFile || !jobDescription.trim() || isAnalyzing}
          className="relative overflow-hidden w-full md:w-auto bg-primary text-on-primary font-label-lg px-12 py-4 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex justify-center items-center gap-3 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group/btn"
        >
          <span className="absolute inset-0 bg-white/20 w-0 group-hover/btn:w-full transition-all duration-300 ease-out z-0"></span>
          <Activity className={`w-5 h-5 relative z-10 ${isAnalyzing ? 'animate-pulse' : ''}`} />
          <span className="relative z-10">{isAnalyzing ? 'Analyzing Match...' : 'Analyze Match'}</span>
        </button>
      </div>
    </div>
  );
}
