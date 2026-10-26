import React, { useState, useMemo } from 'react';
import { SKILL_CATEGORIES } from './onboardingData';

const StepSkills = ({ skills = [], onChange, errors = {} }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [customSkill, setCustomSkill] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // skills can be array of strings or objects { name, level }
  // We normalize to array of objects { name, level: 'Intermediate' }
  const normalizedSkills = useMemo(() => {
    return skills.map(s => {
      if (typeof s === 'string') {
        return { name: s, level: 'Intermediate' };
      }
      return s;
    });
  }, [skills]);

  const skillNamesSet = useMemo(() => {
    return new Set(normalizedSkills.map(s => s.name.toLowerCase()));
  }, [normalizedSkills]);

  const handleToggleSkill = (skillName) => {
    const existing = normalizedSkills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
    if (existing) {
      onChange(normalizedSkills.filter(s => s.name.toLowerCase() !== skillName.toLowerCase()));
    } else {
      onChange([...normalizedSkills, { name: skillName, level: 'Intermediate' }]);
    }
  };

  const handleAddCustomSkill = (e) => {
    if (e) e.preventDefault();
    const clean = customSkill.trim();
    if (!clean) return;
    if (skillNamesSet.has(clean.toLowerCase())) {
      setCustomSkill('');
      return;
    }
    onChange([...normalizedSkills, { name: clean, level: 'Intermediate' }]);
    setCustomSkill('');
  };

  const handleLevelChange = (skillName, newLevel) => {
    onChange(
      normalizedSkills.map(s => (s.name === skillName ? { ...s, level: newLevel } : s))
    );
  };

  const handleRemoveSkill = (skillName) => {
    onChange(normalizedSkills.filter(s => s.name !== skillName));
  };

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SKILL_CATEGORIES.map(cat => {
      let filtered = cat.skills;
      if (query) {
        filtered = filtered.filter(s => s.toLowerCase().includes(query));
      }
      return { ...cat, skills: filtered };
    }).filter(cat => cat.skills.length > 0);
  }, [searchQuery]);

  const categoryList = ['All', ...SKILL_CATEGORIES.map(c => c.category)];

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <div className="flex justify-between items-baseline mb-1">
          <h3 className="font-display-sm text-[22px] text-charcoal font-semibold">Technical Skills Inventory</h3>
          <span className="text-xs font-semibold px-2.5 py-1 bg-charcoal text-white rounded-full">
            {normalizedSkills.length} selected
          </span>
        </div>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Select languages, frameworks, databases, and developer tools you know. These are used in real-time to compute your skill gaps and internship match scores.
        </p>
      </div>

      {/* Search and custom input bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            placeholder="Search skills (e.g. React, Docker, PyTorch)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-silver-light border border-silver-gray rounded-sm text-charcoal placeholder:text-slate-muted focus:outline-none focus:border-charcoal transition-colors"
          />
        </div>

        <form onSubmit={handleAddCustomSkill} className="flex gap-2">
          <input
            type="text"
            placeholder="Add unlisted skill..."
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            className="w-44 px-3 py-2 text-sm bg-silver-light border border-silver-gray rounded-sm text-charcoal placeholder:text-slate-muted focus:outline-none focus:border-charcoal transition-colors"
          />
          <button
            type="submit"
            disabled={!customSkill.trim()}
            className="px-3.5 py-2 text-xs font-semibold bg-charcoal text-white hover:bg-charcoal-dark disabled:opacity-40 rounded-sm transition-all shadow-xs"
          >
            Add
          </button>
        </form>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-silver-gray">
        {categoryList.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 text-xs whitespace-nowrap rounded-t-sm transition-all font-medium ${
              activeCategory === cat
                ? 'bg-charcoal text-white'
                : 'text-slate-muted hover:text-charcoal hover:bg-silver-light'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Available categorized skills */}
      <div className="flex flex-col gap-4 max-h-[260px] overflow-y-auto pr-1">
        {filteredCategories
          .filter(cat => activeCategory === 'All' || cat.category === activeCategory)
          .map(cat => (
            <div key={cat.category} className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-slate-muted uppercase tracking-wider">
                {cat.category}
              </span>
              <div className="flex flex-wrap gap-2">
                {cat.skills.map(skill => {
                  const isSelected = skillNamesSet.has(skill.toLowerCase());
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleToggleSkill(skill)}
                      className={`text-xs py-1 px-3 rounded-full border transition-all ${
                        isSelected
                          ? 'bg-charcoal text-white border-charcoal font-medium'
                          : 'bg-white text-charcoal border-silver-gray hover:border-slate-muted'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '} {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </div>

      {/* Selected Skills with Proficiency Tagger */}
      <div className="pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium block mb-2">
          Selected Skills & Self-Reported Proficiency ({normalizedSkills.length})
        </label>

        {normalizedSkills.length === 0 ? (
          <div className="p-4 bg-silver-light border border-dashed border-silver-gray rounded-sm text-center">
            <span className="text-xs text-slate-muted">No skills selected yet. Click skills above or add custom ones.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto p-1">
            {normalizedSkills.map(s => (
              <div
                key={s.name}
                className="flex items-center justify-between p-2 bg-white border border-silver-gray rounded-sm shadow-2xs gap-2"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-charcoal truncate">{s.name}</div>
                  <div className="flex gap-1 mt-1">
                    {['Beginner', 'Intermediate', 'Advanced'].map(lvl => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => handleLevelChange(s.name, lvl)}
                        className={`text-[9px] px-1.5 py-0.5 rounded transition-all ${
                          (s.level || 'Intermediate') === lvl
                            ? 'bg-charcoal text-white font-medium'
                            : 'bg-silver-light text-slate-muted hover:text-charcoal'
                        }`}
                      >
                        {lvl[0]}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(s.name)}
                  className="text-slate-muted hover:text-signal-red p-1 rounded transition-colors"
                  aria-label={`Remove ${s.name}`}
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {errors.skills && <span className="font-body-sm text-[12px] text-signal-red mt-2 block">{errors.skills}</span>}

        <p className="font-body-sm text-[11px] text-slate-muted mt-3">
          <strong className="font-medium text-charcoal">Note:</strong> Self-reported proficiencies are starting guidance. Verified signals from your GitHub repos, code submissions, and projects will independently strengthen your profile.
        </p>
      </div>
    </div>
  );
};

export default StepSkills;
