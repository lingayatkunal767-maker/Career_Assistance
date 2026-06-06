import React from 'react';
import { RefreshCw, Target } from 'lucide-react';

export default function ATSScore({ score, handleReset }) {
  const rawScore = Number(score || 0);
  const safeScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
  const numericScore = Math.round(safeScore * 100) / 100;
  
  // Use more vibrant colors based on score
  const getScoreColor = () => {
    if (numericScore >= 80) return 'text-[#4ade80]';
    if (numericScore >= 50) return 'text-[#facc15]';
    return 'text-[#f87171]';
  };

  const getScoreStroke = () => {
    if (numericScore >= 80) return '#4ade80';
    if (numericScore >= 50) return '#facc15';
    return '#f87171';
  };
  
  return (
    <section className="h-full flex flex-col bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-6 shadow-sm relative overflow-hidden group">
      {/* Subtle background glow based on score */}
      <div 
        className={`absolute -top-16 -right-16 w-32 h-32 rounded-full blur-3xl opacity-10 transition-colors duration-1000 ${
          numericScore >= 80 ? 'bg-[#4ade80]' : numericScore >= 50 ? 'bg-[#facc15]' : 'bg-[#f87171]'
        }`} 
      />

      <div className="flex items-center gap-3 border-b border-outline-variant/50 pb-4 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <Target className="text-primary w-5 h-5" />
        </div>
        <h3 className="text-title-lg font-headline-md text-primary">ATS Match</h3>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-6 relative z-10">
        <div className="relative flex items-center justify-center w-40 h-40 group-hover:scale-[1.02] transition-transform duration-500">
          <svg className="w-full h-full transform -rotate-90 drop-shadow-lg" viewBox="0 0 100 100">
            {/* Background Track */}
            <circle cx="50" cy="50" fill="none" r="44" stroke="currentColor" className="text-surface-container-high" strokeWidth="6" />
            
            {/* Progress Track */}
            <circle
              className="transition-all duration-1500 ease-out drop-shadow-[0_0_6px_rgba(currentColor,0.4)]"
              cx="50"
              cy="50"
              fill="none"
              r="44"
              stroke={getScoreStroke()}
              strokeDasharray="276"
              strokeDashoffset={Math.max(0, 276 - Math.round((numericScore / 100) * 276))}
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className={`text-display-sm font-black tracking-tight leading-none ${getScoreColor()}`}>
              {numericScore}<span className="text-title-md text-on-surface-variant font-medium ml-0.5">%</span>
            </span>
          </div>
        </div>
        
        <div className="text-center w-full mx-auto mt-2">
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/30 mb-6 relative overflow-hidden">
             <div className="absolute left-0 top-0 bottom-0 w-1 bg-current opacity-20"></div>
             <p className="text-body-sm text-on-surface-variant leading-relaxed">
               {numericScore >= 80 ? 'Exceptional alignment! Your resume effectively highlights the key requirements.' :
                numericScore >= 50 ? 'Solid foundation. Consider optimizing keywords to improve ATS visibility.' :
                'Low match detected. We strongly recommend tailoring your resume to this specific role.'}
             </p>
          </div>
          
          <button
            onClick={handleReset}
            className="w-full bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary py-3 rounded-xl font-label-md transition-all duration-300 inline-flex items-center justify-center gap-2 border border-outline-variant/50 hover:border-transparent group/btn shadow-sm hover:shadow-md"
          >
            <RefreshCw className="w-4 h-4 group-hover/btn:rotate-180 transition-transform duration-500" />
            Analyze Another Job
          </button>
        </div>
      </div>
    </section>
  );
}
