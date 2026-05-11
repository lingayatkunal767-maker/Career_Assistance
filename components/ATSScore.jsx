import React from 'react';
import { RefreshCw } from 'lucide-react';

export default function ATSScore({ score, handleReset }) {
  const rawScore = Number(score || 0);
  const safeScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
  const numericScore = Math.round(safeScore * 100) / 100;
  
  return (
    <section className="lg:col-span-1 bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-sm h-full flex flex-col justify-center">
      <div className="flex flex-col items-center gap-6">
        <h3 className="text-headline-md font-headline-md text-primary w-full text-center mb-2">ATS Match</h3>
        <div className="relative flex items-center justify-center w-48 h-48">
          <svg className="w-full h-full transform -rotate-90 drop-shadow-md" viewBox="0 0 100 100">
            <circle cx="50" cy="50" fill="none" r="42" stroke="var(--outline-variant, #e0e3e5)" strokeWidth="10" />
            <circle
              className="transition-all duration-1000 ease-out"
              cx="50"
              cy="50"
              fill="none"
              r="42"
              stroke={numericScore >= 80 ? '#4ade80' : numericScore >= 50 ? '#facc15' : '#f87171'}
              strokeDasharray="264"
              strokeDashoffset={Math.max(0, 264 - Math.round((numericScore / 100) * 264))}
              strokeWidth="10"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-[42px] font-black text-primary">{numericScore}%</span>
            <span className="text-[12px] font-medium text-on-surface-variant uppercase tracking-widest mt-1">Match</span>
          </div>
        </div>
        <div className="mt-4 text-center">
          <p className="text-body-md text-on-surface-variant mb-4">
            {numericScore >= 80 ? 'Excellent match! You are highly aligned with the job description.' :
             numericScore >= 50 ? 'Good match, but adding missing skills could improve your chances.' :
             'Low match. Consider heavily tailoring your resume for this role.'}
          </p>
          <button
            onClick={handleReset}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-xl font-label-sm text-[14px] hover:opacity-90 transition-opacity inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            New Analysis
          </button>
        </div>
      </div>
    </section>
  );
}
