import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInternships } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Chip from '../components/common/Chip';

/**
 * Map a backend internship object into the shape the card UI expects.
 * This keeps the rendering code identical to the original Stitch design.
 */
function normalizeInternship(apiItem) {
  return {
    // Use the numeric DB id for routing
    id: apiItem.id,
    company: apiItem.company,
    role: apiItem.title,                              // backend calls it "title"
    location: [apiItem.location, apiItem.work_mode].filter(Boolean).join(', '),
    stipend: apiItem.stipend
      ? `\u20B9${apiItem.stipend.toLocaleString('en-IN')}/mo`
      : 'Stipend not listed',
    duration: apiItem.duration || 'Duration not specified',
    deadline: 'Apply soon',                            // placeholder until backend supports this
    description: apiItem.description || '',
    work_mode: apiItem.work_mode || '',
    required_skills: apiItem.required_skills || [],
    // Until the ML matching engine is built, treat all required_skills as "matched"
    skillsMatched: apiItem.required_skills || [],
    skillsMissing: [],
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
    if (!searchTerm.trim()) return internships;
    const term = searchTerm.toLowerCase();
    return internships.filter(i =>
      i.role.toLowerCase().includes(term) ||
      i.company.toLowerCase().includes(term) ||
      i.location.toLowerCase().includes(term) ||
      i.description.toLowerCase().includes(term) ||
      i.required_skills.some(s => s.toLowerCase().includes(term))
    );
  }, [internships, searchTerm]);

  // =====================================================================
  // RENDER
  // =====================================================================

  // ---- Loading state ----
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

  // ---- Error state ----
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

      {/* Search bar + filter button — unchanged from original Stitch design */}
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
        <Button variant="secondary" icon="filter_list">Filters</Button>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
        <Chip variant="active">Machine Learning</Chip>
        <Chip onClose={() => {}}>Bengaluru</Chip>
        <Chip onClose={() => {}}>Stipend &gt; ₹40k</Chip>
      </div>

      {/* ---- Empty state ---- */}
      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-12 gap-space-md text-center">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary">search_off</span>
          <p className="font-body-md text-text-secondary">No internships found. Try adjusting your search or filters.</p>
        </Card>
      ) : (
        /* ---- Internship cards — identical layout to original Stitch design ---- */
        <div className="flex flex-col gap-space-md">
          {filtered.map(internship => (
            <Card key={internship.id} className="hover:border-border-strong cursor-pointer transition-colors" onClick={() => navigate(`/internships/${internship.id}`)}>
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-space-md mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container">
                    {internship.company.charAt(0)}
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
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">timer</span> {internship.deadline}</span>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-border-subtle">
                {internship.skillsMatched.map(s => <Chip key={s} variant="teal">{s}</Chip>)}
                {internship.skillsMissing.map(s => <Chip key={s} variant="red">{s}</Chip>)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InternshipDiscoveryPage;