import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import ProgressBar from '../components/common/ProgressBar';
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
           setUsername(response.data.username);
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
               {githubData.avatar_url && (
                 <img src={githubData.avatar_url} alt="Profile" className="w-16 h-16 rounded-full border border-border-light" />
               )}
               <div>
                  <h2 className="font-headline-md text-text-primary">{githubData.name || githubData.username}</h2>
                  <p className="font-body-md text-text-secondary">@{githubData.username}</p>
               </div>
            </div>

            <div className="flex gap-8 mb-8">
              <div className="text-center">
                <span className="block font-display-lg text-text-primary">{githubData.public_repos_count || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase">Repos</span>
              </div>
              <div className="text-center">
                <span className="block font-display-lg text-text-primary">{githubData.followers || 0}</span>
                <span className="font-label-sm text-text-tertiary uppercase">Followers</span>
              </div>
            </div>
            
            {githubData.top_languages && Object.keys(githubData.top_languages).length > 0 && (
              <div className="mb-8">
                <h3 className="font-headline-sm text-text-primary mb-4">Top Languages</h3>
                <div className="flex justify-between font-label-sm text-text-secondary mb-2">
                  {Object.entries(githubData.top_languages).map(([lang, pct], idx) => (
                    <span key={lang}>{lang} {pct}%</span>
                  ))}
                </div>
                <div className="flex w-full h-3 rounded-full overflow-hidden">
                  {Object.entries(githubData.top_languages).map(([lang, pct], idx) => (
                    <div key={lang} className={getLanguageColor(idx)} style={{ width: `${pct}%` }}></div>
                  ))}
                </div>
              </div>
            )}

            {githubData.recent_repos && githubData.recent_repos.length > 0 && (
              <div>
                 <h3 className="font-headline-sm text-text-primary mb-4">Recent Repositories</h3>
                 <div className="flex flex-col gap-4">
                    {githubData.recent_repos.map(repo => (
                       <div key={repo.name} className="p-4 border border-border-light rounded-radius-md bg-background-secondary">
                          <div className="flex justify-between items-start mb-2">
                             <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="font-label-lg text-primary hover:underline">
                                {repo.name}
                             </a>
                             {repo.language && <Badge text={repo.language} />}
                          </div>
                          {repo.description && <p className="font-body-sm text-text-secondary mb-2 line-clamp-2">{repo.description}</p>}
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