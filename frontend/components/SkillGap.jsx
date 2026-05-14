import React from 'react';
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';

export default function SkillGap({ matchedSkills = [], missingSkills = [] }) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-sm">
      <div className="flex items-center gap-2 border-b border-outline-variant pb-4 mb-6">
        <ShieldCheck className="text-primary w-6 h-6" />
        <h3 className="text-headline-md font-headline-md text-primary">Skill Analysis</h3>
      </div>

      <div className="space-y-6">
        <div>
          <h4 className="text-[12px] font-medium text-on-surface-variant mb-3 uppercase tracking-widest">Matching Skills</h4>
          <div className="flex flex-wrap gap-2">
            {matchedSkills.length === 0 && (
              <span className="text-[14px] text-on-surface-variant italic">No matching skills found.</span>
            )}
            {matchedSkills.map((skill) => (
              <span key={skill} className="bg-[#dcfce7] text-[#166534] dark:bg-[rgba(74,222,128,0.15)] dark:text-[#86efac] px-3 py-1.5 rounded-full font-label-sm text-[13px] flex items-center gap-1.5 border border-[#4ade80]/30 shadow-sm transition-transform hover:scale-105">
                <CheckCircle2 className="w-4 h-4" /> {skill}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[12px] font-medium text-on-surface-variant mb-3 uppercase tracking-widest">Missing Skills</h4>
          <div className="flex flex-wrap gap-2">
            {missingSkills.length === 0 && (
              <span className="text-[14px] text-on-surface-variant italic">Great! You have all the required skills.</span>
            )}
            {missingSkills.map((skill) => (
              <span key={skill} className="bg-[#fee2e2] text-[#991b1b] dark:bg-[rgba(248,113,113,0.15)] dark:text-[#fca5a5] px-3 py-1.5 rounded-full font-label-sm text-[13px] flex items-center gap-1.5 border border-[#f87171]/30 shadow-sm transition-transform hover:scale-105">
                <XCircle className="w-4 h-4" /> {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
