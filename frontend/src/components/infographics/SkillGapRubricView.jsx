import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { getSavedInternshipsRubric } from '../../services/api';

/**
 * 6-Axis Polar Radar Chart for the Skill Gap Rubric
 * Layout is engineered with dedicated label anchors and ample margin
 * so domain names, gap counts, and percentages never overlap or clip.
 */
function RubricRadarChart({ axesData }) {
  // SVG canvas and geometry
  const width = 540;
  const height = 380;
  const cx = 270;
  const cy = 185;
  const radius = 95;
  const total = axesData.length || 6;

  // Concentric background rings (25%, 50%, 75%, 100%)
  const rings = [25, 50, 75, 100].map(level => {
    const pts = [];
    for (let i = 0; i < total; i++) {
      const angle = (i * 2 * Math.PI) / total - Math.PI / 2;
      const r = (level / 100) * radius;
      pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
    }
    return { level, points: pts.join(' ') };
  });

  const studentCoords = [];
  const targetCoords = [];
  const vertices = [];

  // Exact positions calculated for non-overlapping labels
  // Indices: 0: Top, 1: Top-Right, 2: Bottom-Right, 3: Bottom, 4: Bottom-Left, 5: Top-Left
  axesData.forEach((axis, i) => {
    const angle = (i * 2 * Math.PI) / total - Math.PI / 2;
    const sScore = Math.max(12, Math.min(100, axis.studentScore));
    const tScore = Math.max(20, Math.min(100, axis.targetScore));

    const rStudent = (sScore / 100) * radius;
    const rTarget = (tScore / 100) * radius;

    const sx = cx + rStudent * Math.cos(angle);
    const sy = cy + rStudent * Math.sin(angle);
    studentCoords.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);

    const tx = cx + rTarget * Math.cos(angle);
    const ty = cy + rTarget * Math.sin(angle);
    targetCoords.push(`${tx.toFixed(1)},${ty.toFixed(1)}`);

    const ox = cx + radius * Math.cos(angle);
    const oy = cy + radius * Math.sin(angle);

    // Outer spoke tick
    const tickX = cx + (radius + 6) * Math.cos(angle);
    const tickY = cy + (radius + 6) * Math.sin(angle);

    // Dedicated label coordinates per axis to guarantee zero collision
    let lx = cx;
    let lyTitle = cy;
    let lyStatus = cy;
    let anchor = 'middle';

    if (i === 0) {
      // Top: Frontend / UI
      lx = cx;
      lyTitle = cy - radius - 26; // 64
      lyStatus = cy - radius - 10; // 80
      anchor = 'middle';
    } else if (i === 1) {
      // Top-Right: Backend / APIs
      lx = 368;
      lyTitle = 130;
      lyStatus = 146;
      anchor = 'start';
    } else if (i === 2) {
      // Bottom-Right: Data & Storage
      lx = 368;
      lyTitle = 226;
      lyStatus = 242;
      anchor = 'start';
    } else if (i === 3) {
      // Bottom: Cloud & DevOps
      lx = cx;
      lyTitle = cy + radius + 22; // 302
      lyStatus = cy + radius + 38; // 318
      anchor = 'middle';
    } else if (i === 4) {
      // Bottom-Left: System Architecture
      lx = 172;
      lyTitle = 226;
      lyStatus = 242;
      anchor = 'end';
    } else if (i === 5) {
      // Top-Left: Algorithms / DSA
      lx = 172;
      lyTitle = 130;
      lyStatus = 146;
      anchor = 'end';
    }

    vertices.push({
      angle,
      ox,
      oy,
      sx,
      sy,
      tx,
      ty,
      tickX,
      tickY,
      lx,
      lyTitle,
      lyStatus,
      anchor,
      label: axis.label,
      studentScore: axis.studentScore,
      targetScore: axis.targetScore,
      requiredCount: axis.requiredCount,
      coveredCount: axis.coveredCount,
      gapCount: axis.gapCount,
      status: axis.status,
      statusLabel: axis.statusLabel,
      isUnevidenced: axis.isUnevidenced,
      isUnassessed: axis.isUnassessed,
    });
  });

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-full max-w-[520px] aspect-[540/380] flex items-center justify-center">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full select-none"
          role="img"
          aria-label="6-Axis Polar Skill Radar comparing student inventory against saved internship requirements"
        >
          {/* Concentric Grid Rings */}
          {rings.map(r => (
            <polygon
              key={r.level}
              points={r.points}
              fill="none"
              stroke="currentColor"
              strokeWidth={r.level === 100 ? "1.5" : "1"}
              className={r.level === 100 ? "text-white/20" : "text-white/10"}
              strokeDasharray={r.level === 100 ? "none" : "3,3"}
            />
          ))}

          {/* Radial Axis Lines and Outer Ticks */}
          {vertices.map((v, i) => (
            <g key={`spoke-${i}`}>
              <line
                x1={cx}
                y1={cy}
                x2={v.ox}
                y2={v.oy}
                stroke="currentColor"
                strokeWidth="1"
                className="text-white/15"
              />
              <line
                x1={v.ox}
                y1={v.oy}
                x2={v.tickX}
                y2={v.tickY}
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-white/30"
              />
            </g>
          ))}

          {/* Saved Internships Combined Requirement Target (Dashed Silver Polygon) */}
          <polygon
            points={targetCoords.join(' ')}
            fill="rgba(255, 255, 255, 0.05)"
            stroke="rgba(255, 255, 255, 0.5)"
            strokeWidth="1.5"
            strokeDasharray="4,4"
          />

          {/* Student Covered Inventory Polygon (Filled Signal Red) */}
          <polygon
            points={studentCoords.join(' ')}
            fill="rgba(242, 29, 47, 0.22)"
            stroke="#F21D2F"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="transition-all duration-700 ease-out"
          />

          {/* Vertex Marker Points */}
          {vertices.map((v, i) => (
            <g key={`vertex-${i}`}>
              <circle
                cx={v.sx}
                cy={v.sy}
                r="4.5"
                className="fill-charcoal-dark stroke-signal-red stroke-2"
              />
              <circle
                cx={v.sx}
                cy={v.sy}
                r="2"
                className="fill-signal-red"
              />
            </g>
          ))}

          {/* Non-Overlapping Axis Labels and Status Annotations */}
          {vertices.map((v, i) => (
            <g key={`label-${i}`}>
              {/* Category Title */}
              <text
                x={v.lx}
                y={v.lyTitle}
                textAnchor={v.anchor}
                dominantBaseline="middle"
                className="fill-white font-label-md text-[11px] uppercase tracking-wider font-semibold"
              >
                {v.label}
              </text>
              {/* Grounded Status & Gap Count */}
              <text
                x={v.lx}
                y={v.lyStatus}
                textAnchor={v.anchor}
                dominantBaseline="middle"
                className={`font-mono text-[10px] uppercase tracking-wider font-medium ${
                  v.isUnevidenced
                    ? 'fill-signal-red'
                    : v.isUnassessed
                    ? 'fill-slate-400'
                    : 'fill-emerald-400'
                }`}
              >
                {v.statusLabel}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Radar Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 mt-2 pt-3 border-t border-white/10 w-full text-xs font-label-sm uppercase tracking-widest text-silver-text-dark">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-0.5 border-t-2 border-dashed border-white/60 inline-block" />
          <span className="text-white font-medium">Saved Internships Demand</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-2 bg-signal-red/30 border border-signal-red rounded-xs inline-block" />
          <span className="text-signal-red font-semibold">Your Covered Inventory</span>
        </div>
      </div>
    </div>
  );
}

export default function SkillGapRubricView() {
  const navigate = useNavigate();
  const [rubricData, setRubricData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterDomain, setFilterDomain] = useState('all');

  const fetchRubric = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSavedInternshipsRubric();
      setRubricData(data);
    } catch (err) {
      console.error('Failed to load saved internships rubric:', err);
      setError(err.message || 'Unable to load your Skill Gap Rubric.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRubric();
    const handleUpdate = () => {
      fetchRubric();
    };
    window.addEventListener('career_intelligence:data_updated', handleUpdate);
    return () => {
      window.removeEventListener('career_intelligence:data_updated', handleUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-8 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-white rounded-sm border border-silver-gray" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 h-96 bg-charcoal rounded-sm border border-charcoal-border" />
          <div className="lg:col-span-2 h-96 bg-charcoal rounded-sm border border-charcoal-border" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-12 border-red-500/30 bg-white text-charcoal rounded-sm flex flex-col items-center justify-center text-center gap-4 shadow-xs">
        <span className="material-symbols-outlined text-[48px] text-signal-red">error</span>
        <h2 className="font-display-sm text-[24px] text-charcoal font-semibold m-0">Failed to Load Rubric</h2>
        <p className="font-body-md text-slate-muted max-w-md">{error}</p>
        <Button variant="secondary" onClick={fetchRubric} className="mt-2 bg-silver-light border-silver-gray text-charcoal">
          Retry Analysis
        </Button>
      </Card>
    );
  }

  const metrics = rubricData?.metrics || {};
  const savedCount = metrics.saved_internships_count || 0;
  const usableCount = metrics.usable_internships_count || 0;
  const totalSkills = metrics.total_distinct_skills || 0;
  const coveragePct = metrics.coverage_percentage || 0;
  const missingSkills = rubricData?.missing_skills || [];
  const coveredSkills = rubricData?.covered_skills || [];
  const primaryGap = rubricData?.primary_gap;
  const radarAxes = rubricData?.radar_axes || [];
  const savedInternships = rubricData?.saved_internships || [];

  // Empty State: No saved internships
  if (savedCount === 0) {
    return (
      <Card className="p-12 md:p-16 border-silver-gray rounded-sm bg-white text-charcoal shadow-xs flex flex-col items-center justify-center text-center gap-5">
        <div className="w-16 h-16 rounded-full bg-silver-light border border-silver-gray flex items-center justify-center text-charcoal">
          <span className="material-symbols-outlined text-[32px]">bookmark_border</span>
        </div>
        <div className="flex flex-col gap-2 max-w-md">
          <h2 className="font-display-sm text-[26px] text-charcoal font-semibold m-0">
            No Saved Internships Yet
          </h2>
          <p className="font-body-md text-slate-muted">
            Save internships from Recommendations to generate your personalized Skill Gap Rubric.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate('/recommendations')}
          className="mt-2 bg-signal-red hover:bg-signal-red-hover text-white border-0"
        >
          Explore Recommended Internships
        </Button>
      </Card>
    );
  }

  // Filter skills by selected domain
  const filteredMissing = filterDomain === 'all'
    ? missingSkills
    : missingSkills.filter(s => s.domain_key === filterDomain);

  const filteredCovered = filterDomain === 'all'
    ? coveredSkills
    : coveredSkills.filter(s => s.domain_key === filterDomain);

  return (
    <div className="flex flex-col gap-10 text-charcoal">
      {/* Top Description & Scope Banner (Light Theme) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-4 rounded-sm border border-silver-gray shadow-xs">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-signal-red text-[24px]">analytics</span>
          <div>
            <div className="font-label-md text-xs font-semibold text-charcoal uppercase tracking-wider">
              Internship-Driven Cohort Benchmark
            </div>
            <div className="font-body-sm text-slate-muted text-xs">
              Derived strictly from {savedCount} saved {savedCount === 1 ? 'internship' : 'internships'} across your profile.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 self-end md:self-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchRubric}
            className="flex items-center gap-1.5 text-xs font-mono bg-silver-light hover:bg-silver-gray border-silver-gray text-charcoal"
          >
            <span className="material-symbols-outlined text-[16px]">sync</span>
            Recalculate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/recommendations')}
            className="text-xs bg-silver-light hover:bg-silver-gray border-silver-gray text-charcoal"
          >
            Manage Saved
          </Button>
        </div>
      </div>

      {/* Usability Alert if some internships lack structured/detectable skills */}
      {metrics.unusable_internships_count > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm flex items-start gap-3 text-amber-900 text-xs shadow-xs">
          <span className="material-symbols-outlined text-amber-600 text-[20px] shrink-0">info</span>
          <div>
            <span className="font-semibold text-amber-950">Partial Requirements Availability:</span>{' '}
            {metrics.unusable_internships_count} of {savedCount} saved internships contain no structured requirements or detectable keywords in their job descriptions. To uphold data integrity, no benchmark requirements were fabricated for those positions.
          </div>
        </div>
      )}

      {/* 4 Summary Metric Cards (Restored to Light Theme) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Saved Evaluated */}
        <Card className="p-5 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="font-label-sm uppercase tracking-widest text-[11px] font-medium">Saved Evaluated</span>
            <span className="material-symbols-outlined text-[20px] text-slate-muted">bookmark</span>
          </div>
          <div className="my-2">
            <div className="font-display-md text-[32px] font-bold text-charcoal tracking-tight">
              {savedCount}
            </div>
            <div className="text-[11px] font-mono text-slate-muted">
              {usableCount} with usable skills
            </div>
          </div>
          <div className="text-[10px] uppercase font-mono text-slate-muted font-medium border-t border-silver-gray pt-2">
            Target Opportunity Set
          </div>
        </Card>

        {/* Metric 2: Distinct Skills */}
        <Card className="p-5 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="font-label-sm uppercase tracking-widest text-[11px] font-medium">Distinct Skills</span>
            <span className="material-symbols-outlined text-[20px] text-slate-muted">checklist</span>
          </div>
          <div className="my-2">
            <div className="font-display-md text-[32px] font-bold text-charcoal tracking-tight">
              {totalSkills}
            </div>
            <div className="text-[11px] font-mono text-slate-muted">
              Normalized & deduplicated
            </div>
          </div>
          <div className="text-[10px] uppercase font-mono text-slate-muted font-medium border-t border-silver-gray pt-2">
            Unique Market Requirements
          </div>
        </Card>

        {/* Metric 3: Coverage Rate */}
        <Card className="p-5 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="font-label-sm uppercase tracking-widest text-[11px] font-medium">Coverage Rate</span>
            <span className="material-symbols-outlined text-[20px] text-signal-red">pie_chart</span>
          </div>
          <div className="my-2">
            <div className="font-display-md text-[32px] font-bold text-signal-red tracking-tight">
              {coveragePct}%
            </div>
            <div className="text-[11px] font-mono text-slate-muted">
              {metrics.covered_skills_count || 0} of {totalSkills} skills covered
            </div>
          </div>
          <div className="text-[10px] uppercase font-mono text-slate-muted font-medium border-t border-silver-gray pt-2">
            Distinct Skills Covered / Total
          </div>
        </Card>

        {/* Metric 4: Total Missing Gaps */}
        <Card className="p-5 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="font-label-sm uppercase tracking-widest text-[11px] font-medium">Total Missing Gaps</span>
            <span className="material-symbols-outlined text-[20px] text-slate-muted">warning</span>
          </div>
          <div className="my-2">
            <div className="font-display-md text-[32px] font-bold text-charcoal tracking-tight">
              {missingSkills.length}
            </div>
            <div className="text-[11px] font-mono text-slate-muted">
              Ranked by demand frequency
            </div>
          </div>
          <div className="text-[10px] uppercase font-mono text-slate-muted font-medium border-t border-silver-gray pt-2">
            Uncovered Requirements
          </div>
        </Card>
      </div>

      {/* Formula Documentation Card (Restored to Light Theme) */}
      <div className="px-5 py-3 bg-silver-light border border-silver-gray rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-charcoal gap-2 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-charcoal uppercase tracking-wider">Formula:</span>
          <span className="text-slate-muted">Coverage = (Distinct Covered Skills [{metrics.covered_skills_count || 0}] / Total Distinct Identified Skills [{totalSkills}]) × 100</span>
        </div>
        <div className="text-[11px] font-mono text-slate-muted">
          Self-reported & project skills verified strictly by evidence tags
        </div>
      </div>

      {/* Main Analysis Section: Radar Chart (Dark) + Primary Gap (Light) + Missing & Covered (Dark) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: 1. Six-Axis Polar Skill Radar (DARK SECTION) */}
        <Card className="lg:col-span-5 p-6 md:p-8 border-charcoal-border bg-charcoal text-white rounded-sm shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <h2 className="font-display-sm text-[18px] text-white font-semibold m-0">
                6-Axis Skill Radar
              </h2>
              <p className="font-body-sm text-[12px] text-silver-text-dark m-0">
                Personalized domain coverage vs saved internships demand
              </p>
            </div>
            <span className="material-symbols-outlined text-silver-text-dark text-[20px]">radar</span>
          </div>

          <RubricRadarChart axesData={radarAxes} />

          {/* Domain Breakdown Badges inside Dark Radar Card */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full mt-6 pt-4 border-t border-white/10">
            {radarAxes.map(axis => (
              <div
                key={axis.key}
                onClick={() => setFilterDomain(filterDomain === axis.key ? 'all' : axis.key)}
                className={`p-2 rounded-xs border text-left cursor-pointer transition-all ${
                  filterDomain === axis.key
                    ? 'border-signal-red bg-signal-red/20 text-white'
                    : 'border-white/10 bg-white/5 hover:border-white/30 text-white'
                }`}
              >
                <div className="text-[10px] font-label-sm uppercase font-semibold text-white truncate">
                  {axis.label}
                </div>
                <div className="text-[10px] font-mono text-silver-text-dark">
                  {axis.coveredCount}/{axis.requiredCount} covered
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Right Column: Primary Gap Highlight (Light) + Category Filters (Light) + Missing & Covered Skills (Dark) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Primary Gap Spotlight Card (Restored to Light Theme) */}
          {primaryGap ? (
            <Card className="p-6 border-l-4 border-l-signal-red border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                  <span className="text-[11px] font-mono uppercase tracking-widest text-signal-red font-semibold">
                    Primary High-Priority Gap
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-xs bg-silver-light border border-silver-gray text-charcoal text-[10px] font-mono uppercase font-semibold">
                  {primaryGap.domain_label}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="font-display-md text-[28px] text-charcoal font-bold m-0 tracking-tight">
                    {primaryGap.name}
                  </h3>
                  <p className="font-body-sm text-slate-muted text-xs mt-1 mb-0">
                    Demanded by <span className="font-semibold text-charcoal">{primaryGap.demand_count}</span> of your {savedCount} saved internships ({primaryGap.demand_percentage}% demand rate).
                  </p>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 bg-red-subtle text-signal-red font-mono font-semibold text-xs rounded-xs border border-red-muted-border">
                      Top Target Gap
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-muted">
                    Companies: {primaryGap.internship_companies.slice(0, 2).join(', ')}{primaryGap.internship_companies.length > 2 ? '...' : ''}
                  </span>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="p-6 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex items-center gap-4">
              <span className="material-symbols-outlined text-emerald-600 text-[32px]">verified</span>
              <div>
                <h3 className="font-display-sm text-[18px] text-charcoal font-semibold m-0">
                  Full Skill Requirement Coverage
                </h3>
                <p className="font-body-sm text-slate-muted text-xs m-0">
                  You possess all distinct technical skills identified across your current saved internships.
                </p>
              </div>
            </Card>
          )}

          {/* Skill Category Filters & Category Count Tabs (Restored to Light Theme) */}
          <div className="flex items-center justify-between border-b border-silver-gray pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase tracking-widest text-slate-muted mr-1">Filter:</span>
              <button
                onClick={() => setFilterDomain('all')}
                className={`px-2.5 py-1 text-xs font-mono rounded-xs transition-colors ${
                  filterDomain === 'all'
                    ? 'bg-signal-red text-white font-medium border border-signal-red shadow-xs'
                    : 'bg-white border border-silver-gray text-charcoal hover:bg-silver-light hover:border-charcoal/30'
                }`}
              >
                All Domains ({missingSkills.length + coveredSkills.length})
              </button>
              {radarAxes.map(a => (
                <button
                  key={a.key}
                  onClick={() => setFilterDomain(a.key)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-xs transition-colors ${
                    filterDomain === a.key
                      ? 'bg-signal-red text-white font-medium border border-signal-red shadow-xs'
                      : 'bg-white border border-silver-gray text-charcoal hover:bg-silver-light hover:border-charcoal/30'
                  }`}
                >
                  {a.label} ({a.requiredCount})
                </button>
              ))}
            </div>
          </div>

          {/* 2. Missing Skills Section (DARK SECTION) */}
          <Card className="p-6 border-charcoal-border bg-charcoal text-white rounded-sm shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-signal-red text-[18px]">cancel</span>
                <h4 className="font-display-sm text-[16px] text-white font-semibold m-0">
                  Missing Skills ({filteredMissing.length})
                </h4>
              </div>
              <span className="text-[11px] font-mono text-silver-text-dark">
                Ranked by demand frequency
              </span>
            </div>

            {filteredMissing.length === 0 ? (
              <div className="py-6 text-center text-silver-text-dark text-xs font-mono">
                No missing skills in this domain category.
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-white/10">
                {filteredMissing.map(skill => (
                  <div key={skill.name} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{skill.name}</span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-charcoal-surface text-silver-text-dark rounded-xs border border-charcoal-border">
                          {skill.domain_label}
                        </span>
                        {skill.is_mandatory && (
                          <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-signal-red/20 text-signal-red rounded-xs border border-signal-red/30 font-semibold">
                            Mandatory
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-silver-text-dark">
                        Required by {skill.demand_count} saved {skill.demand_count === 1 ? 'internship' : 'internships'} ({skill.internship_companies.join(', ')})
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-semibold text-signal-red">
                        {skill.demand_percentage}% Demand
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 3. Covered Skills Section (DARK SECTION) */}
          <Card className="p-6 border-charcoal-border bg-charcoal text-white rounded-sm shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400 text-[18px]">check_circle</span>
                <h4 className="font-display-sm text-[16px] text-white font-semibold m-0">
                  Covered Skills ({filteredCovered.length})
                </h4>
              </div>
              <span className="text-[11px] font-mono text-silver-text-dark">
                Verified against student inventory
              </span>
            </div>

            {filteredCovered.length === 0 ? (
              <div className="py-6 text-center text-silver-text-dark text-xs font-mono">
                No covered skills in this domain category.
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-white/10">
                {filteredCovered.map(skill => (
                  <div key={skill.name} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{skill.name}</span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-charcoal-surface text-silver-text-dark rounded-xs border border-charcoal-border">
                          {skill.domain_label}
                        </span>
                        {skill.evidence && skill.evidence.map(ev => (
                          <span
                            key={ev}
                            className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-emerald-950/60 text-emerald-300 rounded-xs border border-emerald-500/30"
                          >
                            {ev}
                          </span>
                        ))}
                      </div>
                      <div className="text-[11px] text-silver-text-dark">
                        Demanded by {skill.demand_count} saved {skill.demand_count === 1 ? 'internship' : 'internships'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-medium text-emerald-400">
                        Covered
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Saved Internships Requirements Drilldown (Restored to Light Theme) */}
      <Card className="p-6 md:p-8 border-silver-gray bg-white text-charcoal rounded-sm shadow-xs flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-silver-gray pb-4">
          <div>
            <h3 className="font-display-sm text-[18px] text-charcoal font-semibold m-0">
              Saved Internships Requirements Drilldown
            </h3>
            <p className="font-body-sm text-[12px] text-slate-muted m-0">
              Detailed audit of required skills and your coverage per saved opportunity
            </p>
          </div>
          <span className="material-symbols-outlined text-slate-muted text-[22px]">list_alt</span>
        </div>

        <div className="flex flex-col divide-y divide-silver-gray">
          {savedInternships.map(internship => (
            <div key={internship.id} className="py-5 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div>
                  <span className="font-semibold text-charcoal text-base">{internship.title}</span>
                  <span className="text-slate-muted text-sm ml-2">· {internship.company}</span>
                </div>
                <div className="text-xs font-mono text-slate-muted">
                  {internship.location || 'Remote'} {internship.work_mode ? `(${internship.work_mode})` : ''}
                </div>
              </div>

              {!internship.has_usable_requirements ? (
                <div className="p-3 bg-silver-light border border-silver-gray rounded-xs text-xs text-slate-muted">
                  No structured requirements or detectable keywords in description.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {internship.skills.map(skill => (
                    <span
                      key={skill.name}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-xs font-mono border ${
                        skill.is_covered
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-subtle text-signal-red border-red-muted-border font-medium'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {skill.is_covered ? 'check' : 'close'}
                      </span>
                      <span>{skill.name}</span>
                      {skill.is_mandatory && (
                        <span className="text-[9px] uppercase tracking-wider text-slate-500 ml-0.5 font-medium">
                          (Req)
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
