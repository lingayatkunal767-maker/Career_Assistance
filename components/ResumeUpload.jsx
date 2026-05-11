import React, { useRef } from 'react';
import { FileUp, CloudUpload, FileText, Activity } from 'lucide-react';

export default function ResumeUpload({ resumeFile, setResumeFile, jobDescription, setJobDescription, handleAnalyze, isAnalyzing }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0]);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
      {/* Resume Upload */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm flex flex-col">
        <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
          <FileUp className="text-primary w-6 h-6" />
          <h3 className="text-headline-md font-headline-md text-primary">1. Your Resume</h3>
        </div>

        <div 
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl p-8 text-center cursor-pointer hover:bg-surface-container-low transition-colors min-h-[250px]"
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            accept=".pdf,.docx" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <CloudUpload className="text-secondary w-12 h-12 mb-4" />
          <p className="text-body-md text-on-surface font-medium mb-1">
            {resumeFile ? resumeFile.name : "Click to upload or drag and drop"}
          </p>
          <p className="text-[13px] text-on-surface-variant">PDF or DOCX up to 10MB</p>
        </div>
      </div>

      {/* Job Description */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-sm flex flex-col">
        <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
          <FileText className="text-primary w-6 h-6" />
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
          disabled={!resumeFile || !jobDescription.trim() || isAnalyzing}
          className="w-full md:w-auto bg-primary text-on-primary font-headline-md text-[18px] px-12 py-4 rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 shadow-md disabled:opacity-70 disabled:cursor-not-allowed"
        >
          <Activity className="w-6 h-6" />
          {isAnalyzing ? 'Analyzing...' : 'Analyze Match'}
        </button>
      </div>
    </div>
  );
}
