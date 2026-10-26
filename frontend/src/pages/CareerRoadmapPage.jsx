import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getCareerRoadmap, toggleRoadmapTask } from '../services/api';
import Card from '../components/common/Card';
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

const PriorityBadge = ({ level, reason }) => {
  const isHigh = level === 'HIGH';
  const isMed = level === 'MEDIUM';

  return (
    <div className="relative group inline-block">
      <Chip variant={isHigh ? 'red' : isMed ? 'amber' : 'neutral'}>
        <span className={`w-1.5 h-1.5 rounded-full ${isHigh ? 'bg-signal-red animate-pulse' : isMed ? 'bg-amber-500' : 'bg-slate-400'}`} />
        {level} PRIORITY
      </Chip>
      {reason && (
        <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-30 w-72 p-2.5 bg-charcoal text-white text-[11px] leading-relaxed rounded shadow-lg border border-charcoal-border pointer-events-none">
          <p className="font-semibold text-white/90 mb-1">Priority Rationale</p>
          <p className="text-slate-light m-0">{reason}</p>
        </div>
      )}
    </div>
  );
};

const CareerRoadmapPage = () => {
  const { appUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedInternships, setExpandedInternships] = useState({});
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL, DAILY, WEEKLY, IN_PROGRESS
  const [taskSaving, setTaskSaving] = useState({}); // taskId -> boolean
  const [taskError, setTaskError] = useState(null);

  const studentId = appUser?.student_id || appUser?.id;

  const storageKey = studentId ? `career_roadmap_cache_${studentId}` : null;

  const fetchRoadmap = useCallback(async (isSilent = false) => {
    if (!studentId) return;
    try {
      if (!isSilent) setLoading(true);
      setError(null);
      const result = await getCareerRoadmap(studentId);
      setData(result);

      // Cache locally
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(result));
        } catch (e) {
          // ignore quota issues
        }
      }

      // Default expand the first active internship if none are expanded
      if (result?.internships && result.internships.length > 0) {
        setExpandedInternships(prev => {
          if (Object.keys(prev).length === 0) {
            return { [result.internships[0].internship_id]: true };
          }
          return prev;
        });
      }
    } catch (err) {
      // Check local cache
      if (storageKey) {
        const cached = localStorage.getItem(storageKey);
        if (cached) {
          try {
            setData(JSON.parse(cached));
            setLoading(false);
            return;
          } catch (e) {
            // ignore
          }
        }
      }
      setError(err.message || 'Failed to load career roadmap.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [studentId, storageKey]);

  useEffect(() => {
    if (studentId) {
      fetchRoadmap();
    } else {
      setLoading(true);
    }
  }, [studentId, fetchRoadmap]);

  const toggleExpand = (internshipId) => {
    setExpandedInternships(prev => ({
      ...prev,
      [internshipId]: !prev[internshipId]
    }));
  };

  const handleTaskToggle = async (internshipId, taskId, currentCompleted) => {
    const nextCompleted = !currentCompleted;
    setTaskSaving(prev => ({ ...prev, [taskId]: true }));
    setTaskError(null);

    // Optimistic UI update across all internships in state
    setData(prev => {
      if (!prev || !prev.internships) return prev;

      const updatedInternships = prev.internships.map(intern => {
        let hasTask = false;
        const updatedMilestones = intern.milestones.map(milestone => {
          const updatedTasks = milestone.tasks.map(task => {
            if (task.id === taskId) {
              hasTask = true;
              return { ...task, completed: nextCompleted };
            }
            return task;
          });

          const completedCount = updatedTasks.filter(t => t.completed).length;
          return {
            ...milestone,
            tasks: updatedTasks,
            completed: completedCount === updatedTasks.length && updatedTasks.length > 0,
            progress_pct: updatedTasks.length > 0 ? Math.round((completedCount / updatedTasks.length) * 100) : 0
          };
        });

        // Recalculate metrics for this internship
        const allTasks = updatedMilestones.flatMap(m => m.tasks);
        const compCount = allTasks.filter(t => t.completed).length;
        const total = allTasks.length;
        const pct = total > 0 ? Math.round((compCount / total) * 100) : 0;

        return {
          ...intern,
          milestones: updatedMilestones,
          metrics: {
            ...intern.metrics,
            completed_tasks: compCount,
            completion_percentage: pct,
            status: pct === 100 ? 'Completed' : pct > 0 ? 'In Progress' : 'Not Started'
          }
        };
      });

      const grandTotal = updatedInternships.reduce((acc, i) => acc + i.metrics.total_tasks, 0);
      const grandCompleted = updatedInternships.reduce((acc, i) => acc + i.metrics.completed_tasks, 0);
      const grandPct = grandTotal > 0 ? Math.round((grandCompleted / grandTotal) * 100) : 0;

      return {
        ...prev,
        internships: updatedInternships,
        completed_tasks: grandCompleted,
        overall_completion_percentage: grandPct
      };
    });

    try {
      await toggleRoadmapTask(studentId, {
        internshipId,
        taskId,
        completed: nextCompleted
      });
    } catch (err) {
      // Revert optimistic update
      setTaskError(`Failed to save task update: ${err.message || 'Network error'}. Reverting...`);
      // Refetch authoritative state
      fetchRoadmap(true);
    } finally {
      setTaskSaving(prev => ({ ...prev, [taskId]: false }));
    }
  };

  const filteredInternships = useMemo(() => {
    if (!data?.internships) return [];
    if (activeFilter === 'APPLIED') {
      return data.internships.filter(i => ['Applied', 'Interviewing', 'Offer'].includes(i.application_status));
    }
    if (activeFilter === 'SAVED') {
      return data.internships.filter(i => !['Applied', 'Interviewing', 'Offer'].includes(i.application_status));
    }
    if (activeFilter === 'DAILY') {
      return data.internships.filter(i => i.deadline?.granularity === 'daily');
    }
    if (activeFilter === 'WEEKLY') {
      return data.internships.filter(i => i.deadline?.granularity === 'weekly' || i.deadline?.granularity === 'flexible_weekly');
    }
    if (activeFilter === 'IN_PROGRESS') {
      return data.internships.filter(i => i.metrics?.completion_percentage > 0 && i.metrics?.completion_percentage < 100);
    }
    return data.internships;
  }, [data, activeFilter]);

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Pathfinder</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Preparation Planner</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Roadmap</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Personalized learning roadmaps per saved & applied internship.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-slate-400 animate-spin">progress_activity</span>
          <span className="font-body-md text-slate-muted tracking-wide">Calibrating Personalized Roadmaps & Verified Deadlines...</span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Roadmap</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Personalized learning path per saved & applied internship.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-silver-gray rounded-sm bg-white shadow-xs">
          <span className="material-symbols-outlined text-[40px] text-signal-red">cloud_off</span>
          <p className="font-body-md text-slate-muted max-w-lg tracking-wide">{error || 'Unable to generate career roadmap.'}</p>
          <button
            onClick={() => fetchRoadmap()}
            className="px-6 py-2 border border-charcoal bg-charcoal text-white rounded-sm text-xs font-label-sm uppercase tracking-widest hover:bg-black transition-colors"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  const trackedCount = data?.tracked_internships_count || data?.internships?.length || 0;
  const appliedCount = data?.applied_count || 0;
  const savedCount = data?.saved_count || data?.saved_internships_count || 0;
  const internships = data?.internships || [];

  // Empty State: zero saved or applied internships
  if (trackedCount === 0 || internships.length === 0) {
    return (
      <div className="flex flex-col gap-8 font-sans pb-12">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Pathfinder</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Preparation Planner</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Roadmap</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Targeted skill preparation plans calibrated to your saved and applied internships.</p>
        </div>

        <Card className="flex flex-col items-center justify-center py-20 px-8 text-center border-silver-gray rounded-sm bg-white shadow-xs max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-silver-light border border-silver-gray flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[32px] text-charcoal">bookmark_add</span>
          </div>
          <h3 className="font-display-sm text-[26px] text-charcoal m-0 font-semibold mb-2">No Saved or Applied Internships Found</h3>
          <p className="font-body-md text-slate-muted max-w-md tracking-wide leading-relaxed mb-6">
            Personalized career roadmaps are generated directly from the actual requirements, missing skills, and verified closing deadlines of your saved and applied internships.
          </p>
          <Link
            to="/recommendations"
            className="inline-flex items-center gap-2 px-6 py-3 bg-charcoal text-white rounded-sm text-xs font-label-sm uppercase tracking-widest hover:bg-black transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">explore</span>
            <span>Browse Recommended Internships</span>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 font-sans pb-16">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-silver-gray pb-8">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Pathfinder</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Trajectory Planner</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Roadmap</h1>
          <p className="font-body-lg text-slate-muted tracking-wide m-0">
            Expandable preparation planner calibrated to your saved & applied internships, skill gaps, and verified deadlines.
          </p>
        </div>

        {/* Global Overview Metrics */}
        <div className="flex flex-wrap items-center gap-4 bg-silver-light p-3 rounded-sm border border-silver-gray">
          <div className="flex flex-col px-3 border-r border-silver-gray">
            <span className="font-mono text-[10px] text-slate-muted uppercase tracking-wider">TRACKED ROLES</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display-sm text-[20px] font-bold text-charcoal">{trackedCount}</span>
              <span className="text-[10px] text-slate-muted font-medium">({appliedCount} applied · {savedCount} saved)</span>
            </div>
          </div>
          <div className="flex flex-col px-3 border-r border-silver-gray">
            <span className="font-mono text-[10px] text-slate-muted uppercase tracking-wider">TOTAL TASKS</span>
            <span className="font-display-sm text-[20px] font-bold text-charcoal">{data?.total_tasks || 0}</span>
          </div>
          <div className="flex flex-col px-3">
            <span className="font-mono text-[10px] text-slate-muted uppercase tracking-wider">OVERALL PROGRESS</span>
            <div className="flex items-center gap-2">
              <span className="font-display-sm text-[20px] font-bold text-signal-red">
                {data?.overall_completion_percentage || 0}%
              </span>
              <div className="w-16 h-2 bg-silver-gray/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-signal-red transition-all duration-300"
                  style={{ width: `${data?.overall_completion_percentage || 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Update Error Toast */}
      {taskError && (
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 text-signal-red rounded-sm text-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{taskError}</span>
          </div>
          <button onClick={() => setTaskError(null)} className="text-xs uppercase font-bold underline">Dismiss</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-silver-gray pb-3">
        <button
          onClick={() => setActiveFilter('ALL')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'ALL'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          All Plans ({data?.internships?.length || 0})
        </button>
        <button
          onClick={() => setActiveFilter('APPLIED')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'APPLIED'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          Applied ({appliedCount})
        </button>
        <button
          onClick={() => setActiveFilter('SAVED')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'SAVED'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          Saved ({savedCount})
        </button>
        <button
          onClick={() => setActiveFilter('DAILY')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'DAILY'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          Daily Sprints (≤7 Days)
        </button>
        <button
          onClick={() => setActiveFilter('WEEKLY')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'WEEKLY'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          Weekly Tracks
        </button>
        <button
          onClick={() => setActiveFilter('IN_PROGRESS')}
          className={`px-4 py-2 rounded-sm text-xs font-label-sm uppercase tracking-widest transition-colors ${
            activeFilter === 'IN_PROGRESS'
              ? 'bg-charcoal text-white font-semibold'
              : 'bg-white text-slate-muted hover:text-charcoal border border-silver-gray'
          }`}
        >
          In Progress
        </button>
      </div>

      {/* Expandable Internship Roadmaps List */}
      <div className="flex flex-col gap-6">
        {filteredInternships.map(internship => {
          const isExpanded = !!expandedInternships[internship.internship_id];
          const deadline = internship.deadline || {};
          const metrics = internship.metrics || {};
          const priority = internship.priority || {};
          const milestones = internship.milestones || [];
          const applyUrl = internship.apply_url || `/internships/${internship.internship_id}`;
          const isAppliedRole = ['Applied', 'Interviewing', 'Offer'].includes(internship.application_status);

          return (
            <Card
              key={internship.internship_id}
              className="border-silver-gray rounded-sm bg-white shadow-xs overflow-hidden transition-all duration-200 hover:border-slate-400"
            >
              {/* Internship Card Header / Clickable Toggle */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                aria-controls={`roadmap-details-${internship.internship_id}`}
                onClick={() => toggleExpand(internship.internship_id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleExpand(internship.internship_id);
                  }
                }}
                className="p-6 cursor-pointer select-none border-b border-silver-gray/50 hover:bg-silver-light/40 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Title & Company */}
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-sm bg-charcoal text-white flex items-center justify-center font-display-sm text-[20px] font-bold shrink-0">
                      {internship.company.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <h2 className="font-display-sm text-[22px] font-semibold text-charcoal m-0 leading-tight">
                          {internship.title}
                        </h2>
                        <span className="text-slate-muted font-medium text-sm">@ {internship.company}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {/* Application Status Chip */}
                        {internship.application_status && (
                          <Chip variant={isAppliedRole ? 'blue' : 'neutral'}>
                            <span className="material-symbols-outlined text-[12px]">
                              {internship.application_status === 'Applied' ? 'send' : internship.application_status === 'Interviewing' ? 'record_voice_over' : internship.application_status === 'Offer' ? 'verified' : 'bookmark'}
                            </span>
                            {internship.application_status.toUpperCase()}
                          </Chip>
                        )}

                        {/* Priority Badge */}
                        <PriorityBadge level={priority.level} reason={priority.reason} />

                        {/* Granularity Chip */}
                        <Chip variant={deadline.granularity === 'daily' ? 'red' : 'neutral'}>
                          <span className="material-symbols-outlined text-[12px]">schedule</span>
                          {deadline.granularity_badge}
                        </Chip>

                        {/* Deadline Remaining Chip */}
                        <Chip variant={deadline.status === 'urgent' ? 'red' : deadline.status === 'expired' ? 'neutral' : 'amber'}>
                          <span className="material-symbols-outlined text-[12px]">event</span>
                          {deadline.time_remaining_label}
                        </Chip>

                        {/* External Apply Link (Clicking does not collapse card) */}
                        {internship.apply_url ? (
                          <a
                            href={internship.apply_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] font-label-sm uppercase tracking-wider text-slate-muted hover:text-charcoal underline ml-2"
                          >
                            <span>Application Page</span>
                            <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                          </a>
                        ) : (
                          <Link
                            to={`/internships/${internship.internship_id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] font-label-sm uppercase tracking-wider text-slate-muted hover:text-charcoal underline ml-2"
                          >
                            <span>View Details</span>
                            <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Progress & Expand Control */}
                  <div className="flex items-center gap-6 lg:justify-end shrink-0 pt-2 lg:pt-0">
                    {/* Skills Summary Stats */}
                    <div className="hidden sm:flex items-center gap-4 text-xs font-mono text-slate-muted pr-4 border-r border-silver-gray">
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-charcoal text-sm">{metrics.total_required_skills}</span>
                        <span className="text-[10px] uppercase">Required</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-signal-red text-sm">{metrics.missing_skills_count}</span>
                        <span className="text-[10px] uppercase">Missing</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-emerald-600 text-sm">{metrics.covered_skills_count}</span>
                        <span className="text-[10px] uppercase">Covered</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="flex flex-col items-end gap-1.5 w-36">
                      <div className="flex items-center justify-between w-full text-xs">
                        <span className="font-mono text-[10px] text-slate-muted uppercase">COMPLETION</span>
                        <span className="font-mono text-xs font-bold text-charcoal">{metrics.completion_percentage}%</span>
                      </div>
                      <div className="w-full h-2 bg-silver-gray/40 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            metrics.completion_percentage === 100
                              ? 'bg-emerald-600'
                              : 'bg-signal-red'
                          }`}
                          style={{ width: `${metrics.completion_percentage}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-muted">
                        {metrics.completed_tasks} of {metrics.total_tasks} tasks
                      </span>
                    </div>

                    {/* Expand/Collapse Chevron Button */}
                    <button
                      type="button"
                      aria-label={isExpanded ? "Collapse roadmap" : "Expand roadmap"}
                      className={`w-9 h-9 rounded-sm border border-silver-gray flex items-center justify-center transition-all bg-white hover:bg-silver-light ${
                        isExpanded ? 'rotate-180 bg-silver-light text-charcoal' : 'text-slate-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">expand_more</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Personalized Plan Section */}
              {isExpanded && (
                <div
                  id={`roadmap-details-${internship.internship_id}`}
                  className="p-6 lg:p-8 bg-surface-card border-t border-silver-gray/50 flex flex-col gap-8 animate-fadeIn"
                >
                  {/* Header Sub-bar: Rationale & Granularity Policy */}
                  <div className="p-4 bg-silver-light border border-silver-gray rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-[20px] text-signal-red mt-0.5">info</span>
                      <div>
                        <h4 className="font-label-sm uppercase tracking-wider text-xs font-semibold text-charcoal m-0">
                          {deadline.granularity_label}
                        </h4>
                        <p className="font-body-sm text-slate-muted m-0 mt-0.5 leading-relaxed">
                          {priority.reason}
                        </p>
                      </div>
                    </div>
                    {deadline.has_deadline && (
                      <div className="shrink-0 text-right sm:border-l sm:border-silver-gray sm:pl-4">
                        <span className="font-mono text-[10px] text-slate-muted uppercase block">DEADLINE DATE</span>
                        <span className="font-mono text-xs font-semibold text-charcoal">{deadline.deadline_formatted}</span>
                      </div>
                    )}
                  </div>

                  {/* Skills Alignment Matrix */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Covered Skills */}
                    <div className="p-4 bg-white border border-silver-gray rounded-sm flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-emerald-600">verified</span>
                        <h4 className="font-label-sm uppercase tracking-wider text-[11px] font-semibold text-charcoal m-0">
                          Covered Requirements ({internship.covered_skills.length})
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {internship.covered_skills.length > 0 ? (
                          internship.covered_skills.map((c, idx) => (
                            <span
                              key={idx}
                              title={c.evidence}
                              className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-sm text-[11px] font-medium"
                            >
                              ✓ {c.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-muted text-xs italic">No prior experience recorded for this role's skills.</span>
                        )}
                      </div>
                    </div>

                    {/* Missing Skills Target */}
                    <div className="p-4 bg-white border border-silver-gray rounded-sm flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-signal-red">target</span>
                        <h4 className="font-label-sm uppercase tracking-wider text-[11px] font-semibold text-charcoal m-0">
                          Target Skill Gaps ({internship.missing_skills.length})
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {internship.missing_skills.length > 0 ? (
                          internship.missing_skills.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-red-50 text-signal-red border border-red-200 rounded-sm text-[11px] font-medium"
                            >
                              ● {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-emerald-700 text-xs font-medium">All core requirements met! Ready for application review.</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Milestones Timeline */}
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center justify-between border-b border-silver-gray pb-2">
                      <h3 className="font-label-md uppercase tracking-widest text-xs font-semibold text-slate-muted m-0">
                        Preparation Plan Milestones
                      </h3>
                      <span className="font-mono text-[11px] text-slate-muted">
                        {milestones.length} {deadline.granularity === 'daily' ? 'Day Blocks' : 'Phases'}
                      </span>
                    </div>

                    <div className="border-l-2 border-silver-gray ml-4 space-y-8">
                      {milestones.map((milestone, mIdx) => (
                        <div key={milestone.id || mIdx} className="relative pl-8">
                          {/* Timeline node */}
                          <div
                            className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full flex items-center justify-center transition-all ${
                              milestone.completed
                                ? 'bg-charcoal text-white ring-2 ring-charcoal/20'
                                : milestone.progress_pct > 0
                                ? 'bg-signal-red text-white ring-4 ring-signal-red/20'
                                : 'bg-white border-2 border-slate-400'
                            }`}
                          >
                            {milestone.completed && (
                              <span className="material-symbols-outlined text-[10px] font-bold">check</span>
                            )}
                          </div>

                          {/* Milestone Header */}
                          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-2">
                            <div className="flex items-center gap-3 flex-wrap">
                              <h4 className="font-display-sm text-[18px] font-semibold text-charcoal m-0">
                                {milestone.title}
                              </h4>
                              <Chip variant={milestone.completed ? 'green' : 'neutral'}>
                                {milestone.timeframe}
                              </Chip>
                            </div>
                            <span className="font-mono text-xs text-slate-muted">
                              {milestone.progress_pct}% done
                            </span>
                          </div>

                          <p className="font-body-sm text-slate-muted tracking-wide leading-relaxed m-0 mb-1">
                            {milestone.objective}
                          </p>
                          {milestone.why_included && (
                            <p className="font-mono text-[11px] text-slate-500 m-0 mb-3 italic">
                              ↳ Reason: {milestone.why_included}
                            </p>
                          )}

                          {/* Tasks list with interactive checkboxes */}
                          <div className="space-y-2.5 mt-3">
                            {milestone.tasks.map((task) => {
                              const isSaving = !!taskSaving[task.id];
                              return (
                                <div
                                  key={task.id}
                                  className={`flex items-start gap-3 p-3.5 rounded-sm border transition-all ${
                                    task.completed
                                      ? 'bg-silver-light/70 border-silver-gray text-slate-muted'
                                      : 'bg-white border-silver-gray text-charcoal hover:border-slate-400'
                                  }`}
                                >
                                  {/* Accessible Checkbox */}
                                  <label className="flex items-center cursor-pointer mt-0.5 shrink-0">
                                    <input
                                      type="checkbox"
                                      checked={task.completed}
                                      disabled={isSaving}
                                      onChange={() => handleTaskToggle(internship.internship_id, task.id, task.completed)}
                                      className="sr-only"
                                    />
                                    <div
                                      className={`w-4 h-4 rounded-xs border flex items-center justify-center transition-colors ${
                                        task.completed
                                          ? 'bg-charcoal border-charcoal text-white'
                                          : 'bg-white border-slate-400 hover:border-charcoal'
                                      } ${isSaving ? 'opacity-50 cursor-wait' : ''}`}
                                    >
                                      {isSaving ? (
                                        <span className="material-symbols-outlined text-[10px] animate-spin">refresh</span>
                                      ) : task.completed ? (
                                        <span className="material-symbols-outlined text-[12px] font-bold">check</span>
                                      ) : null}
                                    </div>
                                  </label>

                                  {/* Task Content */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                                      <span className={`font-body-sm text-sm font-medium leading-snug ${
                                        task.completed ? 'line-through text-slate-400' : 'text-charcoal'
                                      }`}>
                                        {task.title}
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-muted shrink-0">
                                        {task.estimated_duration}
                                      </span>
                                    </div>
                                    <p className={`font-body-xs text-xs mt-0.5 m-0 ${
                                      task.completed ? 'text-slate-400' : 'text-slate-muted'
                                    }`}>
                                      {task.description}
                                    </p>

                                    {/* Shared Learning Task Pill (Phase 7 requirement) */}
                                    {task.is_shared && (
                                      <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-sm text-[10px] font-mono">
                                        <span className="material-symbols-outlined text-[11px]">hub</span>
                                        <span>Shared with: {task.shared_with.join(', ')}</span>
                                        <span className="text-slate-400">· Advances all shared roles</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hands-On Capstone Project Box */}
                  <div className="p-6 bg-charcoal text-white rounded-sm border border-charcoal-border flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                        <span className="font-mono text-[10px] uppercase tracking-wider text-signal-red font-semibold">
                          ROLE-ALIGNED SYNTHESIS
                        </span>
                      </div>
                      <h4 className="font-display-sm text-[20px] font-semibold text-white m-0">
                        {internship.company} Portfolio Milestone
                      </h4>
                      <p className="font-body-sm text-slate-light m-0 max-w-xl leading-relaxed">
                        Complete targeted exercises above to substantiate missing qualifications before final interview stages.
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-3">
                      {internship.apply_url ? (
                        <a
                          href={internship.apply_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 bg-signal-red text-white text-xs font-label-sm uppercase tracking-widest rounded-sm hover:bg-red-700 transition-colors inline-flex items-center gap-2"
                        >
                          <span>Apply to {internship.company}</span>
                          <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                        </a>
                      ) : (
                        <Link
                          to={`/internships/${internship.internship_id}`}
                          className="px-5 py-2.5 bg-signal-red text-white text-xs font-label-sm uppercase tracking-widest rounded-sm hover:bg-red-700 transition-colors inline-flex items-center gap-2"
                        >
                          <span>Internship Details</span>
                          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default CareerRoadmapPage;
