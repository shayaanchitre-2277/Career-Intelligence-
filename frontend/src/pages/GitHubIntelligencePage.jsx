import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import { getGitHubProfile, updateGitHubUsername, addGitHubSkills } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CodeforcesIntelligence from '../components/profile/CodeforcesIntelligence';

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

const GitHubIntelligencePage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('github');
  const [username, setUsername] = useState('');
  const [githubData, setGithubData] = useState(null);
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
      const response = await getGitHubProfile(user.student_id);
      if (response.configured) {
        if (response.error) {
           setError(response.error);
        } else {
           setGithubData(response.data);
           setUsername(response.data.profile.username);
           
           // Pre-select all detected technologies by default
           if (response.data.detected_technologies) {
             const allTechs = new Set(response.data.detected_technologies.map(t => t.technology));
             setSelectedTechs(allTechs);
           }
        }
      }
    } catch (err) {
      setError(err.message || "Failed to fetch GitHub data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    
    setIsSaving(true);
    setError('');
    try {
      await updateGitHubUsername(user.student_id, username.trim());
      await fetchProfile();
    } catch (err) {
      setError(err.message || "Failed to save username");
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
      setAddSkillMsg("Select at least one technology first.");
      return;
    }
    
    setIsAddingSkills(true);
    setAddSkillMsg('');
    
    try {
      const skillsArray = Array.from(selectedTechs);
      const response = await addGitHubSkills(user.student_id, skillsArray);
      
      if (response.added_skills.length > 0) {
        setAddSkillMsg(`Added ${response.added_skills.length} GitHub technologies to your profile: ${response.added_skills.join(', ')}`);
      } else if (response.already_existing.length > 0) {
        setAddSkillMsg(`The selected technologies were already in your profile.`);
      } else {
        setAddSkillMsg(response.message);
      }
    } catch (err) {
      setAddSkillMsg(err.message || "Failed to add skills to profile.");
    } finally {
      setIsAddingSkills(false);
    }
  };

  const getLanguageColor = (index) => {
    const colors = ['bg-primary', 'bg-secondary', 'bg-text-primary', 'bg-text-secondary', 'bg-text-tertiary'];
    return colors[index % colors.length];
  };

  return (
    <div className="flex flex-col gap-10 font-sans pb-12">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Coding Intelligence</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Connect your GitHub and Codeforces accounts to analyze your coding activity.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-8 border-b border-border-strong">
        <button
          onClick={() => setActiveTab('github')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${activeTab === 'github' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
        >
          GitHub Intelligence
        </button>
        <button
          onClick={() => setActiveTab('codeforces')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${activeTab === 'codeforces' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
        >
          Codeforces Intelligence
        </button>
      </div>

      {activeTab === 'github' && (
      <Card className="p-8 md:p-12 border-border-strong rounded-sm bg-surface">
        <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-4 items-end mb-10">
           <div className="flex-1 w-full">
             <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mb-2 block">GitHub Username</label>
             <input 
               type="text"
               placeholder="e.g. octocat" 
               value={username}
               onChange={(e) => setUsername(e.target.value)}
               className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors"
             />
           </div>
           <Button type="submit" variant="primary" disabled={isSaving || !username.trim()} className="w-full md:w-auto uppercase tracking-widest text-xs h-[50px]">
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
            <span className="font-body-md text-text-secondary tracking-wide">Loading GitHub data...</span>
          </div>
        ) : !githubData ? (
          <div className="flex flex-col items-center justify-center py-16 gap-6 text-center bg-surface-container-low border border-border-strong rounded-sm">
             <span className="material-symbols-outlined text-[40px] text-text-tertiary">code</span>
             <p className="font-body-md text-text-secondary max-w-lg tracking-wide">No GitHub account connected. Enter your username above to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-12">
            <div className="flex flex-col md:flex-row md:items-center gap-6 pb-12 border-b border-border-subtle">
               {githubData.profile.avatar_url && (
                 <img src={githubData.profile.avatar_url} alt="Profile" className="w-24 h-24 rounded-sm border border-border-strong bg-surface-container-low flex-shrink-0" />
               )}
               <div className="flex flex-col gap-2">
                  <h2 className="font-display-sm text-[32px] text-text-primary m-0 leading-tight">{githubData.profile.name || githubData.profile.username}</h2>
                  <p className="font-body-md text-text-secondary tracking-wide">
                    @{githubData.profile.username}
                    {githubData.profile.location && ` • ${githubData.profile.location}`}
                    {githubData.profile.company && ` • ${githubData.profile.company}`}
                  </p>
                  {githubData.profile.bio && (
                    <p className="font-body-md text-text-primary tracking-wide mt-2">{githubData.profile.bio}</p>
                  )}
               </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pb-12 border-b border-border-subtle">
              <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low border border-border-strong rounded-sm gap-2 text-center">
                <span className="block font-display-md text-[40px] text-text-primary leading-none">{githubData.profile.public_repos_count || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Repos</span>
              </div>
              <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low border border-border-strong rounded-sm gap-2 text-center">
                <span className="block font-display-md text-[40px] text-text-primary leading-none">{githubData.profile.followers || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Followers</span>
              </div>
              <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low border border-border-strong rounded-sm gap-2 text-center">
                <span className="block font-display-md text-[40px] text-text-primary leading-none">{githubData.profile.following || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Following</span>
              </div>
            </div>
            
            {githubData.detected_technologies && githubData.detected_technologies.length > 0 && (
              <div className="flex flex-col gap-6 pb-12 border-b border-border-subtle">
                <div className="flex flex-col gap-2">
                  <h3 className="font-display-sm text-[24px] text-text-primary m-0">Technologies Detected</h3>
                  <p className="font-body-md text-text-secondary tracking-wide">
                    The following technologies were observed in your public GitHub repositories. Select the technologies you wish to add to your official profile.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {githubData.detected_technologies.map((dt) => (
                    <label key={dt.technology} className="flex items-start gap-4 p-4 border border-border-strong rounded-sm bg-surface-container-low cursor-pointer transition-colors hover:border-primary/50 group">
                      <input 
                        type="checkbox" 
                        className="w-5 h-5 mt-0.5 text-primary focus:ring-primary border-border-strong rounded-sm accent-primary cursor-pointer"
                        checked={selectedTechs.has(dt.technology)}
                        onChange={() => toggleTech(dt.technology)}
                      />
                      <div className="flex flex-col gap-1">
                        <span className="font-body-md text-text-primary tracking-wide group-hover:text-primary transition-colors">{dt.technology}</span>
                        <span className="font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary">Detected from {dt.sources.join(" + ")}</span>
                      </div>
                    </label>
                  ))}
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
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

            {githubData.languages && Object.keys(githubData.languages).length > 0 && (
              <div className="flex flex-col gap-6 pb-12 border-b border-border-subtle">
                <h3 className="font-display-sm text-[24px] text-text-primary m-0">Top Languages</h3>
                
                <div className="flex flex-col gap-4">
                  <div className="flex w-full h-4 rounded-sm overflow-hidden border border-border-strong">
                    {Object.entries(githubData.languages).map(([lang, pct], idx) => (
                      <div key={lang} className={getLanguageColor(idx)} style={{ width: `${pct}%` }}></div>
                    ))}
                  </div>
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-3 font-label-sm uppercase tracking-widest text-[10px] text-text-secondary">
                    {Object.entries(githubData.languages).map(([lang, pct], idx) => (
                      <div key={lang} className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getLanguageColor(idx)}`}></div>
                        <span>{lang} {pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {githubData.activity && githubData.activity.recent_activity_count > 0 && (
              <div className="flex flex-col gap-6 pb-12 border-b border-border-subtle">
                <h3 className="font-display-sm text-[24px] text-text-primary m-0">Recent Public Activity</h3>
                <div className="p-6 bg-surface-container-low border border-border-strong rounded-sm flex flex-col gap-4">
                  <p className="font-body-md text-text-primary tracking-wide m-0">
                    <span className="font-display-md text-[32px] leading-none mr-2">{githubData.activity.recent_activity_count}</span>
                    public events in the last 90 days.
                  </p>
                  {githubData.activity.recent_activity_types && githubData.activity.recent_activity_types.length > 0 && (
                    <div className="flex gap-2 flex-wrap mt-2">
                      {githubData.activity.recent_activity_types.map(type => (
                        <Chip key={type}>{type}</Chip>
                      ))}
                    </div>
                  )}
                  {githubData.activity.most_recent_repository && (
                    <p className="font-body-sm text-text-secondary tracking-wide mt-2 pt-4 border-t border-border-subtle">
                      Most recently active in: <span className="font-body-md text-text-primary ml-1">{githubData.activity.most_recent_repository}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {githubData.repositories && githubData.repositories.length > 0 && (
              <div className="flex flex-col gap-6">
                 <h3 className="font-display-sm text-[24px] text-text-primary m-0">Recent Repositories</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {githubData.repositories.map(repo => (
                       <div key={repo.name} className="flex flex-col p-6 border border-border-strong rounded-sm bg-surface transition-colors hover:border-primary/50 h-full">
                          <div className="flex justify-between items-start gap-4 mb-4">
                             <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="font-body-lg text-primary hover:text-text-primary transition-colors line-clamp-1 m-0">
                                {repo.name}
                             </a>
                             {repo.language && <Chip>{repo.language}</Chip>}
                          </div>
                          
                          {repo.description && <p className="font-body-sm text-text-secondary tracking-wide mb-6 flex-grow">{repo.description}</p>}
                          
                          {repo.topics && repo.topics.length > 0 && (
                            <div className="flex gap-2 flex-wrap mb-6">
                              {repo.topics.map(topic => (
                                <span key={topic} className="px-2 py-1 bg-surface-container-low border border-border-subtle rounded-sm font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary">
                                  #{topic}
                                </span>
                              ))}
                            </div>
                          )}

                          {repo.readme_preview && (
                            <div className="mb-6 p-4 bg-surface-container-low border border-border-subtle rounded-sm">
                              <p className="font-label-sm text-text-tertiary mb-2 uppercase tracking-widest text-[9px]">README Preview</p>
                              <p className="font-body-sm text-text-primary tracking-wide line-clamp-3 m-0 opacity-80">{repo.readme_preview}</p>
                            </div>
                          )}

                          <div className="flex items-center gap-6 font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-auto pt-4 border-t border-border-subtle">
                             <span title="Stars" className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">star</span> {repo.stargazers_count}</span>
                             <span title="Forks" className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">fork_right</span> {repo.forks_count}</span>
                             <span title="Updated" className="ml-auto">Upd {repo.updated_at ? new Date(repo.updated_at).toLocaleDateString() : 'N/A'}</span>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
            )}
          </div>
        )}
      </Card>
      )}

      {activeTab === 'codeforces' && (
        <CodeforcesIntelligence />
      )}
    </div>
  );
};

export default GitHubIntelligencePage;