import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import AutocompleteInput, { HighlightMatch } from '../components/common/AutocompleteInput';
import { getInternships, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';

const Chip = ({ children, onClose }) => (
  <span className="inline-flex items-center gap-2 px-3 py-1 bg-silver-light text-charcoal rounded-sm font-label-sm uppercase tracking-widest text-[10px] border border-silver-gray whitespace-nowrap font-medium">
    {children}
    {onClose && (
      <button onClick={onClose} className="hover:text-signal-red flex items-center justify-center transition-colors">
        <span className="material-symbols-outlined text-[14px]">close</span>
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

  const loadData = async () => {
    setLoading(true);
    setError(null);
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
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load internships');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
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

  // Hoist static suggestions to the top level to adhere strictly to React hook rules
  const staticSuggestions = useMemo(() => {
    const suggestionsMap = new Map();
    internships.forEach((item) => {
      if (item.role && !suggestionsMap.has(`role-${item.role}`)) {
        suggestionsMap.set(`role-${item.role}`, {
          id: `role-${item.role}`,
          label: item.role,
          badge: 'Role',
          category: 'Role',
        });
      }
      if (item.company && !suggestionsMap.has(`company-${item.company}`)) {
        suggestionsMap.set(`company-${item.company}`, {
          id: `company-${item.company}`,
          label: item.company,
          badge: 'Company',
          category: 'Company',
        });
      }
      if (Array.isArray(item.required_skills)) {
        item.required_skills.forEach((skill) => {
          if (skill && !suggestionsMap.has(`skill-${skill}`)) {
            suggestionsMap.set(`skill-${skill}`, {
              id: `skill-${skill}`,
              label: skill,
              badge: 'Skill',
              category: 'Skill',
            });
          }
        });
      }
    });
    return Array.from(suggestionsMap.values());
  }, [internships]);

  // =====================================================================
  // RENDER
  // =====================================================================

  return (
    <div className="flex flex-col gap-8 font-sans pb-12">
      <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
          <span>Search</span>
          <span>/</span>
          <span className="text-charcoal font-medium">Market Exploration</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Internship Discovery</h1>
        <p className="font-body-lg text-slate-muted tracking-wide">Explore roles matching your AI-analyzed skill profile.</p>
      </div>

      {/* Search bar + filter button */}
      <div className="flex flex-wrap gap-4 mb-2">
        <div className="relative flex-1 min-w-[300px]">
          <AutocompleteInput
            placeholder="Search roles, companies, or skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            staticSuggestions={staticSuggestions}
            icon="search"
            minChars={1}
            inputClassName="py-3 pl-12 pr-4 bg-white text-base border-silver-gray text-charcoal"
          />
        </div>
        <div className="flex flex-wrap gap-3 flex-shrink-0">
          <Button
            variant={showFilters ? "primary" : "secondary"}
            onClick={() => setShowFilters(!showFilters)}
            className="uppercase tracking-widest text-xs py-3 px-6 h-full flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">filter_list</span>
            Filters
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/saved-internships')}
            className="uppercase tracking-widest text-xs py-3 px-6 h-full flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] text-signal-red">bookmark</span>
            Saved
          </Button>
        </div>
      </div>

      {/* Filter Controls Panel */}
      {showFilters && (
        <Card className="mb-4 p-6 bg-white border-silver-gray rounded-sm shadow-xs">
          <div className="flex flex-wrap gap-6">
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <AutocompleteInput
                label="Location"
                placeholder="e.g. Bengaluru"
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                staticSuggestions={useMemo(() => {
                  const locs = new Set();
                  internships.forEach((i) => {
                    if (i.rawLocation) locs.add(i.rawLocation);
                  });
                  return Array.from(locs).sort();
                }, [internships])}
                minChars={1}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <label className="font-label-sm uppercase tracking-widest text-slate-muted text-xs font-medium">Work Mode</label>
              <select 
                className="w-full px-4 py-2.5 border border-silver-gray rounded-sm bg-white focus:outline-none focus:border-charcoal font-body-sm transition-colors text-charcoal"
                value={filterWorkMode}
                onChange={e => setFilterWorkMode(e.target.value)}
              >
                <option value="All">All Modes</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <label className="font-label-sm uppercase tracking-widest text-slate-muted text-xs font-medium">Minimum Stipend</label>
              <select 
                className="w-full px-4 py-2.5 border border-silver-gray rounded-sm bg-white focus:outline-none focus:border-charcoal font-body-sm transition-colors text-charcoal"
                value={filterMinStipend}
                onChange={e => setFilterMinStipend(Number(e.target.value))}
              >
                <option value={0}>Any Amount</option>
                <option value={20000}>₹20,000/mo</option>
                <option value={40000}>₹40,000/mo</option>
                <option value={60000}>₹60,000/mo</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* Active Filter Chips */}
      {(filterLocation || filterWorkMode !== 'All' || filterMinStipend > 0) && (
        <div className="flex flex-wrap gap-3 mb-6 border-b border-border-subtle pb-6">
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

      {/* ---- Results Area: Loading / Error / Empty / Content ---- */}
      {loading ? (
        <div className="flex flex-col gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-8 rounded-sm border border-border-strong bg-surface animate-pulse flex flex-col gap-6">
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-6">
                  <div className="w-14 h-14 rounded-sm bg-surface-container-low border border-border-strong flex-shrink-0" />
                  <div className="flex flex-col gap-2">
                    <div className="w-64 h-6 bg-surface-container-low rounded-sm" />
                    <div className="w-40 h-4 bg-surface-container-low rounded-sm" />
                  </div>
                </div>
                <div className="w-8 h-8 rounded-sm bg-surface-container-low" />
              </div>
              <div className="flex flex-wrap gap-8">
                <div className="w-32 h-4 bg-surface-container-low rounded-sm" />
                <div className="w-28 h-4 bg-surface-container-low rounded-sm" />
                <div className="w-24 h-4 bg-surface-container-low rounded-sm" />
              </div>
              <div className="pt-6 border-t border-border-subtle flex gap-2">
                <div className="w-20 h-6 bg-surface-container-low rounded-sm" />
                <div className="w-24 h-6 bg-surface-container-low rounded-sm" />
                <div className="w-16 h-6 bg-surface-container-low rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm mt-4">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={() => loadData()} className="mt-2 uppercase tracking-widest text-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Retry Loading Internships
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-border-strong rounded-sm mt-4">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary">search_off</span>
          <p className="font-body-lg text-text-secondary tracking-wide">No internships found. Try adjusting your search or filters.</p>
        </Card>
      ) : (
        /* ---- Internship cards ---- */
        <div className="flex flex-col gap-6">
          {filtered.map(internship => (
            <Card key={internship.id} className="hover:border-slate-muted cursor-pointer transition-colors p-8 rounded-sm border-silver-gray bg-white shadow-xs group" onClick={() => navigate(`/internships/${internship.id}`)}>
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-6 mb-6">
                  <div className="w-14 h-14 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center font-display-sm text-[24px] text-charcoal font-bold flex-shrink-0">
                    {internship.company ? internship.company.charAt(0).toUpperCase() : ''}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <h3 className="font-display-sm text-[24px] text-charcoal leading-tight m-0 font-semibold">{internship.role}</h3>
                      <span className="text-silver-gray font-label-lg">/</span>
                      <p className="font-label-lg text-slate-muted tracking-wide m-0">{internship.company}</p>
                    </div>
                  </div>
                </div>
                <button 
                  className={`p-2 rounded-sm border border-transparent transition-colors ${savedIds.has(internship.id) ? 'text-signal-red hover:border-silver-gray' : 'text-slate-muted hover:text-charcoal hover:border-silver-gray'}`}
                  onClick={(e) => toggleSave(e, internship.id)}
                  disabled={isProcessingSave.has(internship.id)}
                  title={savedIds.has(internship.id) ? "Unsave Internship" : "Save Internship"}
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {savedIds.has(internship.id) ? 'bookmark' : 'bookmark_border'}
                  </span>
                </button>
              </div>
              
              <div className="flex flex-wrap gap-x-8 gap-y-3 mb-8 font-body-sm text-slate-muted tracking-wide">
                <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">location_on</span> {internship.location}</span>
                <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">payments</span> {internship.stipend}</span>
                <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">schedule</span> {internship.duration}</span>
                {internship.deadline && (
                  <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">timer</span> {internship.deadline}</span>
                )}
              </div>

              <div className="flex flex-col gap-3 pt-6 border-t border-silver-gray">
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-mono">Required Skills</span>
                <div className="flex flex-wrap gap-2">
                  {internship.required_skills.map(s => <Chip key={s}>{s}</Chip>)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-8 right-8 flex items-center gap-3 bg-charcoal text-white shadow-md px-6 py-4 rounded-sm z-50 transition-opacity border border-charcoal-border">
          {toastType === 'success' && <span className="material-symbols-outlined text-white">check_circle</span>}
          {toastType === 'info' && <span className="material-symbols-outlined text-silver-text-dark">info</span>}
          {toastType === 'error' && <span className="material-symbols-outlined text-signal-red">error</span>}
          <span className="font-label-md uppercase tracking-widest text-xs font-medium">{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

export default InternshipDiscoveryPage;
