import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInternships } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Chip from '../components/common/Chip';

/**
 * Map a backend internship object into the shape the card UI expects.
 */
function normalizeInternship(apiItem) {
  return {
    id: apiItem.id,
    company: apiItem.company,
    role: apiItem.title,
    location: [apiItem.location, apiItem.work_mode].filter(Boolean).join(', '),
    rawLocation: apiItem.location || '',
    rawWorkMode: apiItem.work_mode || '',
    rawStipend: apiItem.stipend || 0,
    stipend: apiItem.stipend
      ? `\u20B9${apiItem.stipend.toLocaleString('en-IN')}/mo`
      : 'Stipend not listed',
    duration: apiItem.duration || 'Duration not specified',
    deadline: apiItem.deadline,
    description: apiItem.description || '',
    work_mode: apiItem.work_mode || '',
    required_skills: apiItem.required_skills || [],
  };
}

const InternshipDiscoveryPage = () => {
  const navigate = useNavigate();

  // ---- API state ----
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---- Filter state ----
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterLocation, setFilterLocation] = useState('');
  const [filterWorkMode, setFilterWorkMode] = useState('All');
  const [filterMinStipend, setFilterMinStipend] = useState(0);

  // ---- Fetch internships from FastAPI on mount ----
  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const data = await getInternships();
        if (!cancelled) {
          setInternships(data.map(normalizeInternship));
        }
      } catch (err) {
        if (!cancelled) {
          setError('Unable to load internships. Please make sure the backend server is running.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, []);

  // ---- Client-side search / filter ----
  const filtered = useMemo(() => {
    let result = internships;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(i =>
        i.role.toLowerCase().includes(term) ||
        i.company.toLowerCase().includes(term) ||
        i.location.toLowerCase().includes(term) ||
        i.description.toLowerCase().includes(term) ||
        i.required_skills.some(s => s.toLowerCase().includes(term))
      );
    }

    if (filterLocation.trim()) {
      const loc = filterLocation.toLowerCase();
      result = result.filter(i => i.rawLocation.toLowerCase().includes(loc));
    }

    if (filterWorkMode !== 'All') {
      result = result.filter(i => i.rawWorkMode.toLowerCase() === filterWorkMode.toLowerCase());
    }

    if (filterMinStipend > 0) {
      result = result.filter(i => i.rawStipend >= filterMinStipend);
    }

    return result;
  }, [internships, searchTerm, filterLocation, filterWorkMode, filterMinStipend]);

  // =====================================================================
  // RENDER
  // =====================================================================

  if (loading) {
    return (
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline-lg text-text-primary">Internship Discovery</h1>
          <p className="font-body-md text-text-secondary">Explore roles matching your AI-analyzed skill profile.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-16 gap-space-md">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary">Loading internships...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline-lg text-text-primary">Internship Discovery</h1>
          <p className="font-body-md text-text-secondary">Explore roles matching your AI-analyzed skill profile.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-12 gap-space-md text-center">
          <span className="material-symbols-outlined text-[32px] text-semantic-red">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-md">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2">
        <h1 className="font-headline-lg text-text-primary">Internship Discovery</h1>
        <p className="font-body-md text-text-secondary">Explore roles matching your AI-analyzed skill profile.</p>
      </div>

      {/* Search bar + filter button */}
      <div className="flex gap-space-md mb-2">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-tertiary">search</span>
          <input 
            type="text" 
            placeholder="Search roles, companies, or skills..." 
            className="w-full pl-10 pr-4 py-2 border border-border-subtle rounded-xl bg-surface-card focus:outline-none focus:border-primary-container"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <Button 
          variant={showFilters ? "primary" : "secondary"} 
          icon="filter_list" 
          onClick={() => setShowFilters(!showFilters)}
        >
          Filters
        </Button>
      </div>

      {/* Filter Controls Panel */}
      {showFilters && (
        <Card className="mb-2 p-4 bg-surface-card">
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <label className="font-label-sm uppercase text-text-tertiary">Location</label>
              <input 
                type="text" 
                placeholder="e.g. Bengaluru" 
                className="w-full px-3 py-1.5 border border-border-subtle rounded-lg bg-surface focus:outline-none focus:border-primary"
                value={filterLocation}
                onChange={e => setFilterLocation(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <label className="font-label-sm uppercase text-text-tertiary">Work Mode</label>
              <select 
                className="w-full px-3 py-1.5 border border-border-subtle rounded-lg bg-surface focus:outline-none focus:border-primary"
                value={filterWorkMode}
                onChange={e => setFilterWorkMode(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <label className="font-label-sm uppercase text-text-tertiary">Min Stipend</label>
              <select 
                className="w-full px-3 py-1.5 border border-border-subtle rounded-lg bg-surface focus:outline-none focus:border-primary"
                value={filterMinStipend}
                onChange={e => setFilterMinStipend(Number(e.target.value))}
              >
                <option value={0}>Any</option>
                <option value={20000}>₹20k/mo</option>
                <option value={40000}>₹40k/mo</option>
                <option value={60000}>₹60k/mo</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* Active Filter Chips */}
      {(filterLocation || filterWorkMode !== 'All' || filterMinStipend > 0) && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          {filterLocation && (
            <Chip onClose={() => setFilterLocation('')}>Location: {filterLocation}</Chip>
          )}
          {filterWorkMode !== 'All' && (
            <Chip onClose={() => setFilterWorkMode('All')}>Mode: {filterWorkMode}</Chip>
          )}
          {filterMinStipend > 0 && (
            <Chip onClose={() => setFilterMinStipend(0)}>Stipend &ge; ₹{filterMinStipend/1000}k</Chip>
          )}
        </div>
      )}

      {/* ---- Empty state ---- */}
      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-12 gap-space-md text-center">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary">search_off</span>
          <p className="font-body-md text-text-secondary">No internships found. Try adjusting your search or filters.</p>
        </Card>
      ) : (
        /* ---- Internship cards ---- */
        <div className="flex flex-col gap-space-md">
          {filtered.map(internship => (
            <Card key={internship.id} className="hover:border-border-strong cursor-pointer transition-colors" onClick={() => navigate(`/internships/${internship.id}`)}>
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-space-md mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container">
                    {internship.company ? internship.company.charAt(0) : ''}
                  </div>
                  <div>
                    <h3 className="font-title-md text-text-primary">{internship.role}</h3>
                    <p className="font-body-sm text-text-secondary">{internship.company} • {internship.location}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4 font-body-sm text-text-secondary">
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">payments</span> {internship.stipend}</span>
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">schedule</span> {internship.duration}</span>
                {internship.deadline && (
                  <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">timer</span> {internship.deadline}</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-border-subtle">
                {internship.required_skills.map(s => <Chip key={s}>{s}</Chip>)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InternshipDiscoveryPage;