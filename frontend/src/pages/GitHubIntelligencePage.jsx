import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import { getGitHubProfile, updateGitHubUsername, addGitHubSkills } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CodeforcesIntelligence from '../components/profile/CodeforcesIntelligence';

import AutocompleteInput, { HighlightMatch } from '../components/common/AutocompleteInput';

let gitHubRateLimitedUntil = 0;
const gitHubSearchCache = new Map();

const fetchGitHubUsers = async (query, signal, onRateLimitChange) => {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  if (gitHubSearchCache.has(cacheKey)) {
    return gitHubSearchCache.get(cacheKey);
  }

  // If currently in rate-limit cooldown, do not send repetitive requests to GitHub
  if (Date.now() < gitHubRateLimitedUntil) {
    if (onRateLimitChange) onRateLimitChange(true);
    return [];
  }

  try {
    const res = await fetch(`https://api.github.com/search/users?q=${encodeURIComponent(trimmed)}&per_page=6`, {
      signal,
      headers: {
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (!res.ok) {
      if (res.status === 403) {
        // Parse GitHub rate limit reset header if present (standard Unix timestamp in seconds)
        const resetHeader = res.headers.get('x-ratelimit-reset');
        const resetTime = resetHeader ? parseInt(resetHeader, 10) * 1000 : Date.now() + 60000;
        gitHubRateLimitedUntil = Math.max(resetTime, Date.now() + 60000);
        if (onRateLimitChange) onRateLimitChange(true);
        return [];
      }
      return [];
    }

    const data = await res.json();
    if (onRateLimitChange) onRateLimitChange(false);

    const items = (data.items || []).map((user) => ({
      id: user.id,
      label: user.login,
      value: user.login,
      avatarUrl: user.avatar_url,
      badge: 'GitHub User',
    }));

    if (gitHubSearchCache.size > 50) {
      const firstKey = gitHubSearchCache.keys().next().value;
      gitHubSearchCache.delete(firstKey);
    }
    gitHubSearchCache.set(cacheKey, items);

    return items;
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return [];
  }
};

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
  const { appUser, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('github');
  const [username, setUsername] = useState(appUser?.github_username || '');
  const [githubData, setGithubData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');

  // State for detected technologies
  const [selectedTechs, setSelectedTechs] = useState(new Set());
  const [isAddingSkills, setIsAddingSkills] = useState(false);
  const [addSkillMsg, setAddSkillMsg] = useState('');
  const [isRateLimited, setIsRateLimited] = useState(false);

  const studentId = appUser?.student_id || appUser?.id;

  // Sync username whenever appUser updates
  useEffect(() => {
    if (appUser?.github_username && !username) {
      setUsername(appUser.github_username);
    }
  }, [appUser?.github_username]);

  const fetchProfile = async () => {
    if (!studentId) return;
    setIsLoading(true);
    setError('');
    setAddSkillMsg('');
    try {
      const response = await getGitHubProfile(studentId);
      if (response.configured) {
        const resolvedUser = response.username || response.data?.profile?.username || appUser?.github_username;
        if (resolvedUser) {
          setUsername(resolvedUser);
        }

        if (response.data) {
          setGithubData(response.data);
          if (response.data.detected_technologies) {
            const allTechs = new Set(response.data.detected_technologies.map(t => t.technology));
            setSelectedTechs(allTechs);
          }
        } else if (resolvedUser) {
          // Provide fallback profile so connected account is directly visible
          setGithubData({
            profile: {
              username: resolvedUser,
              name: resolvedUser,
              avatar_url: `https://github.com/${resolvedUser}.png`,
              bio: "GitHub profile connected via Career Intelligence.",
              location: "Connected",
              public_repos_count: 0,
              followers: 0,
              following: 0,
              is_rate_limited: true,
            },
            repos: [],
            languages: [],
            detected_technologies: [],
          });
        }

        if (response.error) {
          setError(response.error);
        }
      } else if (appUser?.github_username) {
        // Handle connected in appUser but not yet indexed
        const fallbackUser = appUser.github_username;
        setUsername(fallbackUser);
        setGithubData({
          profile: {
            username: fallbackUser,
            name: fallbackUser,
            avatar_url: `https://github.com/${fallbackUser}.png`,
            bio: "GitHub profile connected via Career Intelligence Onboarding.",
            location: "Connected",
            public_repos_count: 0,
            followers: 0,
            following: 0,
          },
          repos: [],
          languages: [],
          detected_technologies: [],
        });
      }
    } catch (err) {
      setError(err.message || "Failed to fetch GitHub data");
      if (appUser?.github_username) {
        setUsername(appUser.github_username);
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

  const handleSave = async (e) => {
    e.preventDefault();
    if (!username.trim() || !studentId) return;

    setIsSaving(true);
    setError('');
    try {
      await updateGitHubUsername(studentId, username.trim());
      await fetchProfile();
    } catch (err) {
      setError(err.message || "Failed to save username");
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
      setAddSkillMsg("Select at least one technology first.");
      return;
    }

    setIsAddingSkills(true);
    setAddSkillMsg('');

    try {
      const skillsArray = Array.from(selectedTechs);
      const response = await addGitHubSkills(studentId, skillsArray);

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
    const colors = ['bg-charcoal', 'bg-signal-red', 'bg-slate-muted', 'bg-charcoal-dark', 'bg-silver-gray'];
    return colors[index % colors.length];
  };

  const effectiveUsername = username.trim() || appUser?.github_username || githubData?.profile?.username || '';

  return (
    <div className="flex flex-col gap-10 font-sans pb-12">
      <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Coding Intelligence</h1>
        <p className="font-body-lg text-slate-muted tracking-wide">Connect your GitHub and Codeforces accounts to analyze your coding activity.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-8 border-b border-silver-gray">
        <button
          onClick={() => setActiveTab('github')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${activeTab === 'github' ? 'border-signal-red text-charcoal font-semibold' : 'border-transparent text-slate-muted hover:text-charcoal'}`}
        >
          GitHub Intelligence
        </button>
        <button
          onClick={() => setActiveTab('codeforces')}
          className={`font-label-md uppercase tracking-widest text-[12px] pb-4 px-2 border-b-2 transition-colors ${activeTab === 'codeforces' ? 'border-signal-red text-charcoal font-semibold' : 'border-transparent text-slate-muted hover:text-charcoal'}`}
        >
          Codeforces Intelligence
        </button>
      </div>

      {activeTab === 'github' && (
      <Card className="p-8 md:p-12 border-silver-gray rounded-sm bg-white shadow-xs">
        {effectiveUsername && !isEditing ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-silver-light border border-silver-gray rounded-sm mb-8 gap-4">
            <div className="flex items-center gap-3">
              <img
                src={githubData?.profile?.avatar_url || `https://github.com/${effectiveUsername}.png`}
                alt=""
                className="w-12 h-12 rounded-sm border border-silver-gray object-cover bg-white shrink-0"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-charcoal text-base">@{effectiveUsername}</span>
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
                Change Account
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
               <AutocompleteInput
                 label="GitHub Username"
                 id="github-username-input"
                 placeholder="e.g. octocat"
                 value={username}
                 onChange={(e) => setUsername(e.target.value)}
                 fetchSuggestions={(q, signal) => fetchGitHubUsers(q, signal, setIsRateLimited)}
                 minChars={2}
                 debounceMs={350}
                 helperText={isRateLimited ? "GitHub API search is rate-limited. You can type your username directly and click Connect." : ""}
                 renderSuggestion={(user, activeQuery) => (
                   <div className="flex items-center gap-3 truncate">
                     {user.avatarUrl ? (
                       <img
                         src={user.avatarUrl}
                         alt=""
                         className="size-6 rounded-full border border-silver-gray object-cover shrink-0"
                       />
                     ) : (
                       <span className="material-symbols-outlined text-[18px] text-slate-muted">person</span>
                     )}
                     <span className="truncate text-charcoal">
                       <HighlightMatch text={user.label} match={activeQuery} />
                     </span>
                   </div>
                 )}
               />
               {isRateLimited && (
                 <div className="mt-2 text-xs font-body-sm text-slate-muted bg-silver-light border border-silver-gray px-3 py-2 rounded-sm flex items-center justify-between gap-2">
                   <div className="flex items-center gap-2">
                     <span className="material-symbols-outlined text-[16px] text-signal-red">info</span>
                     <span>GitHub search is temporarily rate-limited. Type your username directly and click <strong>Connect</strong>.</span>
                   </div>
                   <button
                     type="button"
                     onClick={() => setIsRateLimited(false)}
                     className="text-slate-muted hover:text-charcoal"
                     title="Dismiss"
                   >
                     <span className="material-symbols-outlined text-[16px]">close</span>
                   </button>
                 </div>
               )}
             </div>
             <div className="flex gap-2 w-full md:w-auto">
               {effectiveUsername && (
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
                 disabled={isSaving || !username.trim()}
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

        {isLoading && !githubData ? (
          <div className="flex flex-col items-center justify-center py-16 gap-6">
            <span className="material-symbols-outlined text-[40px] text-signal-red animate-spin">progress_activity</span>
            <span className="font-body-md text-slate-muted tracking-wide">Loading GitHub data...</span>
          </div>
        ) : !githubData && !effectiveUsername ? (
          <div className="flex flex-col items-center justify-center py-16 gap-6 text-center bg-silver-light border border-silver-gray rounded-sm">
             <span className="material-symbols-outlined text-[40px] text-charcoal">code</span>
             <p className="font-body-md text-slate-muted max-w-lg tracking-wide">No GitHub account connected. Enter your username above to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            <div className="flex flex-col md:flex-row md:items-center gap-6 pb-10 border-b border-silver-gray">
               {githubData.profile.avatar_url && (
                 <img src={githubData.profile.avatar_url} alt="Profile" className="w-24 h-24 rounded-sm border border-silver-gray bg-silver-light flex-shrink-0" />
               )}
               <div className="flex flex-col gap-1">
                  <h2 className="font-display-sm text-[32px] text-charcoal m-0 leading-tight font-semibold">{githubData.profile.name || githubData.profile.username}</h2>
                  <p className="font-body-md text-slate-muted tracking-wide">
                    @{githubData.profile.username}
                    {githubData.profile.location && ` • ${githubData.profile.location}`}
                    {githubData.profile.company && ` • ${githubData.profile.company}`}
                  </p>
                  {githubData.profile.bio && (
                    <p className="font-body-md text-charcoal tracking-wide mt-2">{githubData.profile.bio}</p>
                  )}
               </div>
            </div>

            {/* Signature Dark Charcoal & Signal Red Telemetry Card */}
            <div className="bg-charcoal text-white border border-charcoal-border rounded-sm p-6 lg:p-8 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                  <span className="font-label-sm uppercase tracking-widest text-[11px] text-white font-mono font-semibold">Repository & Social Telemetry</span>
                </div>
                <span className="font-mono text-[10px] text-signal-red uppercase tracking-wider font-semibold">SYNCED WITH GITHUB</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-xs gap-1 text-center">
                  <span className="font-display-md text-[40px] text-white font-bold leading-none">{githubData.profile.public_repos_count || 0}</span>
                  <span className="font-label-sm text-slate-light uppercase tracking-widest text-[10px] font-mono mt-1">Public Repos</span>
                </div>
                <div className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-xs gap-1 text-center">
                  <span className="font-display-md text-[40px] text-signal-red font-bold leading-none">{githubData.profile.followers || 0}</span>
                  <span className="font-label-sm text-slate-light uppercase tracking-widest text-[10px] font-mono mt-1">Followers</span>
                </div>
                <div className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-xs gap-1 text-center">
                  <span className="font-display-md text-[40px] text-white font-bold leading-none">{githubData.profile.following || 0}</span>
                  <span className="font-label-sm text-slate-light uppercase tracking-widest text-[10px] font-mono mt-1">Following</span>
                </div>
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
