import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import { getGitHubProfile, updateGitHubUsername } from '../services/api';

const STUDENT_ID = 1; // Assuming hardcoded for this demo

const GitHubIntelligencePage = () => {
  const [username, setUsername] = useState('');
  const [githubData, setGithubData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchProfile = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await getGitHubProfile(STUDENT_ID);
      if (response.configured) {
        if (response.error) {
           setError(response.error);
        } else {
           setGithubData(response.data);
           setUsername(response.data.profile.username);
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
      await updateGitHubUsername(STUDENT_ID, username.trim());
      await fetchProfile();
    } catch (err) {
      setError(err.message || "Failed to save username");
      setIsSaving(false);
    }
  };

  const getLanguageColor = (index) => {
    const colors = ['bg-primary', 'bg-semantic-amber-dark', 'bg-semantic-teal-dark', 'bg-semantic-purple-base', 'bg-semantic-blue-base'];
    return colors[index % colors.length];
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">GitHub Intelligence</h1>
        <p className="font-body-md text-text-secondary">Connect your GitHub account to analyze your coding activity.</p>
      </div>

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
    </div>
  );
};

export default GitHubIntelligencePage;