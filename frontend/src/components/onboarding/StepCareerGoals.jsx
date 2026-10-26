import React, { useState, useEffect } from 'react';
import TextInput from '../forms/TextInput';
import { CAREER_ROLES, WORK_MODES, INDUSTRIES } from './onboardingData';

const StepCareerGoals = ({ data, onChange, errors = {} }) => {
  const [customRoleActive, setCustomRoleActive] = useState(
    Boolean(data.career_goal && !CAREER_ROLES.some(r => r.title.toLowerCase() === (data.career_goal || '').toLowerCase()))
  );

  useEffect(() => {
    if (data.career_goal) {
      const isPredefined = CAREER_ROLES.some(r => r.title.toLowerCase() === data.career_goal.toLowerCase());
      setCustomRoleActive(!isPredefined);
    }
  }, [data.career_goal]);

  const selectedRole = data.career_goal || '';
  const selectedWorkMode = data.work_mode || 'flexible';
  const selectedIndustries = data.industries || [];

  const handleRoleSelect = (roleTitle) => {
    setCustomRoleActive(false);
    onChange('career_goal', roleTitle);
  };

  const toggleIndustry = (industry) => {
    if (selectedIndustries.includes(industry)) {
      onChange('industries', selectedIndustries.filter(i => i !== industry));
    } else {
      onChange('industries', [...selectedIndustries, industry]);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">Career Goals & Direction</h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Select your target role and work preferences. This directly benchmarks your skill radar, recommendation matching, and career roadmap milestones.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Primary Target Role <span className="text-signal-red">*</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CAREER_ROLES.map((role) => {
            const isSelected = !customRoleActive && selectedRole.toLowerCase() === role.title.toLowerCase();
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => handleRoleSelect(role.title)}
                className={`p-4 rounded-sm border text-left transition-all flex items-start gap-3.5 ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white shadow-xs'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <div className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-white/10 text-signal-red' : 'bg-silver-light text-charcoal'
                }`}>
                  <span className="material-symbols-outlined text-[20px]">{role.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-semibold text-sm leading-snug ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                    {role.title}
                  </div>
                  <div className={`text-[12px] mt-0.5 leading-tight line-clamp-2 ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>
                    {role.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom role trigger */}
        <div className="mt-2">
          {!customRoleActive ? (
            <button
              type="button"
              onClick={() => {
                setCustomRoleActive(true);
                onChange('career_goal', '');
              }}
              className="text-xs font-semibold text-charcoal hover:text-signal-red flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              Targeting another role? Specify a custom role
            </button>
          ) : (
            <div className="flex flex-col gap-1.5 p-3.5 bg-silver-light border border-silver-gray rounded-sm">
              <TextInput
                id="custom-role"
                label="Custom Target Role"
                placeholder="e.g. Embedded Systems Engineer, Blockchain Architect"
                value={selectedRole}
                onChange={(e) => onChange('career_goal', e.target.value)}
                error={errors.career_goal}
                required
              />
              <button
                type="button"
                onClick={() => {
                  setCustomRoleActive(false);
                  onChange('career_goal', CAREER_ROLES[0].title);
                }}
                className="text-xs text-slate-muted hover:text-charcoal text-left mt-1 underline"
              >
                Choose from preset roles instead
              </button>
            </div>
          )}
        </div>
        {errors.career_goal && <span className="font-body-sm text-[12px] text-signal-red">{errors.career_goal}</span>}
      </div>

      {/* Work Mode */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Preferred Work Mode
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {WORK_MODES.map((mode) => {
            const isSelected = selectedWorkMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChange('work_mode', mode.id)}
                className={`py-2.5 px-3 rounded-sm border text-center transition-all flex items-center justify-center gap-2 ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{mode.icon}</span>
                <span className="text-xs font-semibold">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Industries */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Preferred Industries & Sectors <span className="text-xs text-slate-muted font-normal">(Optional, select all that apply)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {INDUSTRIES.map((ind) => {
            const isSelected = selectedIndustries.includes(ind);
            return (
              <button
                key={ind}
                type="button"
                onClick={() => toggleIndustry(ind)}
                className={`py-1.5 px-3 rounded-full text-xs transition-all border ${
                  isSelected
                    ? 'bg-charcoal text-white border-charcoal font-medium'
                    : 'bg-white text-charcoal border-silver-gray hover:border-slate-muted'
                }`}
              >
                {isSelected ? '✓ ' : '+ '} {ind}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StepCareerGoals;
