import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import { getGitHubProfile, updateGitHubUsername, addGitHubSkills } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CodeforcesIntelligence from '../components/profile/CodeforcesIntelligence';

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
    const colors = ['bg-primary', 'bg-semantic-amber-dark', 'bg-semantic-teal-dark', 'bg-semantic-purple-base', 'bg-semantic-blue-base'];
    return colors[index % colors.length];
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">Coding Intelligence</h1>
        <p className="font-body-md text-text-secondary">Connect your GitHub and Codeforces accounts to analyze your coding activity.</p>
      </div>

      {/* Sticky Tab Navigation */}
      <div className="sticky top-0 z-10 bg-background pt-2 pb-0 border-b border-border-light flex gap-6">
        <button
          onClick={() => setActiveTab('github')}
          className={`font-label-lg pb-3 px-1 border-b-2 transition-colors ${activeTab === 'github' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
        >
          GitHub Intelligence
        </button>
        <button
          onClick={() => setActiveTab('codeforces')}
          className={`font-label-lg pb-3 px-1 border-b-2 transition-colors ${activeTab === 'codeforces' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
        >
          Codeforces Intelligence
        </button>
      </div>

      {activeTab === 'github' && (
      <Card>
        <form onSubmit={handleSave} className="flex gap-4 items-end mb-6">
           <div className="flex-1">
             <TextInput 
               label="GitHub Username" 
               placeholder="e.g. octocat" 
               value={username}
               onChange={(e) => setUsername(e.target.value)}
             />
           </div>
           <Button type="submit" disabled={isSaving || !username.trim()}>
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
             Loading GitHub data...
          </div>
        ) : !githubData ? (
          <div className="text-center p-8 text-text-secondary font-body-md bg-background-secondary rounded-radius-md">
             No GitHub account connected. Enter your username above to get started.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border-light">
               {githubData.profile.avatar_url && (
                 <img src={githubData.profile.avatar_url} alt="Profile" className="w-16 h-16 rounded-full border border-border-light" />
               )}
               <div>
                  <h2 className="font-headline-md text-text-primary">{githubData.profile.name || githubData.profile.username}</h2>
                  <p className="font-body-md text-text-secondary">
                    @{githubData.profile.username}
                    {githubData.profile.location && ` • ${githubData.profile.location}`}
                    {githubData.profile.company && ` • ${githubData.profile.company}`}
                  </p>
                  {githubData.profile.bio && (
                    <p className="font-body-sm text-text-secondary mt-1">{githubData.profile.bio}</p>
                  )}
               </div>
            </div>

            <div className="flex gap-8 mb-8 pb-6 border-b border-border-light">
              <div className="text-center">
                <span className="block font-display-lg text-text-primary">{githubData.profile.public_repos_count || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase">Repos</span>
              </div>
              <div className="text-center">
                <span className="block font-display-lg text-text-primary">{githubData.profile.followers || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase">Followers</span>
              </div>
              <div className="text-center">
                <span className="block font-display-lg text-text-primary">{githubData.profile.following || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase">Following</span>
              </div>
            </div>
            
            {githubData.detected_technologies && githubData.detected_technologies.length > 0 && (
              <div className="mb-8 pb-6 border-b border-border-light">
                <h3 className="font-headline-sm text-text-primary mb-2">Technologies Detected from GitHub</h3>
                <p className="font-body-sm text-text-secondary mb-4">
                  The following technologies were observed in the student's public GitHub repositories. Select the technologies you wish to add to your official profile.
                </p>
                
                <div className="flex flex-col gap-2 mb-4 bg-background-secondary p-4 rounded-radius-md border border-border-light">
                  {githubData.detected_technologies.map((dt) => (
                    <label key={dt.technology} className="flex items-center gap-3 p-2 hover:bg-background-primary rounded-radius-sm cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 text-primary focus:ring-primary border-border-base rounded"
                        checked={selectedTechs.has(dt.technology)}
                        onChange={() => toggleTech(dt.technology)}
                      />
                      <div className="flex-1">
                        <span className="font-label-md text-text-primary block">{dt.technology}</span>
                        <span className="font-body-sm text-text-tertiary">Detected from {dt.sources.join(" + ")}</span>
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

            {githubData.languages && Object.keys(githubData.languages).length > 0 && (
              <div className="mb-8 pb-6 border-b border-border-light">
                <h3 className="font-headline-sm text-text-primary mb-4">Top Languages</h3>
                <div className="flex justify-between font-label-sm text-text-secondary mb-2">
                  {Object.entries(githubData.languages).map(([lang, pct], idx) => (
                    <span key={lang}>{lang} {pct}%</span>
                  ))}
                </div>
                <div className="flex w-full h-3 rounded-full overflow-hidden">
                  {Object.entries(githubData.languages).map(([lang, pct], idx) => (
                    <div key={lang} className={getLanguageColor(idx)} style={{ width: `${pct}%` }}></div>
                  ))}
                </div>
              </div>
            )}

            {githubData.activity && githubData.activity.recent_activity_count > 0 && (
              <div className="mb-8 pb-6 border-b border-border-light">
                <h3 className="font-headline-sm text-text-primary mb-4">Recent Public Activity</h3>
                <div className="bg-background-secondary p-4 rounded-radius-md border border-border-light">
                  <p className="font-body-md text-text-primary mb-2">
                    <span className="font-bold">{githubData.activity.recent_activity_count}</span> public events in the last 90 days.
                  </p>
                  {githubData.activity.recent_activity_types && githubData.activity.recent_activity_types.length > 0 && (
                    <div className="flex gap-2 flex-wrap mb-2">
                      {githubData.activity.recent_activity_types.map(type => (
                        <Badge key={type} text={type} />
                      ))}
                    </div>
                  )}
                  {githubData.activity.most_recent_repository && (
                    <p className="font-body-sm text-text-secondary mt-2">
                      Most recently active in: <strong>{githubData.activity.most_recent_repository}</strong>
                    </p>
                  )}
                </div>
              </div>
            )}

            {githubData.repositories && githubData.repositories.length > 0 && (
              <div>
                 <h3 className="font-headline-sm text-text-primary mb-4">Recent Repositories</h3>
                 <div className="flex flex-col gap-4">
                    {githubData.repositories.map(repo => (
                       <div key={repo.name} className="p-4 border border-border-light rounded-radius-md bg-background-secondary">
                          <div className="flex justify-between items-start mb-2">
                             <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="font-label-lg text-primary hover:underline">
                                {repo.name}
                             </a>
                             <div className="flex gap-2">
                                {repo.language && <Badge text={repo.language} />}
                             </div>
                          </div>
                          {repo.description && <p className="font-body-sm text-text-secondary mb-3">{repo.description}</p>}
                          
                          {repo.topics && repo.topics.length > 0 && (
                            <div className="flex gap-2 flex-wrap mb-3">
                              {repo.topics.map(topic => (
                                <span key={topic} className="px-2 py-1 bg-background-primary border border-border-light rounded-full text-xs text-text-secondary">
                                  #{topic}
                                </span>
                              ))}
                            </div>
                          )}

                          {repo.readme_preview && (
                            <div className="mb-3 p-3 bg-background-primary border border-border-light rounded-radius-md">
                              <p className="font-label-sm text-text-secondary mb-1 uppercase tracking-wider">README Preview</p>
                              <p className="font-body-sm text-text-primary line-clamp-3">{repo.readme_preview}</p>
                            </div>
                          )}

                          <div className="flex gap-4 font-label-sm text-text-tertiary">
                             <span title="Stars">⭐ {repo.stargazers_count}</span>
                             <span title="Forks">🍴 {repo.forks_count}</span>
                             <span title="Updated">Updated {repo.updated_at ? new Date(repo.updated_at).toLocaleDateString() : 'N/A'}</span>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
            )}
          </>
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