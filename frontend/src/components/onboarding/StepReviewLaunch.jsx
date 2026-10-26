import React from 'react';

const StepReviewLaunch = ({ formData, onGoToStep, onSubmit, isSubmitting, submitError, isEditMode = false }) => {
  const academic = formData.academic || {};
  const goals = formData.goals || {};
  const skills = formData.skills || [];
  const projects = formData.projects || [];
  const experience = formData.experience || [];
  const resume = formData.resume || {};
  const coding = formData.coding || {};
  const learning = formData.learning || {};

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">
          {isEditMode ? 'Review & Save Profile Changes' : 'Review & Career Assessment Summary'}
        </h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          {isEditMode
            ? 'Verify your updated details before saving. All updates will immediately synchronize with your skill radar, roadmap, and live internship matches.'
            : 'Verify your profile details before launching your dashboard. You can return and edit any section at any time.'}
        </p>
      </div>

      {submitError && (
        <div className="p-4 bg-red-subtle border border-red-muted-border rounded-sm text-xs text-signal-red font-medium flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Section 1: Academic Profile */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">school</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                1. Personal & Academic Profile
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div><strong className="text-slate-muted font-normal">Name:</strong> <span className="font-medium text-charcoal">{academic.name || '—'}</span></div>
              <div><strong className="text-slate-muted font-normal">Year:</strong> <span className="font-medium text-charcoal">{academic.year ? `Year ${academic.year}` : '—'}</span></div>
              <div><strong className="text-slate-muted font-normal">College:</strong> <span className="font-medium text-charcoal">{academic.college || '—'}</span></div>
              <div><strong className="text-slate-muted font-normal">Degree:</strong> <span className="font-medium text-charcoal">{academic.degree || '—'}</span></div>
              <div className="sm:col-span-2"><strong className="text-slate-muted font-normal">Location:</strong> <span className="font-medium text-charcoal">{academic.location || 'Flexible / Remote'}</span></div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(0)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 2: Career Goals */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">target</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                2. Career Goals & Target Role
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div><strong className="text-slate-muted font-normal">Target Role:</strong> <span className="font-medium text-charcoal">{goals.career_goal || '—'}</span></div>
              <div><strong className="text-slate-muted font-normal">Work Mode:</strong> <span className="font-medium text-charcoal uppercase">{goals.work_mode || 'Flexible'}</span></div>
              {goals.industries?.length > 0 && (
                <div className="sm:col-span-2">
                  <strong className="text-slate-muted font-normal">Industries:</strong>{' '}
                  <span className="font-medium text-charcoal">{goals.industries.join(', ')}</span>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(1)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 3: Technical Skills */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">construction</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                3. Technical Skills ({skills.length})
              </span>
            </div>
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {skills.map((s, idx) => (
                  <span key={idx} className="text-[11px] bg-silver-light border border-silver-gray px-2 py-0.5 rounded text-charcoal font-medium">
                    {typeof s === 'string' ? s : s.name}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-muted italic">No skills selected</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(2)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 4: Projects */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">rocket_launch</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                4. Projects ({projects.length})
              </span>
            </div>
            {projects.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {projects.map((p, idx) => (
                  <div key={idx} className="text-xs text-charcoal flex items-center gap-2">
                    <span className="font-semibold">• {p.title}</span>
                    <span className="text-[10px] text-slate-muted bg-silver-light px-1.5 py-0.2 rounded border border-silver-gray">{p.project_type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-muted italic">No projects added yet (Optional)</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(3)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 5: Experience & Achievements */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">military_tech</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                5. Experience & Achievements ({experience.length})
              </span>
            </div>
            {experience.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {experience.map((e, idx) => (
                  <div key={idx} className="text-xs text-charcoal flex items-center gap-2">
                    <span className="font-semibold">• {e.title}</span>
                    <span className="text-[10px] text-slate-muted bg-silver-light px-1.5 py-0.2 rounded border border-silver-gray">{e.type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-muted italic">None recorded (Optional)</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(4)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 6: Resume & Links */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">description</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                6. Resume & Professional Presence
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <strong className="text-slate-muted font-normal">Resume:</strong>{' '}
                <span className="font-medium text-charcoal">
                  {resume.filename ? `✓ Uploaded (${resume.filename})` : 'Not uploaded (Optional)'}
                </span>
              </div>
              <div>
                <strong className="text-slate-muted font-normal">LinkedIn:</strong>{' '}
                <span className="font-medium text-charcoal">{resume.linkedin_url || '—'}</span>
              </div>
              <div className="sm:col-span-2">
                <strong className="text-slate-muted font-normal">Portfolio:</strong>{' '}
                <span className="font-medium text-charcoal">{resume.portfolio_url || '—'}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(5)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 7: Coding & Technical Practice */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">terminal</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                7. Developer Profiles & DSA
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <strong className="text-slate-muted font-normal">GitHub:</strong>{' '}
                <span className="font-medium text-charcoal">{coding.github_username ? `@${coding.github_username}` : 'Not connected'}</span>
              </div>
              <div>
                <strong className="text-slate-muted font-normal">Codeforces:</strong>{' '}
                <span className="font-medium text-charcoal">{coding.codeforces_handle ? `@${coding.codeforces_handle}` : 'Not connected'}</span>
              </div>
              <div className="sm:col-span-2">
                <strong className="text-slate-muted font-normal">Practice Rhythm:</strong>{' '}
                <span className="font-medium text-charcoal capitalize">{coding.dsa_frequency || 'Weekly'}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(6)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Section 8: Learning & Availability */}
        <div className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[18px] text-charcoal">trending_up</span>
              <span className="font-semibold text-xs text-charcoal uppercase tracking-wider">
                8. Learning Roadmap & Timeline
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <strong className="text-slate-muted font-normal">Weekly Commitment:</strong>{' '}
                <span className="font-medium text-charcoal capitalize">{learning.weekly_hours || '5-10 hrs'}</span>
              </div>
              <div>
                <strong className="text-slate-muted font-normal">Internship Timeline:</strong>{' '}
                <span className="font-medium text-charcoal capitalize">{learning.internship_timeline || 'Summer 2026'}</span>
              </div>
              {learning.target_skills?.length > 0 && (
                <div className="sm:col-span-2">
                  <strong className="text-slate-muted font-normal">Target Skills:</strong>{' '}
                  <span className="font-medium text-charcoal">{learning.target_skills.join(', ')}</span>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(7)}
            className="text-xs font-semibold text-charcoal hover:text-signal-red px-2.5 py-1 border border-silver-gray rounded-sm transition-colors shrink-0"
          >
            Edit
          </button>
        </div>
      </div>

      <div className="p-4 bg-silver-light border border-silver-gray rounded-sm flex items-center justify-between text-xs">
        <span className="text-slate-muted">
          {isEditMode ? 'Ready to update your career intelligence profile?' : 'Ready to launch your career intelligence?'}
        </span>
        <span className="font-semibold text-charcoal">
          {isEditMode ? 'All modifications will be saved directly to your account.' : 'All answers will be saved directly to your account.'}
        </span>
      </div>
    </div>
  );
};

export default StepReviewLaunch;
