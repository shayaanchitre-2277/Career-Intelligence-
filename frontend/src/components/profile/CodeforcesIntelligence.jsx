import React, { useState, useEffect } from 'react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import TextInput from '../forms/TextInput';
import { getCodeforcesProfile, updateCodeforcesHandle, addCodeforcesSkills } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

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
    <Card>
      <form onSubmit={handleSave} className="flex gap-4 items-end mb-6">
         <div className="flex-1">
           <TextInput 
             label="Codeforces Handle" 
             placeholder="e.g. tourist" 
             value={handle}
             onChange={(e) => setHandle(e.target.value)}
           />
         </div>
         <Button type="submit" disabled={isSaving || !handle.trim()}>
           {isSaving ? "Connecting..." : "Connect"}
         </Button>
      </form>
      
      {error && (
        <div className="mb-6 p-4 bg-semantic-red-light text-semantic-red-dark rounded-radius-md font-body-md">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="text-center p-8 text-text-secondary font-body-md">
           Loading Codeforces data...
        </div>
      ) : !cfData ? (
        <div className="text-center p-8 text-text-secondary font-body-md bg-background-secondary rounded-radius-md">
           No Codeforces account connected. Enter your handle above to get started.
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border-light">
             {cfData.avatar && (
               <img src={cfData.avatar} alt="Profile" className="w-16 h-16 border border-border-light" />
             )}
             <div>
                <h2 className="font-headline-md text-text-primary">{cfData.handle}</h2>
                <p className="font-body-md text-text-secondary">
                  {cfData.rank && <span className="capitalize">{cfData.rank}</span>}
                  {cfData.rating && ` • ${cfData.rating} Rating`}
                  {cfData.organization && ` • ${cfData.organization}`}
                </p>
                {(cfData.max_rank || cfData.max_rating) && (
                  <p className="font-body-sm text-text-secondary mt-1">
                    Max: <span className="capitalize">{cfData.max_rank}</span>, {cfData.max_rating}
                  </p>
                )}
             </div>
          </div>

          <div className="flex gap-8 mb-8 pb-6 border-b border-border-light">
            <div className="text-center">
              <span className="block font-display-lg text-text-primary">{cfData.contest_count || 0}</span>
              <span className="font-label-sm text-text-tertiary uppercase">Contests</span>
            </div>
            <div className="text-center">
              <span className="block font-display-lg text-text-primary">{cfData.recent_submissions || 0}</span>
              <span className="font-label-sm text-text-tertiary uppercase">Recent OKs</span>
            </div>
          </div>
          
          {cfData.problem_tags && cfData.problem_tags.length > 0 && (
            <div className="mb-8 pb-6">
              <h3 className="font-headline-sm text-text-primary mb-2">Problem Tags Detected</h3>
              <p className="font-body-sm text-text-secondary mb-4">
                The following algorithmic tags were observed in your recent solved problems. Select the ones you wish to add to your official profile.
              </p>
              
              <div className="flex flex-col gap-2 mb-4 bg-background-secondary p-4 rounded-radius-md border border-border-light">
                {cfData.problem_tags.map((tag) => (
                  <label key={tag} className="flex items-center gap-3 p-2 hover:bg-background-primary rounded-radius-sm cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-primary focus:ring-primary border-border-base rounded"
                      checked={selectedTechs.has(tag)}
                      onChange={() => toggleTech(tag)}
                    />
                    <div className="flex-1">
                      <span className="font-label-md text-text-primary block">{tag}</span>
                    </div>
                  </label>
                ))}
              </div>
              
              <div className="flex items-center gap-4">
                <Button onClick={handleAddSkills} disabled={isAddingSkills || selectedTechs.size === 0}>
                  {isAddingSkills ? "Adding..." : "Add Selected to Profile"}
                </Button>
                {addSkillMsg && (
                  <span className="font-body-sm text-text-secondary">
                    {addSkillMsg}
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
};

export default CodeforcesIntelligence;
