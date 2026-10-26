import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../components/common/Card';
import Chip from '../components/common/Chip';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import SkillGapRubricView from '../components/infographics/SkillGapRubricView';
import { getInternships, getApplications } from '../services/api';

/**
 * Safely parses a verified posting date string from an internship record.
 * To maintain strict data integrity:
 * - Only genuine source-verified `posted_at` timestamps are accepted.
 * - Database insertion timestamps (created_at, updated_at) are NEVER used as fallbacks.
 * - Missing or malformed dates safely return null.
 * - UTC date formatting (YYYY-MM-DD) prevents local browser timezone off-by-one errors.
 */
export function extractVerifiedPostingDate(internship) {
  if (!internship) return null;

  const candidate = internship.posted_at;
  if (!candidate || typeof candidate !== 'string') return null;

  const parsed = new Date(candidate);
  if (isNaN(parsed.getTime())) return null;

  // Format to standard YYYY-MM-DD in UTC
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Safely extracts a verified application deadline.
 * Never infers or synthesizes deadlines from posting dates.
 */
export function extractVerifiedDeadline(internship) {
  if (!internship) return null;
  const candidate = internship.deadline || internship.application_deadline || internship.closing_date;
  if (!candidate || typeof candidate !== 'string') return null;

  const parsed = new Date(candidate);
  if (isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Format YYYY-MM-DD for accessible aria-label and tooltips using UTC.
 */
export function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

/**
 * Format ISO datetime string for inspector item card.
 */
export function formatPostingDateTime(isoStr) {
  if (!isoStr) return 'Not available';
  const date = new Date(isoStr);
  if (isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }) + ' (UTC)';
}

const RecruitingVelocityPage = () => {
  const [internships, setInternships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('6m'); // '3m' | '6m' | '12m'
  const [selectedDay, setSelectedDay] = useState(null);
  const [tooltipState, setTooltipState] = useState({ visible: false, x: 0, y: 0, day: null });

  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') === 'rubric' ? 'rubric' : 'velocity';

  const handleTabChange = (tab) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (tab === 'rubric') {
        next.set('tab', 'rubric');
      } else {
        next.delete('tab');
      }
      return next;
    }, { replace: false });
  };

  const containerRef = useRef(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [internshipsData, appsData] = await Promise.all([
        getInternships().catch(() => []),
        getApplications().catch(() => [])
      ]);
      setInternships(Array.isArray(internshipsData) ? internshipsData : []);
      setApplications(Array.isArray(appsData) ? appsData : []);
    } catch (err) {
      console.error('Error loading recruiting velocity data:', err);
      setError('Unable to retrieve internship records from the database. Please verify backend availability.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Time range configuration: weeks and display labels
  const rangeConfig = useMemo(() => {
    switch (timeRange) {
      case '3m':
        return { weeks: 13, label: '3 Months' };
      case '6m':
        return { weeks: 26, label: '6 Months' };
      case '12m':
      default:
        return { weeks: 52, label: '12 Months' };
    }
  }, [timeRange]);

  // Exact deterministic UTC date bounds for calendar grid and metric calculations
  const dateRangeBounds = useMemo(() => {
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayKey = `${todayUTC.getUTCFullYear()}-${String(todayUTC.getUTCMonth() + 1).padStart(2, '0')}-${String(todayUTC.getUTCDate()).padStart(2, '0')}`;

    // End on Saturday of the current week in UTC to keep week columns uniform
    const endDate = new Date(todayUTC);
    const dayOfWeek = endDate.getUTCDay(); // 0 is Sunday, 6 is Saturday
    endDate.setUTCDate(endDate.getUTCDate() + (6 - dayOfWeek));

    // Calculate start date by subtracting total weeks
    const totalWeeks = rangeConfig.weeks;
    const startDate = new Date(endDate);
    startDate.setUTCDate(startDate.getUTCDate() - (totalWeeks * 7 - 1));
    const startKey = `${startDate.getUTCFullYear()}-${String(startDate.getUTCMonth() + 1).padStart(2, '0')}-${String(startDate.getUTCDate()).padStart(2, '0')}`;

    return {
      todayUTC,
      todayKey,
      startDate,
      startKey,
      endDate,
      totalWeeks
    };
  }, [rangeConfig]);

  // Aggregate verified posting activity and deadlines from raw data
  const {
    postingActivityMap,
    totalEvaluated,
    validPostingCount,
    unverifiedCount,
    upcomingDeadlines,
    postingsInPeriod
  } = useMemo(() => {
    const map = new Map();
    let validCount = 0;
    let inPeriod = 0;

    const { startKey, todayKey } = dateRangeBounds;
    const deadlinesList = [];

    internships.forEach((item) => {
      // 1. Check verified posting date
      const postingDateStr = extractVerifiedPostingDate(item);
      if (postingDateStr) {
        validCount++;
        const currentList = map.get(postingDateStr) || [];
        currentList.push(item);
        map.set(postingDateStr, currentList);

        // Inclusive check against the exact startKey and todayKey
        if (postingDateStr >= startKey && postingDateStr <= todayKey) {
          inPeriod++;
        }
      }

      // 2. Check verified deadline (if explicitly provided in feed)
      const deadlineDate = extractVerifiedDeadline(item);
      if (deadlineDate && deadlineDate >= new Date()) {
        const diffDays = Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24));
        deadlinesList.push({
          ...item,
          deadlineDate,
          daysLeft: diffDays
        });
      }
    });

    // Also inspect user applications for explicit future interview or deadline activity
    applications.forEach((app) => {
      if (app.interview_date) {
        const ivDate = new Date(app.interview_date);
        if (!isNaN(ivDate.getTime()) && ivDate >= new Date()) {
          const diffDays = Math.ceil((ivDate - new Date()) / (1000 * 60 * 60 * 24));
          deadlinesList.push({
            id: `app-${app.id}`,
            title: `${app.internship?.title || 'Application'} (Interview)`,
            company: app.internship?.company || 'Company',
            deadlineDate: ivDate,
            daysLeft: diffDays,
            isInterview: true
          });
        }
      }
    });

    deadlinesList.sort((a, b) => a.deadlineDate - b.deadlineDate);

    return {
      postingActivityMap: map,
      totalEvaluated: internships.length,
      validPostingCount: validCount,
      unverifiedCount: internships.length - validCount,
      upcomingDeadlines: deadlinesList,
      postingsInPeriod: inPeriod
    };
  }, [internships, applications, dateRangeBounds]);

  // Dynamic, range-aware cell sizing to maximize readability across 3m, 6m, and 12m
  const cellDimensions = useMemo(() => {
    switch (timeRange) {
      case '3m':
        return {
          cell: 'w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14',
          colWidth: 'w-8 sm:w-10 md:w-12 lg:w-14',
          weekdayPadding: 'pl-8 sm:pl-10',
          gap: 'gap-1.5 sm:gap-2',
          showCounts: true
        };
      case '6m':
        return {
          cell: 'w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-9 lg:h-9',
          colWidth: 'w-6 sm:w-7 md:w-8 lg:w-9',
          weekdayPadding: 'pl-8 sm:pl-9',
          gap: 'gap-1 sm:gap-1.5',
          showCounts: false
        };
      case '12m':
      default:
        return {
          cell: 'w-4 h-4 sm:w-5 sm:h-5 md:w-5 md:h-5 lg:w-6 lg:h-6',
          colWidth: 'w-4 sm:w-5 md:w-5 lg:w-6',
          weekdayPadding: 'pl-7 sm:pl-8',
          gap: 'gap-0.5 sm:gap-1',
          showCounts: false
        };
    }
  }, [timeRange]);

  // Build the calendar matrix (weeks as columns, 7 days per week) using deterministic UTC coordinates
  const calendarWeeks = useMemo(() => {
    const { todayKey, startDate, totalWeeks } = dateRangeBounds;

    const weeks = [];
    const curr = new Date(startDate);

    for (let w = 0; w < totalWeeks; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const year = curr.getUTCFullYear();
        const month = String(curr.getUTCMonth() + 1).padStart(2, '0');
        const day = String(curr.getUTCDate()).padStart(2, '0');
        const dateKey = `${year}-${month}-${day}`;

        const isFuture = dateKey > todayKey;
        const postings = isFuture ? [] : postingActivityMap.get(dateKey) || [];
        const count = postings.length;

        // Intensity level: 0 to 4 based on indexed volume
        let level = 0;
        if (count >= 4) level = 4;
        else if (count === 3) level = 3;
        else if (count === 2) level = 2;
        else if (count === 1) level = 1;

        days.push({
          dateStr: dateKey,
          monthLabel: curr.getUTCDate() <= 7 ? curr.toLocaleString('en-US', { timeZone: 'UTC', month: 'short' }) : null,
          isFuture,
          count,
          level,
          postings
        });

        curr.setUTCDate(curr.getUTCDate() + 1);
      }
      weeks.push(days);
    }

    return weeks;
  }, [dateRangeBounds, postingActivityMap]);

  // Color classes for intensity levels
  const getCellClasses = (day, isSelected) => {
    if (day.isFuture) {
      return 'bg-silver-light/40 border-dashed border-silver-gray/30 opacity-40 cursor-not-allowed';
    }

    const base = 'transition-all duration-150 rounded-xs border focus:outline-none focus:ring-2 focus:ring-signal-red cursor-pointer flex items-center justify-center';
    const selectedRing = isSelected ? 'ring-2 ring-signal-red ring-offset-1 scale-105 z-10' : '';

    switch (day.level) {
      case 4:
        return `${base} bg-signal-red border-red-700 shadow-xs hover:brightness-110 ${selectedRing}`;
      case 3:
        return `${base} bg-red-400 border-red-500 hover:brightness-105 ${selectedRing}`;
      case 2:
        return `${base} bg-red-200 border-red-300 hover:border-red-400 ${selectedRing}`;
      case 1:
        return `${base} bg-red-100 border-red-200 hover:border-red-300 ${selectedRing}`;
      case 0:
      default:
        return `${base} bg-silver-light border-silver-gray/60 hover:border-slate-muted ${selectedRing}`;
    }
  };

  const handleCellClick = (day) => {
    if (day.isFuture) return;
    setSelectedDay(selectedDay?.dateStr === day.dateStr ? null : day);
  };

  const handleCloseInspector = () => {
    const cellId = selectedDay ? `heatmap-cell-${selectedDay.dateStr}` : null;
    setSelectedDay(null);
    if (cellId) {
      setTimeout(() => {
        document.getElementById(cellId)?.focus();
      }, 0);
    }
  };

  const handleCellKeyDown = (e, day) => {
    if (day.isFuture) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCellClick(day);
    }
  };

  // Close inspector on Escape key and return focus to the selected cell
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && selectedDay) {
        handleCloseInspector();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDay]);

  const handleMouseEnter = (e, day) => {
    if (day.isFuture) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipState({
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
      day
    });
  };

  const handleMouseLeave = () => {
    setTooltipState((prev) => ({ ...prev, visible: false }));
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-10 font-sans pb-16 animate-pulse">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="h-4 w-36 bg-silver-gray rounded" />
          <div className="h-10 w-80 bg-silver-gray rounded mt-1" />
          <div className="h-5 w-96 bg-silver-gray rounded mt-1" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-sm border border-silver-gray" />
          ))}
        </div>
        <div className="h-80 bg-white rounded-sm border border-silver-gray" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-6 font-sans pb-16">
        <Card className="p-12 border-red-200 bg-red-subtle/50 rounded-sm flex flex-col items-center justify-center text-center gap-4">
          <span className="material-symbols-outlined text-[48px] text-signal-red">error</span>
          <h2 className="font-display-sm text-[24px] text-charcoal font-semibold m-0">Failed to Load Infographic</h2>
          <p className="font-body-md text-slate-muted max-w-md">{error}</p>
          <Button variant="secondary" onClick={fetchData} className="mt-2">
            Retry Connection
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10 font-sans pb-16" ref={containerRef}>
      {/* Header with Breadcrumb and Truthful Scope Label */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-silver-gray pb-8">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted">
            <span>Infographics</span>
            <span>/</span>
            <span className="text-signal-red font-mono font-semibold">
              {currentTab === 'rubric' ? 'Rubric Intelligence' : 'Velocity Intelligence'}
            </span>
          </div>
          <h1 className="font-display-lg text-[36px] lg:text-[40px] text-charcoal leading-tight m-0 font-semibold tracking-tight">
            {currentTab === 'rubric' ? 'Skill Gap Rubric' : 'Recruiting Velocity Heatmap'}
          </h1>
          <p className="font-body-md text-slate-muted tracking-wide max-w-2xl">
            {currentTab === 'rubric'
              ? 'Personalized technical requirement differential grounded strictly in your saved internships, comparing employer demand against your recorded skill inventory.'
              : 'Temporal calendar distribution of original posting dates for currently indexed internships. Reflects catalog activity rather than exhaustive market-wide hiring.'}
          </p>
        </div>

        {/* Time-range controls with exact UTC boundary caption (Only on velocity tab) */}
        {currentTab === 'velocity' && (
          <div className="flex flex-col items-start sm:items-end gap-1.5 self-start sm:self-auto">
            <div className="flex items-center gap-1.5 bg-silver-light p-1 rounded-sm border border-silver-gray">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-muted px-2 font-medium">Range</span>
              {[
                { id: '3m', label: '3 Months' },
                { id: '6m', label: '6 Months' },
                { id: '12m', label: '12 Months' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setTimeRange(tab.id);
                    setSelectedDay(null);
                  }}
                  className={`px-3 py-1.5 rounded-xs text-xs font-mono font-medium transition-all ${
                    timeRange === tab.id
                      ? 'bg-charcoal text-white shadow-xs'
                      : 'text-slate-muted hover:text-charcoal hover:bg-white/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-slate-muted">
              {formatDateLabel(dateRangeBounds.startKey)} – {formatDateLabel(dateRangeBounds.todayKey)} (UTC, inclusive)
            </span>
          </div>
        )}
      </div>

      {/* Internal Toggle Navigation matching GitHub / Codeforces Intelligence */}
      <div className="flex gap-8 border-b border-silver-gray">
        <button
          onClick={() => handleTabChange('velocity')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${
            currentTab === 'velocity'
              ? 'border-signal-red text-charcoal font-semibold'
              : 'border-transparent text-slate-muted hover:text-charcoal'
          }`}
        >
          Recruiting Velocity
        </button>
        <button
          onClick={() => handleTabChange('rubric')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${
            currentTab === 'rubric'
              ? 'border-signal-red text-charcoal font-semibold'
              : 'border-transparent text-slate-muted hover:text-charcoal'
          }`}
        >
          Skill Gap Rubric
        </button>
      </div>

      {currentTab === 'rubric' ? (
        <SkillGapRubricView />
      ) : (
        <>
          {/* Summary Telemetry Metrics: High-contrast, clean cards with guaranteed visibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Metric 1: Total Listings Indexed */}
            <Card className="p-6 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-medium">
                  Listings Indexed
                </span>
                <span className="material-symbols-outlined text-[18px] text-slate-muted">database</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-display-lg text-[42px] text-charcoal font-bold leading-none font-mono">
                  {loading ? '—' : totalEvaluated}
                </span>
                <span className="text-[11px] text-slate-muted font-body-sm tracking-wide">
                  Active catalog records evaluated
                </span>
              </div>
            </Card>


        {/* Metric 2: Verified Posting Timestamps */}
        <Card className="p-6 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Verified Posting Dates</span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-emerald-600">verified</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display-lg text-[42px] text-charcoal font-bold leading-none font-mono">
              {loading ? '—' : validPostingCount}
            </span>
            <span className="text-[11px] text-slate-muted font-body-sm tracking-wide">
              {validPostingCount === 0 ? 'No verified dates parsed' : 'Genuine source timestamps verified'}
            </span>
          </div>
        </Card>

        {/* Metric 3: Activity in Selected Period */}
        <Card className="p-6 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-medium">
              <span className="w-2 h-2 rounded-full bg-signal-red" />
              <span>Posted in Window</span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-signal-red">speed</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display-lg text-[42px] text-signal-red font-bold leading-none font-mono">
              {loading ? '—' : postingsInPeriod}
            </span>
            <span className="text-[11px] text-slate-muted font-body-sm tracking-wide">
              {formatDateLabel(dateRangeBounds.startKey)} – {formatDateLabel(dateRangeBounds.todayKey)}
            </span>
          </div>
        </Card>

        {/* Metric 4: Unverified / Pending Dates */}
        <Card className="p-6 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-medium">
              Unverified Dates
            </span>
            <span className="material-symbols-outlined text-[18px] text-slate-muted">help_outline</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display-lg text-[42px] text-charcoal font-bold leading-none font-mono">
              {loading ? '—' : unverifiedCount}
            </span>
            <span className="text-[11px] text-slate-muted font-body-sm tracking-wide">
              Omitted from heatmap (unmatched or seed)
            </span>
          </div>
        </Card>
      </div>

      {/* Data Integrity & Source Audit Notice */}
      <div className="p-5 rounded-sm border border-silver-gray bg-white shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-sm bg-charcoal text-signal-red flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-[20px]">policy</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-label-md text-charcoal font-semibold text-sm">
                Data Integrity & Truthful Timestamp Audit
              </span>
              <span className="px-1.5 py-0.5 rounded-xs text-[10px] font-mono uppercase bg-red-subtle border border-red-muted-border text-signal-red font-medium">
                Verified ATS Only
              </span>
            </div>
            <p className="font-body-sm text-slate-muted text-xs leading-relaxed max-w-3xl m-0">
              The catalog contains <strong>{totalEvaluated} active internship listings</strong>. In accordance with strict data integrity standards, database insertion timestamps (<code className="font-mono text-[11px] bg-silver-light px-1 py-0.5 rounded">created_at</code>) are intentionally excluded from calendar metrics. Only verified source timestamps (<code className="font-mono text-[11px] bg-silver-light px-1 py-0.5 rounded">posted_at</code>) are mapped. The <strong>{unverifiedCount} records without verified source timestamps</strong> (historical unmatched listings and seed records) remain omitted from the calendar rather than fabricating synthetic dates.
            </p>
          </div>
        </div>
        <div className="flex-shrink-0 self-end sm:self-center">
          <Badge variant="neutral" className="font-mono text-[11px]">
            {validPostingCount} of {totalEvaluated} Verified
          </Badge>
        </div>
      </div>

      {/* Main Heatmap Visualization Card */}
      <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-silver-gray pb-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-signal-red" />
              <h3 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">
                Posting Cadence ({timeRange.toUpperCase()})
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-muted">
              • {formatDateLabel(dateRangeBounds.startKey)} to {formatDateLabel(dateRangeBounds.todayKey)} (UTC, inclusive)
            </span>
          </div>
          <div className="text-xs text-slate-muted font-mono">
            Click or navigate with keyboard to inspect any calendar interval
          </div>
        </div>

        {/* Heatmap Grid Wrapper with horizontal scroll */}
        <div className="overflow-x-auto pb-4">
          <div className="inline-block min-w-full">
            {/* Month Labels Header */}
            <div className={`flex ${cellDimensions.gap} ${cellDimensions.weekdayPadding} mb-2`}>
              {calendarWeeks.map((week, wIndex) => {
                const firstDayWithMonth = week.find((d) => d.monthLabel);
                return (
                  <div key={wIndex} className={`${cellDimensions.colWidth} text-left flex-shrink-0`}>
                    {firstDayWithMonth && (
                      <span className="font-mono text-[10px] sm:text-[11px] text-slate-muted font-semibold uppercase tracking-wider block">
                        {firstDayWithMonth.monthLabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Grid with Weekday Labels on Left */}
            <div className="flex items-start">
              {/* Day-of-week labels */}
              <div className={`flex flex-col ${cellDimensions.gap} pr-2 select-none text-[10px] sm:text-[11px] font-mono text-slate-muted`}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd, i) => (
                  <span key={i} className={`flex items-center justify-end ${cellDimensions.cell}`}>
                    {wd}
                  </span>
                ))}
              </div>

              {/* Columns of weeks */}
              <div
                className={`flex ${cellDimensions.gap}`}
                role="grid"
                aria-label="Internship Posting Activity Calendar Heatmap"
              >
                {calendarWeeks.map((week, wIndex) => (
                  <div key={wIndex} className={`flex flex-col ${cellDimensions.gap} ${cellDimensions.colWidth} flex-shrink-0`} role="row">
                    {week.map((day) => {
                      const isSelected = selectedDay?.dateStr === day.dateStr;
                      return (
                        <button
                          key={day.dateStr}
                          id={`heatmap-cell-${day.dateStr}`}
                          type="button"
                          role="gridcell"
                          tabIndex={day.isFuture ? -1 : 0}
                          aria-label={`${formatDateLabel(day.dateStr)}: ${day.count} postings`}
                          aria-selected={isSelected}
                          disabled={day.isFuture}
                          onClick={() => handleCellClick(day)}
                          onKeyDown={(e) => handleCellKeyDown(e, day)}
                          onMouseEnter={(e) => handleMouseEnter(e, day)}
                          onMouseLeave={handleMouseLeave}
                          className={`${cellDimensions.cell} ${getCellClasses(day, isSelected)}`}
                        >
                          {cellDimensions.showCounts && day.count > 0 && (
                            <span className={`text-[10px] sm:text-xs font-mono font-bold select-none ${day.level >= 3 ? 'text-white' : 'text-charcoal'}`}>
                              {day.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Legend & Controls Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-silver-gray">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs font-mono text-slate-muted">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-charcoal">Intensity Scale:</span>
                  <span className="text-[10px] ml-1">0</span>
                  <span className="w-3.5 h-3.5 rounded-xs bg-silver-light border border-silver-gray/60" title="0 listings" />
                  <span className="text-[10px]">1</span>
                  <span className="w-3.5 h-3.5 rounded-xs bg-red-100 border border-red-200" title="1 listing" />
                  <span className="text-[10px]">2</span>
                  <span className="w-3.5 h-3.5 rounded-xs bg-red-200 border border-red-300" title="2 listings" />
                  <span className="text-[10px]">3</span>
                  <span className="w-3.5 h-3.5 rounded-xs bg-red-400 border border-red-500" title="3 listings" />
                  <span className="text-[10px]">4+</span>
                  <span className="w-3.5 h-3.5 rounded-xs bg-signal-red border border-red-700" title="4+ listings" />
                </div>
                <span className="text-[11px] text-slate-muted hidden md:inline">• Level 0 (0), Level 1 (1), Level 2 (2), Level 3 (3), Level 4 (4+ postings)</span>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono text-slate-muted">
                <span>Selected: <strong className="text-charcoal font-semibold">{selectedDay ? formatDateLabel(selectedDay.dateStr) : 'None'}</strong></span>
                {selectedDay && (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-signal-red hover:underline text-xs"
                  >
                    Clear selection
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Date Details Inspector */}
        {selectedDay && (
          <div
            className="mt-4 p-6 rounded-sm bg-silver-light border border-silver-gray flex flex-col gap-4 animate-fade-in"
            role="region"
            aria-label={`Inspection details for ${formatDateLabel(selectedDay.dateStr)}`}
          >
            <div className="flex items-center justify-between border-b border-silver-gray pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-signal-red">calendar_today</span>
                <h4 className="font-display-sm text-[18px] text-charcoal m-0 font-semibold">
                  {formatDateLabel(selectedDay.dateStr)}
                </h4>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={selectedDay.count > 0 ? 'red' : 'neutral'} className="font-mono">
                  {selectedDay.count} {selectedDay.count === 1 ? 'Posting' : 'Postings'}
                </Badge>
                <button
                  type="button"
                  onClick={handleCloseInspector}
                  aria-label="Close date inspector"
                  title="Close inspector (Esc)"
                  className="w-7 h-7 flex items-center justify-center rounded-xs text-slate-muted hover:text-charcoal hover:bg-silver-gray/50 transition-colors focus:outline-none focus:ring-1 focus:ring-signal-red cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            {selectedDay.count === 0 ? (
              <div className="py-4 text-center text-slate-muted font-body-sm">
                No verified job postings recorded on this calendar date in the database.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedDay.postings.map((job, idx) => (
                  <div
                    key={job.id || idx}
                    className="p-4 bg-white rounded-sm border border-silver-gray flex flex-col gap-2.5 justify-between shadow-2xs"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-label-md text-charcoal font-semibold text-sm leading-snug">
                          {job.title}
                        </span>
                        <Chip variant="neutral" size="sm">{job.work_mode || 'Role'}</Chip>
                      </div>
                      <span className="font-body-sm text-slate-muted text-xs">
                        {job.company} • {job.location}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-muted">
                        <span className="material-symbols-outlined text-[13px] text-signal-red">schedule</span>
                        <span>Original Posting: {formatPostingDateTime(job.posted_at)}</span>
                      </div>
                      {job.required_skills && job.required_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {job.required_skills.slice(0, 3).map((sk, sIdx) => (
                            <span key={sIdx} className="text-[10px] font-mono px-1.5 py-0.5 rounded-xs bg-silver-light text-charcoal">
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {job.apply_url && (
                      <div className="pt-2 border-t border-silver-gray">
                        <a
                          href={job.apply_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-signal-red hover:underline font-medium"
                        >
                          <span>View Original Posting</span>
                          <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Floating Hover Tooltip */}
      {tooltipState.visible && tooltipState.day && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full px-3 py-1.5 bg-charcoal text-white text-xs font-mono rounded-xs shadow-md border border-charcoal-border whitespace-nowrap"
          style={{ left: `${tooltipState.x}px`, top: `${tooltipState.y}px` }}
        >
          <div className="font-medium text-white">{formatDateLabel(tooltipState.day.dateStr)}</div>
          <div className="text-signal-red text-[11px]">
            {tooltipState.day.count} {tooltipState.day.count === 1 ? 'posting' : 'postings'}
          </div>
        </div>
      )}

      {/* Separate Section: Application Deadlines Insight */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-signal-red">alarm</span>
            <h3 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">
              Upcoming Application Deadlines
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-muted">
            Independent of posting cadence
          </span>
        </div>

        <Card className="p-6 border-silver-gray rounded-sm bg-white shadow-xs">
          {upcomingDeadlines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <div className="w-12 h-12 rounded-full bg-silver-light flex items-center justify-center text-slate-muted">
                <span className="material-symbols-outlined text-[28px]">event_busy</span>
              </div>
              <p className="font-display-sm text-[18px] text-charcoal font-semibold m-0">
                No verified application deadline available
              </p>
              <p className="font-body-md text-slate-muted text-xs max-w-md tracking-wide m-0">
                Source ATS providers (Lever) do not publish explicit expiration deadlines for these listings. Postings remain open until closed by employers. In accordance with data integrity rules, application deadlines are never inferred from posting dates.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingDeadlines.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-4 rounded-sm border border-silver-gray bg-silver-light flex flex-col gap-3 justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-label-md text-charcoal font-semibold text-sm line-clamp-1">
                        {item.title}
                      </span>
                      <Badge variant="red" className="font-mono text-[10px]">
                        {item.daysLeft}d left
                      </Badge>
                    </div>
                    <span className="font-body-sm text-slate-muted text-xs">
                      {item.company}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-silver-gray text-xs font-mono text-slate-muted">
                    <span>Deadline:</span>
                    <span className="text-charcoal font-semibold">
                      {item.deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
        </>
      )}
    </div>
  );
};

export default RecruitingVelocityPage;
