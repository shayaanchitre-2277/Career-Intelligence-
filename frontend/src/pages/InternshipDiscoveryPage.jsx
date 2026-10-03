import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { getInternships, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';

const Chip = ({ children, onClose }) => (
  <span className="inline-flex items-center gap-1 px-3 py-1 bg-surface text-text-primary rounded-full font-body-sm whitespace-nowrap border border-border-subtle">
    {children}
    {onClose && (
      <button onClick={onClose} className="hover:text-semantic-red flex items-center justify-center">
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    )}
  </span>
);

const InternshipDiscoveryPage = () => {
  const navigate = useNavigate();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Saved Internships state
  const [savedIds, setSavedIds] = useState(new Set());
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());

  // Filter states
  const [filterLocation, setFilterLocation] = useState('');
  const [filterWorkMode, setFilterWorkMode] = useState('All');
  const [filterMinStipend, setFilterMinStipend] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  // Toast state
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [data, savedData] = await Promise.all([
          getInternships(),
          getSavedInternships().catch(() => []) // gracefully handle auth/missing errors
        ]);
        
        // Map backend API keys to frontend component keys if necessary
        // API returns title, but UI expects role
        const mapped = data.map(apiItem => ({
          ...apiItem,
          role: apiItem.title,
          location: [apiItem.location, apiItem.work_mode].filter(Boolean).join(', '),
          rawLocation: apiItem.location || '',
          rawWorkMode: apiItem.work_mode || '',
          rawStipend: apiItem.stipend || 0,
          stipend: typeof apiItem.stipend === 'number'
            ? `\u20B9${apiItem.stipend.toLocaleString('en-IN')}/mo`
            : apiItem.stipend ? apiItem.stipend : 'Stipend not listed',
          duration: apiItem.duration || 'Duration not specified',
          description: apiItem.description || '',
          required_skills: apiItem.required_skills || [],
        }));
        setInternships(mapped);
        
        // Set up saved IDs
        const ids = new Set(savedData.map(s => s.internship_id));
        setSavedIds(ids);
      } catch (err) {
        setError(err.message || 'Failed to load internships');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const toggleSave = async (e, id) => {
    e.stopPropagation();
    if (isProcessingSave.has(id)) return;

    const isSaved = savedIds.has(id);

    setIsProcessingSave(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    try {
      if (isSaved) {
        await unsaveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        showToast("Internship unsaved", "success");
      } else {
        await saveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
        showToast("Internship saved successfully", "success");
      }
    } catch (err) {
      console.error("Failed to save/unsave internship:", err);
      showToast("Could not update saved internship", "error");
    } finally {
      setIsProcessingSave(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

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
      <div className="flex flex-wrap gap-space-md mb-2">
        <div className="relative flex-1 min-w-[200px]">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-tertiary">search</span>
          <input 
            type="text" 
            placeholder="Search roles, companies, or skills..." 
            className="w-full pl-10 pr-4 py-2 border border-border-subtle rounded-xl bg-surface-card focus:outline-none focus:border-primary-container"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-space-md flex-shrink-0">
          <Button
            variant={showFilters ? "primary" : "secondary"}
            icon="filter_list"
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters
          </Button>
          <Button
            variant="secondary"
            icon="bookmark"
            onClick={() => navigate('/saved-internships')}
          >
            Saved Internships
          </Button>
        </div>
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
                    <p className="font-body-sm text-text-secondary">{internship.company} &bull; {internship.location}</p>
                  </div>
                </div>
                <button 
                  className={`p-2 rounded-full hover:bg-surface-container transition-colors ${savedIds.has(internship.id) ? 'text-primary' : 'text-text-tertiary'}`}
                  onClick={(e) => toggleSave(e, internship.id)}
                  disabled={isProcessingSave.has(internship.id)}
                  title={savedIds.has(internship.id) ? "Unsave Internship" : "Save Internship"}
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {savedIds.has(internship.id) ? 'bookmark' : 'bookmark_border'}
                  </span>
                </button>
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

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 flex items-center gap-2 bg-surface border border-border-subtle shadow-lg px-4 py-3 rounded-xl z-50 transition-opacity">
          {toastType === 'success' && <span className="material-symbols-outlined text-semantic-green">check_circle</span>}
          {toastType === 'info' && <span className="material-symbols-outlined text-primary">info</span>}
          {toastType === 'error' && <span className="material-symbols-outlined text-semantic-red">error</span>}
          <span className="font-body-md text-text-primary">{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

export default InternshipDiscoveryPage;
