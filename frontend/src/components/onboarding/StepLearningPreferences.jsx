import React, { useState } from 'react';
import { LEARNING_HOURS_OPTIONS, LEARNING_FORMATS, INTERNSHIP_TIMELINES } from './onboardingData';

const POPULAR_TARGET_SKILLS = [
  'System Design',
  'Docker & Kubernetes',
  'FastAPI & Microservices',
  'Next.js 14 / Server Actions',
  'Generative AI & LLMs',
  'PyTorch Deep Learning',
  'Redis Caching & Queues',
  'AWS Cloud Architecture',
  'GraphQL APIs',
  'CI/CD Pipelines',
  'WebSockets & Real-Time Sync',
];

const StepLearningPreferences = ({ data = {}, onChange }) => {
  const [customTargetSkill, setCustomTargetSkill] = useState('');
  const targetSkills = data.target_skills || [];
  const selectedHours = data.weekly_hours || '5-10';
  const selectedFormat = data.learning_format || 'project-based';
  const selectedTimeline = data.internship_timeline || 'summer-2026';

  const toggleTargetSkill = (skill) => {
    if (targetSkills.includes(skill)) {
      onChange('target_skills', targetSkills.filter(s => s !== skill));
    } else {
      onChange('target_skills', [...targetSkills, skill]);
    }
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const clean = customTargetSkill.trim();
    if (clean && !targetSkills.includes(clean)) {
      onChange('target_skills', [...targetSkills, clean]);
      setCustomTargetSkill('');
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">Learning Preferences & Availability</h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Customize your career roadmap pace and milestone structure based on your current schedule and learning style.
        </p>
      </div>

      {/* Target Skills to Learn */}
      <div className="flex flex-col gap-2.5">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Skills You Want to Master Next <span className="text-xs text-slate-muted font-normal">(Select up to 5)</span>
        </label>

        <div className="flex flex-wrap gap-2">
          {POPULAR_TARGET_SKILLS.map((sk) => {
            const isSelected = targetSkills.includes(sk);
            return (
              <button
                key={sk}
                type="button"
                onClick={() => toggleTargetSkill(sk)}
                className={`py-1.5 px-3 rounded-full text-xs transition-all border ${
                  isSelected
                    ? 'bg-charcoal text-white border-charcoal font-medium'
                    : 'bg-white text-charcoal border-silver-gray hover:border-slate-muted'
                }`}
              >
                {isSelected ? '✓ ' : '+ '} {sk}
              </button>
            );
          })}
        </div>

        {/* Custom target skill */}
        <form onSubmit={handleAddCustom} className="flex gap-2 mt-1">
          <input
            type="text"
            placeholder="Add specific target skill..."
            value={customTargetSkill}
            onChange={(e) => setCustomTargetSkill(e.target.value)}
            className="w-56 px-3 py-1.5 text-xs bg-silver-light border border-silver-gray rounded-sm text-charcoal placeholder:text-slate-muted focus:outline-none focus:border-charcoal"
          />
          <button
            type="submit"
            disabled={!customTargetSkill.trim()}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-silver-gray hover:bg-silver-light disabled:opacity-40 text-charcoal rounded-sm"
          >
            Add
          </button>
        </form>
      </div>

      {/* Weekly Hours */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Available Learning Commitment
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {LEARNING_HOURS_OPTIONS.map((opt) => {
            const isSelected = selectedHours === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange('weekly_hours', opt.id)}
                className={`p-3 rounded-sm border text-left transition-all ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white shadow-xs'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <div className={`font-semibold text-xs ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                  {opt.label}
                </div>
                <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Format */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Preferred Learning Approach
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {LEARNING_FORMATS.map((fmt) => {
            const isSelected = selectedFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => onChange('learning_format', fmt.id)}
                className={`p-3 rounded-sm border text-left transition-all flex items-start gap-2.5 ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white shadow-xs'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <span className={`material-symbols-outlined text-[20px] ${isSelected ? 'text-signal-red' : 'text-charcoal'}`}>
                  {fmt.icon}
                </span>
                <div>
                  <div className={`font-semibold text-xs ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                    {fmt.label}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>
                    {fmt.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Internship Timeline */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Target Internship Availability
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {INTERNSHIP_TIMELINES.map((tm) => {
            const isSelected = selectedTimeline === tm.id;
            return (
              <button
                key={tm.id}
                type="button"
                onClick={() => onChange('internship_timeline', tm.id)}
                className={`p-3 rounded-sm border text-left transition-all ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white shadow-xs'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <div className={`font-semibold text-xs ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                  {tm.label}
                </div>
                <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>
                  {tm.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StepLearningPreferences;
