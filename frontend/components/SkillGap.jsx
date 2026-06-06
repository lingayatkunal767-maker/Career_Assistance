import React from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export default function SkillGap({ matchedSkills = [], missingSkills = [] }) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-8 shadow-sm">
      <div className="flex items-center gap-3 border-b border-outline-variant/50 pb-4 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <ShieldCheck className="text-primary w-5 h-5" />
        </div>
        <h3 className="text-title-lg font-headline-md text-primary">Skill Analysis</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Matching Skills Column */}
        <div className="bg-surface-container-low/50 rounded-xl p-5 border border-outline-variant/30">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 rounded-full bg-[#4ade80]"></div>
            <h4 className="text-label-md font-bold text-on-surface uppercase tracking-wider">Matching Skills</h4>
            <span className="ml-auto text-label-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-md">
              {matchedSkills.length}
            </span>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {matchedSkills.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant italic w-full text-center py-4 opacity-70">
                No matching skills identified.
              </p>
            ) : (
              matchedSkills.map((skill) => (
                <span 
                  key={skill} 
                  className="bg-surface border border-outline-variant/60 text-primary px-3 py-1.5 rounded-lg font-label-md text-[13px] flex items-center gap-2 shadow-sm transition-all hover:border-[#4ade80]/50 hover:bg-[#4ade80]/5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80]" /> 
                  {skill}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Missing Skills Column */}
        <div className="bg-surface-container-low/50 rounded-xl p-5 border border-outline-variant/30">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 rounded-full bg-[#f87171]"></div>
            <h4 className="text-label-md font-bold text-on-surface uppercase tracking-wider">Missing Skills</h4>
            <span className="ml-auto text-label-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-md">
              {missingSkills.length}
            </span>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {missingSkills.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant italic w-full text-center py-4 opacity-70">
                Excellent! You cover all key skills.
              </p>
            ) : (
              missingSkills.map((skill) => (
                <span 
                  key={skill} 
                  className="bg-surface border border-outline-variant/60 text-on-surface-variant px-3 py-1.5 rounded-lg font-label-md text-[13px] flex items-center gap-2 shadow-sm transition-all hover:border-[#f87171]/50 hover:bg-[#f87171]/5 hover:text-primary"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-[#f87171]" /> 
                  {skill}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
