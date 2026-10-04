import React, { useState, useEffect } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';
import TextInput from '../forms/TextInput';
import { getCodeforcesProfile, updateCodeforcesHandle, addCodeforcesSkills } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-surface-container-low text-text-primary border border-border-strong",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
      {children}
    </span>
  );
};

const CodeforcesIntelligence = () => {
  const { user } = useAuth();
  const [handle, setHandle] = useState('');
  const [cfData, setCfData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  
  // State for detected technologies
  const [selectedTechs, setSelectedTechs] = useState(new Set());
  const [isAddingSkills, setIsAddingSkills] = useState(false);
  const [addSkillMsg, setAddSkillMsg] = useState('');

  const fetchProfile = async () => {
    setIsLoading(true);
    setError('');
    setAddSkillMsg('');
    try {
      const response = await getCodeforcesProfile(user.student_id);
      if (response.configured) {
        if (response.error) {
           setError(response.error);
        } else {
           setCfData(response.data);
           setHandle(response.data.handle);
           
           // Pre-select all detected technologies by default
           if (response.data.problem_tags) {
             const allTechs = new Set(response.data.problem_tags);
             setSelectedTechs(allTechs);
           }
        }
      }
    } catch (err) {
      setError(err.message || "Failed to fetch Codeforces data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!handle.trim()) return;
    
    setIsSaving(true);
    setError('');
    try {
      await updateCodeforcesHandle(user.student_id, handle.trim());
      await fetchProfile();
    } catch (err) {
      setError(err.message || "Failed to save handle");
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
      const response = await addCodeforcesSkills(user.student_id, skillsArray);
      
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

  return (
    <Card className="p-8 md:p-12 border-border-strong rounded-sm bg-surface">
      <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-4 items-end mb-10">
         <div className="flex-1 w-full">
           <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mb-2 block">Codeforces Handle</label>
           <input 
             type="text"
             placeholder="e.g. tourist" 
             value={handle}
             onChange={(e) => setHandle(e.target.value)}
             className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors"
           />
         </div>
         <Button type="submit" variant="primary" disabled={isSaving || !handle.trim()} className="w-full md:w-auto uppercase tracking-widest text-xs h-[50px]">
           {isSaving ? "Connecting..." : "Connect"}
         </Button>
      </form>
      
      {error && (
        <div className="mb-10 p-4 border border-error/30 bg-error/5 text-error rounded-sm font-body-md tracking-wide">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Loading Codeforces data...</span>
        </div>
      ) : !cfData ? (
        <div className="flex flex-col items-center justify-center py-16 gap-6 text-center bg-surface-container-low border border-border-strong rounded-sm">
           <span className="material-symbols-outlined text-[40px] text-text-tertiary">data_object</span>
           <p className="font-body-md text-text-secondary max-w-lg tracking-wide">No Codeforces account connected. Enter your handle above to get started.</p>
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

          <div className="grid grid-cols-2 gap-6 pb-12 border-b border-border-subtle">
            <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low border border-border-strong rounded-sm gap-2 text-center">
              <span className="block font-display-md text-[40px] text-text-primary leading-none">{cfData.contest_count || 0}</span>
              <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Contests</span>
            </div>
            <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low border border-border-strong rounded-sm gap-2 text-center">
              <span className="block font-display-md text-[40px] text-text-primary leading-none">{cfData.recent_submissions || 0}</span>
              <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Recent OKs</span>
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
