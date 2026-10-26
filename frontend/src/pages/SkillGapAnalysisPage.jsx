import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import SlideOverDrawer from '../components/common/SlideOverDrawer';
import { getSkillGaps, updateStudentSkills, toggleRoadmapTask } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Chip = ({ children, variant = 'neutral', className = '' }) => {
  const base = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap font-medium";
  const variants = {
    neutral: "bg-silver-light text-charcoal border border-silver-gray",
    amber: "bg-amber-50 text-amber-700 border border-amber-200",
    red: "bg-red-50 text-signal-red border border-red-200",
    green: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    dark: "bg-charcoal text-white border border-charcoal",
    blue: "bg-blue-50 text-blue-700 border border-blue-200",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral} ${className}`}>
      {children}
    </span>
  );
};

const PriorityBadge = ({ level }) => {
  const isHigh = level === 'HIGH';
  const isMed = level === 'MEDIUM';

  return (
    <Chip variant={isHigh ? 'red' : isMed ? 'amber' : 'neutral'}>
      <span className={`w-1.5 h-1.5 rounded-full ${isHigh ? 'bg-signal-red animate-pulse' : isMed ? 'bg-amber-500' : 'bg-slate-400'}`} />
      {level} PRIORITY
    </Chip>
  );
};

const SkillGapAnalysisPage = () => {
  const { appUser } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL'); // ALL, HIGH, MEDIUM, LOW
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRIORITY'); // PRIORITY, DEMAND, EFFORT, ALPHA

  // Interactive Drawer Selection States
  const [selectedCurrentSkill, setSelectedCurrentSkill] = useState(null);
  const [selectedGapSkill, setSelectedGapSkill] = useState(null);

  // Skill Management & Task Progress states
  const [removingSkill, setRemovingSkill] = useState(false);
  const [confirmRemoveSkill, setConfirmRemoveSkill] = useState(false);
  const [taskSaving, setTaskSaving] = useState({}); // taskId -> boolean
  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);

  const studentId = appUser?.student_id || appUser?.id;

  const fetchGaps = async (isSilent = false) => {
    if (!studentId) return;
    try {
      if (!isSilent) setLoading(true);
      setError(null);
      const result = await getSkillGaps(studentId);
      setData(result);
    } catch (err) {
      setError(err.message || 'Failed to load skill gaps.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) {
      fetchGaps();
    } else {
      setLoading(true);
    }
  }, [studentId]);

  // Available domain categories from current data
  const availableCategories = useMemo(() => {
    if (!data?.skill_gaps) return [];
    const cats = new Set();
    data.skill_gaps.forEach(g => {
      if (g.category) cats.add(g.category);
    });
    return Array.from(cats).sort();
  }, [data]);

  // Filtered & Sorted Skill Gaps
  const filteredGaps = useMemo(() => {
    if (!data?.skill_gaps) return [];

    let gaps = [...data.skill_gaps];

    // 1. Text Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      gaps = gaps.filter(g =>
        g.skill.toLowerCase().includes(q) ||
        (g.category && g.category.toLowerCase().includes(q))
      );
    }

    // 2. Priority Filter
    if (priorityFilter !== 'ALL') {
      gaps = gaps.filter(g => g.priority === priorityFilter);
    }

    // 3. Category Filter
    if (categoryFilter !== 'ALL') {
      gaps = gaps.filter(g => g.category === categoryFilter);
    }

    // 4. Sorting
    gaps.sort((a, b) => {
      if (sortBy === 'DEMAND') {
        return (b.frequency || 0) - (a.frequency || 0);
      }
      if (sortBy === 'EFFORT') {
        const aDays = a.estimated_days ?? 999;
        const bDays = b.estimated_days ?? 999;
        return aDays - bDays;
      }
      if (sortBy === 'ALPHA') {
        return a.skill.localeCompare(b.skill);
      }
      // Default: Priority (HIGH -> MEDIUM -> LOW), then Demand
      const prioWeight = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      const diff = (prioWeight[b.priority] || 0) - (prioWeight[a.priority] || 0);
      if (diff !== 0) return diff;
      return (b.frequency || 0) - (a.frequency || 0);
    });

    return gaps;
  }, [data, searchQuery, priorityFilter, categoryFilter, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== '' || priorityFilter !== 'ALL' || categoryFilter !== 'ALL' || sortBy !== 'PRIORITY';

  const resetFilters = () => {
    setSearchQuery('');
    setPriorityFilter('ALL');
    setCategoryFilter('ALL');
    setSortBy('PRIORITY');
  };

  // Skill Management: Remove skill from student profile
  const handleRemoveSkill = async (skillName) => {
    if (!studentId || !skillName) return;
    setRemovingSkill(true);
    setActionError(null);
    try {
      // Find all skills currently in profile
      const profileSkills = (data?.current_skills_details || [])
        .filter(s => s.sources?.some(src => src.type === 'profile'))
        .map(s => s.skill);

      const updatedSkills = profileSkills.filter(s => s.toLowerCase() !== skillName.toLowerCase());
      await updateStudentSkills(studentId, updatedSkills);

      setActionSuccess(`Removed ${skillName} from your profile. Skill gaps recalculated.`);
      setConfirmRemoveSkill(false);
      setSelectedCurrentSkill(null);

      // Refresh data
      await fetchGaps(true);
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err) {
      setActionError(err.message || 'Failed to remove skill.');
    } finally {
      setRemovingSkill(false);
    }
  };

  // Progress tracking: toggle task completion directly within gap drawer
  const handleToggleTask = async (skillName, taskId, currentCompleted) => {
    if (!studentId) return;
    const nextCompleted = !currentCompleted;
    setTaskSaving(prev => ({ ...prev, [taskId]: true }));

    try {
      await toggleRoadmapTask(studentId, {
        internshipId: null,
        taskId: taskId,
        completed: nextCompleted
      });

      // Optimistically update local data
      setData(prev => {
        if (!prev) return prev;
        const updatedGaps = prev.skill_gaps.map(g => {
          if (g.skill === skillName) {
            const updatedTasks = (g.learning_tasks || []).map(t => {
              if (t.id === taskId) {
                return { ...t, completed: nextCompleted };
              }
              return t;
            });
            return { ...g, learning_tasks: updatedTasks };
          }
          return g;
        });
        return { ...prev, skill_gaps: updatedGaps };
      });

      // Synchronize active gap drawer state
      setSelectedGapSkill(prev => {
        if (!prev || prev.skill !== skillName) return prev;
        const updatedTasks = (prev.learning_tasks || []).map(t => {
          if (t.id === taskId) {
            return { ...t, completed: nextCompleted };
          }
          return t;
        });
        return { ...prev, learning_tasks: updatedTasks };
      });
    } catch (err) {
      setActionError('Failed to save task progress. Please try again.');
    } finally {
      setTaskSaving(prev => ({ ...prev, [taskId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Telemetry</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Skill Intelligence</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Skill Gap Analysis</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Delta evaluation between your profile skills and the requirements of your target internships.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-signal-red animate-spin">progress_activity</span>
          <span className="font-body-md text-slate-muted tracking-wide">Evaluating Skill Gaps & Alignment Matrix...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Skill Gap Analysis</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Delta evaluation between your profile skills and the requirements of your target internships.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-silver-gray rounded-sm bg-white shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200">
          <span className="material-symbols-outlined text-[40px] text-signal-red">cloud_off</span>
          <p className="font-body-md text-slate-muted max-w-lg tracking-wide">{error || 'Unable to generate skill gaps.'}</p>
          <button
            onClick={() => fetchGaps()}
            className="mt-4 px-6 py-2 border border-silver-gray rounded-sm text-xs font-label-sm uppercase tracking-widest hover:border-charcoal hover:bg-silver-light hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none text-charcoal font-medium bg-white focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  const { current_skills = [], current_skills_details = [], skill_gaps = [] } = data;
  const highCount = skill_gaps.filter(g => g.priority === 'HIGH').length;
  const medCount = skill_gaps.filter(g => g.priority === 'MEDIUM').length;
  const lowCount = skill_gaps.filter(g => g.priority === 'LOW').length;
  const totalCount = current_skills.length + skill_gaps.length;
  const coverage = totalCount > 0 ? Math.round((current_skills.length / totalCount) * 100) : 0;

  // Build current skill detail map for lookup
  const currentSkillsMap = new Map();
  current_skills_details.forEach(item => {
    currentSkillsMap.set(item.skill.toLowerCase(), item);
  });

  return (
    <div className="flex flex-col gap-10 font-sans pb-16">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
          <span>Telemetry</span>
          <span>/</span>
          <span className="text-charcoal font-medium">Skill Intelligence</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Skill Gap Analysis</h1>
        <p className="font-body-lg text-slate-muted tracking-wide m-0">
          Delta evaluation between your profile skills and the requirements of your target internships.
        </p>
      </div>

      {/* Action Notification Banners */}
      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-emerald-600">check_circle</span>
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-700 font-bold uppercase tracking-wider text-[10px]">Dismiss</button>
        </div>
      )}

      {actionError && (
        <div className="p-4 bg-red-50 border border-red-200 text-signal-red rounded-sm text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-signal-red font-bold uppercase tracking-wider text-[10px]">Dismiss</button>
        </div>
      )}

      {/* Summary Metrics: Balanced 2 White + 2 Dark Charcoal Telemetry cards (Preserved) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col items-center justify-center text-center gap-2 hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300 transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none cursor-default">
          <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-medium">Skills You Have</span>
          <span className="font-display-lg text-[48px] text-charcoal font-bold leading-none mt-2">{current_skills.length}</span>
          <span className="text-[11px] text-slate-muted font-body-sm tracking-wide mt-1">Verified in profile & projects</span>
        </Card>

        <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col items-center justify-center text-center gap-2 hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300 transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none cursor-default">
          <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-medium">Skills to Develop</span>
          <span className="font-display-lg text-[48px] text-charcoal font-bold leading-none mt-2">{skill_gaps.length}</span>
          <span className="text-[11px] text-slate-muted font-body-sm tracking-wide mt-1">Identified from targets</span>
        </Card>

        {/* High Priority Telemetry - Dark Charcoal with Signal Red pulse */}
        <Card className="p-8 border-charcoal-border rounded-sm bg-charcoal text-white shadow-xs flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 hover:border-signal-red/50 transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none cursor-default">
          <div className="flex items-center gap-1.5 font-label-sm uppercase tracking-widest text-[10px] text-signal-red font-mono font-semibold">
            <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
            <span>High Priority Gaps</span>
          </div>
          <span className="font-display-lg text-[48px] text-signal-red font-bold leading-none mt-2">{highCount}</span>
          <span className="text-[11px] text-slate-light font-body-sm tracking-wide mt-1">Immediate focus recommended</span>
        </Card>

        {/* Coverage Telemetry - Dark Charcoal with Red Gauge */}
        <Card className="p-8 border-charcoal-border rounded-sm bg-charcoal text-white shadow-xs flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden hover:shadow-lg hover:-translate-y-0.5 hover:border-silver-gray/60 transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none cursor-default">
          <div className="flex items-center gap-1.5 font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-signal-red" />
            <span>Role Alignment</span>
          </div>
          <span className="font-display-lg text-[48px] text-white font-bold leading-none mt-2">
            {coverage}%
          </span>
          <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-signal-red transition-all duration-500" style={{ width: `${coverage}%` }} />
          </div>
        </Card>
      </div>

      {/* Phase 2 & 3: Your Current Skills (Light Theme + Interactive) */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-signal-red text-[20px]">check_circle</span>
            <h3 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">Your Current Skills</h3>
            <span className="text-xs font-mono font-medium text-slate-muted bg-silver-light border border-silver-gray px-2 py-0.5 rounded-sm ml-2">
              {current_skills.length} skills recorded
            </span>
          </div>
          <span className="text-xs text-slate-muted tracking-wide">
            Click any skill chip to inspect evidence sources, recorded proficiency, and target role coverage
          </span>
        </div>

        <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs">
          <div className="flex flex-wrap gap-2.5">
            {current_skills.length > 0 ? (
              current_skills.map((skillName, i) => {
                const detail = currentSkillsMap.get(skillName.toLowerCase()) || {
                  skill: skillName,
                  category: "General",
                  sources: [{ type: "profile", label: "Profile Entry" }],
                  proficiency: "Recorded",
                  is_verified: false,
                  covered: true,
                  relevant_saved_internships: []
                };

                const isSelected = selectedCurrentSkill?.skill.toLowerCase() === skillName.toLowerCase();
                const hasSavedMatches = (detail.relevant_saved_internships || []).length > 0;

                return (
                  <button
                    key={i}
                    type="button"
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect evidence for ${skillName}`}
                    onClick={() => {
                      setSelectedGapSkill(null);
                      setSelectedCurrentSkill(detail);
                      setConfirmRemoveSkill(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedGapSkill(null);
                        setSelectedCurrentSkill(detail);
                        setConfirmRemoveSkill(false);
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm text-xs font-medium tracking-wide transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none border cursor-pointer select-none ${
                      isSelected
                        ? 'bg-red-50/50 border-signal-red text-charcoal shadow-xs ring-1 ring-signal-red -translate-y-0.5'
                        : 'bg-silver-light hover:bg-white text-charcoal border-silver-gray hover:border-signal-red hover:shadow-xs hover:-translate-y-0.5'
                    } focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:border-signal-red`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${detail.is_verified ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    <span className="font-semibold text-charcoal">{detail.skill}</span>
                    {hasSavedMatches && (
                      <span className="px-1.5 py-0.2 bg-blue-50 text-blue-700 text-[10px] font-mono rounded-xs border border-blue-200">
                        {detail.relevant_saved_internships.length} role{detail.relevant_saved_internships.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="flex items-center justify-between w-full py-4 text-slate-muted">
                <span className="font-body-md tracking-wide">No skills added yet. Go to Student Profile to add your technical skills.</span>
                <Link to="/profile" className="text-xs font-label-sm uppercase tracking-widest text-signal-red hover:underline font-semibold">
                  Add Skills in Profile
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Phase 4: Prioritized Gaps with Interactive Controls */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-charcoal text-[20px]">troubleshoot</span>
            <h3 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">Prioritized Gaps</h3>
          </div>
          <p className="font-body-md text-slate-muted tracking-wide m-0">
            Skills required by your target internships that are not yet covered in your profile or verified projects.
          </p>
        </div>

        {/* Controls Toolbar: Search, Filters, Sorting & Reset */}
        <div className="bg-white p-5 border border-silver-gray rounded-sm shadow-xs flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search missing skills (e.g. Docker, PyTorch)..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-silver-light border border-silver-gray rounded-sm text-charcoal placeholder-slate-400 focus:outline-hidden focus:border-charcoal focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-charcoal"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="md:col-span-4">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-silver-light border border-silver-gray rounded-sm text-charcoal focus:outline-hidden focus:border-charcoal focus:bg-white transition-colors"
              >
                <option value="ALL">All Domains ({skill_gaps.length})</option>
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-silver-light border border-silver-gray rounded-sm text-charcoal focus:outline-hidden focus:border-charcoal focus:bg-white transition-colors"
              >
                <option value="PRIORITY">Sort: Priority (High to Low)</option>
                <option value="DEMAND">Sort: Demand (Most Required)</option>
                <option value="EFFORT">Sort: Learning Effort (Shortest)</option>
                <option value="ALPHA">Sort: Alphabetical (A to Z)</option>
              </select>
            </div>
          </div>

          {/* Priority Pill Filters & Clear Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-silver-gray/50">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-label-sm uppercase tracking-wider text-slate-muted mr-1">Priority:</span>
              <button
                onClick={() => setPriorityFilter('ALL')}
                className={`px-3 py-1 rounded-sm text-[11px] font-medium transition-all duration-200 motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red ${
                  priorityFilter === 'ALL'
                    ? 'bg-charcoal text-white font-semibold shadow-xs -translate-y-0.5'
                    : 'bg-silver-light text-slate-muted hover:text-charcoal hover:bg-white border border-silver-gray hover:border-charcoal hover:shadow-xs hover:-translate-y-0.5'
                }`}
              >
                All ({skill_gaps.length})
              </button>
              <button
                onClick={() => setPriorityFilter('HIGH')}
                className={`px-3 py-1 rounded-sm text-[11px] font-medium transition-all duration-200 motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red ${
                  priorityFilter === 'HIGH'
                    ? 'bg-signal-red text-white font-semibold shadow-xs -translate-y-0.5'
                    : 'bg-silver-light text-signal-red hover:bg-red-50 border border-silver-gray hover:border-signal-red hover:shadow-xs hover:-translate-y-0.5'
                }`}
              >
                High ({highCount})
              </button>
              <button
                onClick={() => setPriorityFilter('MEDIUM')}
                className={`px-3 py-1 rounded-sm text-[11px] font-medium transition-all duration-200 motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red ${
                  priorityFilter === 'MEDIUM'
                    ? 'bg-amber-600 text-white font-semibold shadow-xs -translate-y-0.5'
                    : 'bg-silver-light text-amber-700 hover:bg-amber-50 border border-silver-gray hover:border-amber-500 hover:shadow-xs hover:-translate-y-0.5'
                }`}
              >
                Medium ({medCount})
              </button>
              <button
                onClick={() => setPriorityFilter('LOW')}
                className={`px-3 py-1 rounded-sm text-[11px] font-medium transition-all duration-200 motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red ${
                  priorityFilter === 'LOW'
                    ? 'bg-slate-700 text-white font-semibold shadow-xs -translate-y-0.5'
                    : 'bg-silver-light text-slate-600 hover:bg-slate-100 border border-silver-gray hover:border-slate-500 hover:shadow-xs hover:-translate-y-0.5'
                }`}
              >
                Low ({lowCount})
              </button>
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-label-sm uppercase tracking-wider text-slate-muted hover:text-signal-red font-medium transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red"
              >
                <span className="material-symbols-outlined text-[14px]">filter_alt_off</span>
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Prioritized Gaps Grid */}
        <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs">
          {skill_gaps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-6 text-center">
              <span className="material-symbols-outlined text-[48px] text-signal-red">verified</span>
              <div className="flex flex-col gap-2">
                <p className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">No Skill Gaps Found</p>
                <p className="font-body-md text-slate-muted max-w-lg tracking-wide">
                  Your current profile and project skills cover all requirements from your recommended internships. Keep building!
                </p>
              </div>
            </div>
          ) : filteredGaps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
              <span className="material-symbols-outlined text-[40px] text-slate-400">filter_list_off</span>
              <p className="font-display-sm text-[20px] text-charcoal m-0 font-semibold">No Matching Skill Gaps</p>
              <p className="font-body-md text-slate-muted max-w-md tracking-wide">
                No skill gaps matched your active search query or filters.
              </p>
              <button
                onClick={resetFilters}
                className="mt-2 px-5 py-2 bg-charcoal text-white rounded-sm text-xs font-label-sm uppercase tracking-widest hover:bg-black hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGaps.map((gap, i) => {
                const isSelected = selectedGapSkill?.skill.toLowerCase() === gap.skill.toLowerCase();
                const savedMatches = (gap.required_by_internships || []).filter(r => r.is_saved || r.is_applied);

                return (
                  <div
                    key={i}
                    role="button"
                    tabIndex={0}
                    aria-label={`View blueprint for missing skill ${gap.skill}`}
                    onClick={() => {
                      setSelectedCurrentSkill(null);
                      setSelectedGapSkill(gap);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCurrentSkill(null);
                        setSelectedGapSkill(gap);
                      }
                    }}
                    className={`p-6 border rounded-sm flex flex-col justify-between gap-4 transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none cursor-pointer select-none group focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:border-signal-red ${
                      isSelected
                        ? 'bg-red-50/40 border-signal-red shadow-md ring-1 ring-signal-red -translate-y-0.5'
                        : 'bg-silver-light hover:bg-white border-silver-gray hover:border-signal-red/60 hover:shadow-md hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-display-sm text-[22px] text-charcoal m-0 leading-tight font-semibold group-hover:text-black">
                            {gap.skill}
                          </h3>
                          {gap.category && (
                            <span className="text-[11px] font-mono text-slate-muted block mt-1">
                              {gap.category}
                            </span>
                          )}
                        </div>
                        <PriorityBadge level={gap.priority} />
                      </div>

                      {/* Demand Callout */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-xs text-charcoal font-medium">
                          Required by {gap.frequency} internship{gap.frequency !== 1 ? 's' : ''}
                        </span>
                        {savedMatches.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-mono rounded-xs border border-blue-200 font-medium">
                            {savedMatches.length} in tracked roles
                          </span>
                        )}
                      </div>

                      {/* Learning effort preview */}
                      {gap.estimated_effort_label && gap.estimated_effort_label !== "Estimated effort unavailable" && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-muted font-body-sm">
                          <span className="material-symbols-outlined text-[14px]">timer</span>
                          <span>{gap.estimated_effort_label}</span>
                        </div>
                      )}

                      {/* Prerequisites snippet if present */}
                      {gap.prerequisites && gap.prerequisites.length > 0 && (
                        <div className="text-[11px] text-slate-muted pt-2 border-t border-silver-gray/50">
                          <span className="font-semibold text-charcoal">Prerequisites: </span>
                          <span>{gap.prerequisites.slice(0, 2).join(', ')}{gap.prerequisites.length > 2 ? '...' : ''}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-silver-gray/70 flex items-center justify-between text-xs text-slate-muted group-hover:text-charcoal font-medium transition-colors">
                      <span className="font-label-sm uppercase tracking-wider text-[10px]">Inspect Blueprint</span>
                      <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Phase 3: Current Skill Detail Drawer */}
      <SlideOverDrawer
        isOpen={!!selectedCurrentSkill}
        onClose={() => setSelectedCurrentSkill(null)}
        title={selectedCurrentSkill ? `Skill Intelligence: ${selectedCurrentSkill.skill}` : ''}
      >
        {selectedCurrentSkill && (
          <div className="flex flex-col gap-6 text-charcoal">
            {/* Top Overview Card */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-mono text-slate-muted uppercase tracking-wider">
                  {selectedCurrentSkill.category || "Technical Skill"}
                </span>
                <Chip variant="green">
                  <span className="material-symbols-outlined text-[12px]">check_circle</span>
                  COVERED IN PROFILE
                </Chip>
              </div>
              <h2 className="font-display-sm text-[26px] font-bold text-charcoal m-0">
                {selectedCurrentSkill.skill}
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-muted font-medium">Recorded Proficiency:</span>
                <span className="font-semibold text-charcoal">{selectedCurrentSkill.proficiency || "Demonstrated"}</span>
              </div>
              {selectedCurrentSkill.is_verified ? (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm text-xs flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Verified with repository evidence or external platform telemetry.</span>
                </div>
              ) : (
                <div className="p-2.5 bg-silver-light border border-silver-gray text-slate-muted rounded-sm text-xs flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">info</span>
                  <span>Self-reported entry manually provided in student profile. Not independently verified.</span>
                </div>
              )}
            </div>

            {/* Evidence Sources */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                Evidence Sources
              </h4>
              <div className="flex flex-col gap-2.5">
                {(selectedCurrentSkill.sources || []).map((src, idx) => (
                  <div key={idx} className="p-3 bg-silver-light hover:bg-white border border-silver-gray hover:border-slate-300 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none rounded-sm flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="material-symbols-outlined text-[18px] text-charcoal mt-0.5">
                        {src.type === 'project' ? 'folder_code' : src.type === 'certification' ? 'workspace_premium' : src.type === 'external' ? 'terminal' : 'badge'}
                      </span>
                      <div>
                        <span className="font-semibold text-xs text-charcoal block">{src.label}</span>
                        <span className="text-xs text-slate-muted block mt-0.5">{src.detail || src.name}</span>
                      </div>
                    </div>
                    {src.project_link && (
                      <a
                        href={src.project_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-signal-red hover:underline inline-flex items-center gap-1 font-medium shrink-0 focus-visible:ring-1 focus-visible:ring-signal-red focus-visible:outline-hidden"
                      >
                        <span>View Project</span>
                        <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Matching Saved & Applied Internships Requiring It */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                Target Role Alignment
              </h4>
              <p className="text-xs text-slate-muted leading-relaxed m-0">
                Having <strong className="text-charcoal">{selectedCurrentSkill.skill}</strong> in your profile closes requirements across your target internships:
              </p>
              {(selectedCurrentSkill.relevant_saved_internships || []).length > 0 ? (
                <div className="flex flex-col gap-2 mt-1">
                  {selectedCurrentSkill.relevant_saved_internships.map((role, idx) => (
                    <div key={idx} className="p-3 bg-silver-light hover:bg-white border border-silver-gray hover:border-slate-300 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none rounded-sm flex items-center justify-between gap-3">
                      <div>
                        <span className="font-semibold text-xs text-charcoal block">{role.title}</span>
                        <span className="text-[11px] text-slate-muted block mt-0.5">@ {role.company}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Chip variant={role.status === 'Applied' ? 'blue' : 'neutral'}>
                          {role.status || 'Saved'}
                        </Chip>
                        {role.apply_url && (
                          <a
                            href={role.apply_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-muted hover:text-charcoal hover:bg-silver-light rounded-xs transition-colors focus-visible:ring-1 focus-visible:ring-signal-red focus-visible:outline-hidden"
                            title="Application Portal"
                          >
                            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-silver-light border border-silver-gray rounded-sm text-xs text-slate-muted">
                  Not currently listed as a mandatory requirement by your saved internships, but strengthens your foundation for related positions.
                </div>
              )}
            </div>

            {/* Profile Skill Management Actions */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-4">
              <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                Skill Management
              </h4>

              {selectedCurrentSkill.sources?.some(s => s.type === 'profile') ? (
                <div className="flex flex-col gap-3">
                  {!confirmRemoveSkill ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-muted">Manually added in Student Profile skills.</span>
                      <button
                        onClick={() => setConfirmRemoveSkill(true)}
                        className="px-3 py-1.5 border border-red-200 text-signal-red hover:bg-red-50 hover:border-signal-red hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none rounded-sm text-xs font-semibold uppercase tracking-wider focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:outline-hidden"
                      >
                        Remove From Profile
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-sm flex flex-col gap-2">
                      <p className="text-xs text-signal-red font-medium m-0">
                        Are you sure you want to remove <strong>{selectedCurrentSkill.skill}</strong> from your profile? This will re-evaluate your skill gaps.
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => handleRemoveSkill(selectedCurrentSkill.skill)}
                          disabled={removingSkill}
                          className="px-3 py-1 bg-signal-red text-white rounded-sm text-xs font-semibold uppercase tracking-wider hover:bg-red-700 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:outline-hidden"
                        >
                          {removingSkill ? 'Removing...' : 'Confirm Remove'}
                        </button>
                        <button
                          onClick={() => setConfirmRemoveSkill(false)}
                          disabled={removingSkill}
                          className="px-3 py-1 border border-silver-gray bg-white text-charcoal rounded-sm text-xs font-semibold uppercase tracking-wider hover:bg-silver-light hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:outline-hidden"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-muted m-0">
                  This skill is derived from project evidence. To modify it, update the respective project in your Student Profile.
                </p>
              )}

              <div className="pt-3 border-t border-silver-gray/50 flex items-center justify-between">
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-charcoal hover:text-signal-red inline-flex items-center gap-1 focus-visible:ring-1 focus-visible:ring-signal-red focus-visible:outline-hidden"
                >
                  <span>Open Student Profile Editor</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Phase 5 & 6: Missing Skill Gap Detail Drawer */}
      <SlideOverDrawer
        isOpen={!!selectedGapSkill}
        onClose={() => setSelectedGapSkill(null)}
        title={selectedGapSkill ? `Skill Gap Blueprint: ${selectedGapSkill.skill}` : ''}
      >
        {selectedGapSkill && (
          <div className="flex flex-col gap-6 text-charcoal">
            {/* Top Overview Card */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-mono text-slate-muted uppercase tracking-wider">
                  {selectedGapSkill.category || "Technical Skill"}
                </span>
                <PriorityBadge level={selectedGapSkill.priority} />
              </div>
              <h2 className="font-display-sm text-[26px] font-bold text-charcoal m-0">
                {selectedGapSkill.skill}
              </h2>
              <p className="text-xs text-slate-muted leading-relaxed m-0">
                {selectedGapSkill.why_included}
              </p>
              {selectedGapSkill.learning_objective && (
                <div className="p-3 bg-silver-light hover:bg-white border border-silver-gray hover:border-slate-300 transition-all duration-200 rounded-sm text-xs text-charcoal font-medium">
                  <span className="font-bold text-slate-muted uppercase text-[10px] tracking-widest block mb-1">
                    Learning Objective
                  </span>
                  {selectedGapSkill.learning_objective}
                </div>
              )}
            </div>

            {/* Target Internships Requiring This Skill */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                Demanding Internships ({selectedGapSkill.required_by_internships?.length || 0})
              </h4>
              <p className="text-xs text-slate-muted m-0">
                Structured requirements identified across recommended and saved internships:
              </p>
              <div className="flex flex-col gap-2 mt-1">
                {(selectedGapSkill.required_by_internships || []).map((role, idx) => (
                  <div key={idx} className="p-3 bg-silver-light hover:bg-white border border-silver-gray hover:border-slate-300 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none rounded-sm flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-xs text-charcoal block">{role.title}</span>
                      <span className="text-[11px] text-slate-muted block mt-0.5">@ {role.company}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Chip variant={role.is_applied ? 'blue' : role.is_saved ? 'neutral' : 'amber'}>
                        {role.application_status || 'Recommended'}
                      </Chip>
                      {role.apply_url && (
                        <a
                          href={role.apply_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-slate-muted hover:text-charcoal hover:bg-silver-light rounded-xs transition-colors focus-visible:ring-1 focus-visible:ring-signal-red focus-visible:outline-hidden"
                          title="Open Application Page"
                        >
                          <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Foundational Prerequisites */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-3">
              <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                Foundational Prerequisites
              </h4>
              {selectedGapSkill.prerequisites && selectedGapSkill.prerequisites.length > 0 ? (
                <div>
                  <p className="text-xs text-slate-muted mb-2.5">
                    Recommended baseline competencies before beginning high-impact mastery of {selectedGapSkill.skill}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedGapSkill.prerequisites.map((prereq, pIdx) => {
                      const isAlreadyCovered = current_skills.some(
                        cs => cs.toLowerCase() === prereq.toLowerCase()
                      );
                      return (
                        <span
                          key={pIdx}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs border font-medium transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xs motion-reduce:transform-none ${
                            isAlreadyCovered
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-300'
                              : 'bg-silver-light hover:bg-white text-charcoal border-silver-gray hover:border-slate-400'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {isAlreadyCovered ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <span>{prereq}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-muted m-0">
                  No explicit prerequisite dependencies recorded for this skill.
                </p>
              )}
            </div>

            {/* Suggested Learning Tasks & Roadmap Synchronized Checklists */}
            <div className="bg-white p-5 border border-silver-gray hover:border-slate-300 hover:shadow-xs transition-all duration-200 rounded-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h4 className="font-label-sm uppercase tracking-widest text-[11px] text-slate-muted font-bold m-0">
                  Curriculum Tasks
                </h4>
                {selectedGapSkill.estimated_effort_label && (
                  <span className="text-[11px] font-mono font-medium text-slate-muted bg-silver-light px-2 py-0.5 rounded-sm border border-silver-gray">
                    {selectedGapSkill.estimated_effort_label}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-muted leading-relaxed m-0">
                Progress checked here synchronizes with your verified <strong>Career Roadmap</strong> in real time.
              </p>

              {(selectedGapSkill.learning_tasks || []).length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {selectedGapSkill.learning_tasks.map((task, tIdx) => {
                    const isSaving = !!taskSaving[task.id];
                    return (
                      <div
                        key={task.id || tIdx}
                        role="checkbox"
                        aria-checked={!!task.completed}
                        tabIndex={0}
                        onClick={() => handleToggleTask(selectedGapSkill.skill, task.id, task.completed)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleTask(selectedGapSkill.skill, task.id, task.completed);
                          }
                        }}
                        className={`p-3 border rounded-sm flex items-start gap-3 cursor-pointer select-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs motion-reduce:transform-none focus:outline-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red focus-visible:border-signal-red ${
                          task.completed
                            ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-300'
                            : 'bg-silver-light hover:bg-white border-silver-gray hover:border-slate-400 hover:border-signal-red/50 hover:shadow-xs'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!!task.completed}
                          disabled={isSaving}
                          onChange={() => {}} // Handled by parent onClick
                          className="mt-0.5 rounded border-silver-gray text-signal-red focus:ring-signal-red h-4 w-4 cursor-pointer"
                        />
                        <div className="flex-1">
                          <span className={`font-semibold text-xs block ${task.completed ? 'line-through text-slate-muted' : 'text-charcoal'}`}>
                            {task.title}
                          </span>
                          <span className="text-xs text-slate-muted block mt-0.5 leading-relaxed">
                            {task.description}
                          </span>
                          <span className="text-[10px] font-mono text-slate-muted block mt-1">
                            {task.estimated_duration}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-muted m-0">
                  Custom milestone breakdown is unavailable for this specific specialty. Check official documentation or external guides.
                </p>
              )}

              {/* Career Roadmap Link */}
              <div className="pt-3 border-t border-silver-gray/50 flex items-center justify-between">
                <Link
                  to="/career-roadmap"
                  className="w-full py-2.5 px-4 bg-charcoal text-white rounded-sm text-xs font-label-sm uppercase tracking-widest hover:bg-black hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 motion-reduce:transform-none flex items-center justify-center gap-2 shadow-xs focus:outline-hidden focus-visible:ring-2 focus-visible:ring-signal-red"
                >
                  <span className="material-symbols-outlined text-[16px]">timeline</span>
                  <span>Open Career Roadmap</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
};

export default SkillGapAnalysisPage;
