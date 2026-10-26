import React, { useState, useEffect } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';
import TextInput from '../forms/TextInput';
import { getCodeforcesProfile, updateCodeforcesHandle, addCodeforcesSkills } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-silver-light text-charcoal border border-silver-gray font-medium",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
      {children}
    </span>
  );
};

const CodeforcesIntelligence = () => {
  const { appUser, refreshProfile } = useAuth();
  const [handle, setHandle] = useState(appUser?.codeforces_handle || '');
  const [cfData, setCfData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(null); // { status: 'verifying' | 'valid' | 'invalid', data: null, error: null }
  const [error, setError] = useState('');

  // State for detected technologies
  const [selectedTechs, setSelectedTechs] = useState(new Set());
  const [isAddingSkills, setIsAddingSkills] = useState(false);
  const [addSkillMsg, setAddSkillMsg] = useState('');

  const studentId = appUser?.student_id || appUser?.id;

  // Sync handle whenever appUser updates
  useEffect(() => {
    if (appUser?.codeforces_handle && !handle) {
      setHandle(appUser.codeforces_handle);
    }
  }, [appUser?.codeforces_handle]);

  const fetchProfile = async () => {
    if (!studentId) return;
    setIsLoading(true);
    setError('');
    setAddSkillMsg('');
    try {
      const response = await getCodeforcesProfile(studentId);
      if (response.configured) {
        const resolvedHandle = response.handle || response.data?.handle || appUser?.codeforces_handle;
        if (resolvedHandle) {
          setHandle(resolvedHandle);
        }

        if (response.data) {
          setCfData(response.data);
          if (response.data.problem_tags) {
            const allTechs = new Set(response.data.problem_tags);
            setSelectedTechs(allTechs);
          }
        } else if (resolvedHandle) {
          setCfData({
            handle: resolvedHandle,
            rating: null,
            rank: "Connected",
            contests_count: 0,
            recent_submissions_count: 0,
            problem_tags: [],
            is_offline: true,
          });
        }

        if (response.error) {
          setError(response.error);
        }
      } else if (appUser?.codeforces_handle) {
        const fallbackHandle = appUser.codeforces_handle;
        setHandle(fallbackHandle);
        setCfData({
          handle: fallbackHandle,
          rating: null,
          rank: "Connected",
          contests_count: 0,
          recent_submissions_count: 0,
          problem_tags: [],
        });
      }
    } catch (err) {
      setError(err.message || "Failed to fetch Codeforces data");
      if (appUser?.codeforces_handle) {
        setHandle(appUser.codeforces_handle);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) {
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, [studentId]);

  // Debounced verification against Codeforces user.info API
  useEffect(() => {
    const trimmed = handle.trim();
    if (!trimmed || trimmed.length < 3) {
      setVerificationStatus(null);
      return;
    }

    // If matches already configured handle, show valid immediately
    if (cfData?.handle && cfData.handle.toLowerCase() === trimmed.toLowerCase()) {
      setVerificationStatus({
        status: 'valid',
        data: {
          handle: cfData.handle,
          rating: cfData.rating,
          rank: cfData.rank,
        },
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setVerificationStatus({ status: 'verifying' });
      try {
        const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (controller.signal.aborted) return;

        if (json.status === 'OK' && Array.isArray(json.result) && json.result.length > 0) {
          const user = json.result[0];
          setVerificationStatus({
            status: 'valid',
            data: {
              handle: user.handle,
              rating: user.rating || 0,
              rank: user.rank || 'unrated',
              avatar: user.titlePhoto,
            },
          });
        } else {
          setVerificationStatus({
            status: 'invalid',
            error: json.comment || 'Handle not found on Codeforces',
          });
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setVerificationStatus({
            status: 'error',
            error: 'Could not reach Codeforces API',
          });
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [handle, cfData?.handle]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!handle.trim() || !studentId) return;

    setIsSaving(true);
    setError('');
    try {
      await updateCodeforcesHandle(studentId, handle.trim());
      setIsEditing(false);
      await fetchProfile();
      if (refreshProfile) {
        await refreshProfile();
      }
    } catch (err) {
      setError(err.message || "Failed to save handle");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTech = (tech) => {
    const newSelected = new Set(selectedTechs);
    if (newSelected.has(tech)) {
      newSelected.delete(tech);
    } else {
      newSelected.add(tech);
    }
    setSelectedTechs(newSelected);
  };

  const handleAddSkills = async () => {
    if (selectedTechs.size === 0) {
      setAddSkillMsg("Select at least one tag first.");
      return;
    }

    setIsAddingSkills(true);
    setAddSkillMsg('');

    try {
      const skillsArray = Array.from(selectedTechs);
      const response = await addCodeforcesSkills(appUser?.student_id, skillsArray);

      if (response.added_skills.length > 0) {
        setAddSkillMsg(`Added ${response.added_skills.length} tags to your profile: ${response.added_skills.join(', ')}`);
      } else if (response.already_existing.length > 0) {
        setAddSkillMsg(`The selected tags were already in your profile.`);
      } else {
        setAddSkillMsg(response.message);
      }
    } catch (err) {
      setAddSkillMsg(err.message || "Failed to add tags to profile.");
    } finally {
      setIsAddingSkills(false);
    }
  };

  const effectiveHandle = handle.trim() || appUser?.codeforces_handle || cfData?.handle || '';

  return (
    <Card className="p-8 md:p-12 border-silver-gray rounded-sm bg-white shadow-xs">
      {effectiveHandle && !isEditing ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-silver-light border border-silver-gray rounded-sm mb-8 gap-4">
          <div className="flex items-center gap-3">
            {cfData?.avatar ? (
              <img
                src={cfData.avatar}
                alt=""
                className="w-12 h-12 rounded-sm border border-silver-gray object-cover bg-white shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-sm border border-silver-gray bg-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px] text-charcoal">code</span>
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-charcoal text-base">@{effectiveHandle}</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-charcoal text-white font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-signal-red animate-pulse" />
                  Connected Account
                </span>
              </div>
              <p className="text-xs text-slate-muted mt-0.5">Linked directly from your Career Intelligence account setup</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="text-xs uppercase tracking-wider h-[38px]"
            >
              Change Handle
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchProfile}
              disabled={isLoading}
              className="text-xs uppercase tracking-wider h-[38px]"
              title="Refresh telemetry"
            >
              <span className={`material-symbols-outlined text-[16px] mr-1 ${isLoading ? 'animate-spin' : ''}`}>sync</span>
              Refresh
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-4 items-end mb-10">
           <div className="flex-1 w-full">
             <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-2 block">Codeforces Handle</label>
             <div className="relative">
               <input
                 type="text"
                 placeholder="e.g. tourist"
                 value={handle}
                 onChange={(e) => setHandle(e.target.value)}
                 className="w-full bg-white border border-silver-gray rounded-sm px-4 py-3 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors"
               />
               {verificationStatus && (
                 <div className="absolute right-3 top-3 flex items-center gap-1.5 text-xs">
                   {verificationStatus.status === 'verifying' && (
                     <span className="flex items-center gap-1 text-slate-muted">
                       <span className="size-3.5 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
                       <span>Checking...</span>
                     </span>
                   )}
                   {verificationStatus.status === 'valid' && (
                     <span className="flex items-center gap-1 text-charcoal font-medium">
                       <span className="material-symbols-outlined text-[16px] text-signal-red">check_circle</span>
                       <span>{verificationStatus.data.rating} ({verificationStatus.data.rank})</span>
                     </span>
                   )}
                   {verificationStatus.status === 'invalid' && (
                     <span className="flex items-center gap-1 text-signal-red text-[11px] font-medium">
                       <span className="material-symbols-outlined text-[14px]">cancel</span>
                       <span>Not found</span>
                     </span>
                   )}
                 </div>
               )}
             </div>
           </div>
           <div className="flex gap-2 w-full md:w-auto">
             {effectiveHandle && (
               <Button
                 type="button"
                 variant="outline"
                 onClick={() => setIsEditing(false)}
                 className="w-full md:w-auto uppercase tracking-widest text-xs h-[50px]"
               >
                 Cancel
               </Button>
             )}
             <Button
               type="submit"
               variant="primary"
               disabled={isSaving || !handle.trim()}
               className="w-full md:w-auto uppercase tracking-widest text-xs h-[50px]"
             >
               {isSaving ? "Connecting..." : "Connect"}
             </Button>
           </div>
        </form>
      )}

      {error && (
        <div className="mb-10 p-4 border border-red-muted-border bg-red-subtle text-signal-red rounded-sm font-body-md tracking-wide font-medium">
          {error}
        </div>
      )}

      {isLoading && !cfData ? (
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <span className="material-symbols-outlined text-[40px] text-signal-red animate-spin">progress_activity</span>
          <span className="font-body-md text-slate-muted tracking-wide">Loading Codeforces data...</span>
        </div>
      ) : !cfData && !effectiveHandle ? (
        <div className="flex flex-col items-center justify-center py-16 gap-6 text-center bg-silver-light border border-silver-gray rounded-sm">
           <span className="material-symbols-outlined text-[40px] text-charcoal">data_object</span>
           <p className="font-body-md text-slate-muted max-w-lg tracking-wide">No Codeforces account connected. Enter your handle above to get started.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-12">
          <div className="flex flex-col md:flex-row md:items-center gap-6 pb-12 border-b border-border-subtle">
             {cfData.avatar && (
               <img src={cfData.avatar} alt="Profile" className="w-24 h-24 rounded-sm border border-border-strong bg-surface-container-low flex-shrink-0" />
             )}
             <div className="flex flex-col gap-2">
                <h2 className="font-display-sm text-[32px] text-text-primary m-0 leading-tight">{cfData.handle}</h2>
                <p className="font-body-md text-text-secondary tracking-wide">
                  {cfData.rank && <span className="capitalize">{cfData.rank}</span>}
                  {cfData.rating && ` • ${cfData.rating} Rating`}
                  {cfData.organization && ` • ${cfData.organization}`}
                </p>
                {(cfData.max_rank || cfData.max_rating) && (
                  <p className="font-body-sm text-text-primary tracking-wide mt-2">
                    Max: <span className="capitalize">{cfData.max_rank}</span>, {cfData.max_rating}
                  </p>
                )}
             </div>
          </div>

          {/* Signature Dark Charcoal & Signal Red Telemetry Card */}
          <div className="bg-charcoal text-white border border-charcoal-border rounded-sm p-6 lg:p-8 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                <span className="font-label-sm uppercase tracking-widest text-[11px] text-white font-mono font-semibold">Competitive Programming Telemetry</span>
              </div>
              <span className="font-mono text-[10px] text-signal-red uppercase tracking-wider font-semibold">CODEFORCES SYNC</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-xs gap-1 text-center">
                <span className="font-display-md text-[40px] text-white font-bold leading-none">{cfData.contest_count || 0}</span>
                <span className="font-label-sm text-slate-light uppercase tracking-widest text-[10px] font-mono mt-1">Contests Participated</span>
              </div>
              <div className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-xs gap-1 text-center">
                <span className="font-display-md text-[40px] text-signal-red font-bold leading-none">{cfData.recent_submissions || 0}</span>
                <span className="font-label-sm text-slate-light uppercase tracking-widest text-[10px] font-mono mt-1">Accepted Solutions</span>
              </div>
            </div>
          </div>

          {cfData.problem_tags && cfData.problem_tags.length > 0 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h3 className="font-display-sm text-[24px] text-text-primary m-0">Problem Tags Detected</h3>
                <p className="font-body-md text-text-secondary tracking-wide">
                  The following algorithmic tags were observed in your recent solved problems. Select the ones you wish to add to your official profile.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cfData.problem_tags.map((tag) => (
                  <label key={tag} className="flex items-start gap-4 p-4 border border-border-strong rounded-sm bg-surface-container-low cursor-pointer transition-colors hover:border-primary/50 group">
                    <input
                      type="checkbox"
                      className="w-5 h-5 mt-0.5 text-primary focus:ring-primary border-border-strong rounded-sm accent-primary cursor-pointer"
                      checked={selectedTechs.has(tag)}
                      onChange={() => toggleTech(tag)}
                    />
                    <div className="flex flex-col gap-1">
                      <span className="font-body-md text-text-primary tracking-wide group-hover:text-primary transition-colors">{tag}</span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 mt-4 border-t border-border-subtle pt-6">
                <Button variant="secondary" onClick={handleAddSkills} disabled={isAddingSkills || selectedTechs.size === 0} className="w-full sm:w-auto uppercase tracking-widest text-xs">
                  {isAddingSkills ? "Adding..." : "Add Selected to Profile"}
                </Button>
                {addSkillMsg && (
                  <span className="font-label-sm uppercase tracking-widest text-[10px] text-primary">
                    {addSkillMsg}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

export default CodeforcesIntelligence;
