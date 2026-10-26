import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AutocompleteInput, { HighlightMatch } from '../common/AutocompleteInput';

const SYSTEM_PAGES = [
  { label: 'Dashboard', sub: 'Overview & key metrics', path: '/dashboard', category: 'Page', icon: 'dashboard' },
  { label: 'Internship Discovery', sub: 'Explore matching open roles', path: '/internships', category: 'Page', icon: 'explore' },
  { label: 'Recommendations', sub: 'AI recommendations & scores', path: '/recommendations', category: 'Page', icon: 'auto_awesome' },
  { label: 'Saved Internships', sub: 'Bookmarked opportunities', path: '/saved-internships', category: 'Page', icon: 'bookmark' },
  { label: 'Application Tracker', sub: 'Track interview stages', path: '/applications', category: 'Page', icon: 'list_alt' },
  { label: 'Skill Gap Analysis', sub: 'Target role gap breakdowns', path: '/skill-gaps', category: 'Page', icon: 'analytics' },
  { label: 'Career Roadmap', sub: 'Learning milestones & tasks', path: '/career-roadmap', category: 'Page', icon: 'route' },
  { label: 'Resume Intelligence', sub: 'PDF resume upload & parser', path: '/resume', category: 'Page', icon: 'document_scanner' },
  { label: 'GitHub Intelligence', sub: 'Repo sync & detected skills', path: '/github', category: 'Page', icon: 'code' },
  { label: 'Student Profile', sub: 'Profile settings & projects', path: '/profile', category: 'Page', icon: 'person' },
  { label: 'Recruiting Velocity', sub: 'Temporal heatmap of posting velocity & deadlines', path: '/infographics/recruiting-velocity', category: 'Infographic', icon: 'speed' },
  { label: 'Account Settings', sub: 'Security & preferences', path: '/settings', category: 'Page', icon: 'settings' },
];

const getPageTitle = (pathname) => {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return 'Dashboard';
  return parts[0].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = getPageTitle(location.pathname);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const { logout, user, appUser } = useAuth();

  const [savedInternshipsCount, setSavedInternshipsCount] = useState(0);
  const [applicationsCount, setApplicationsCount] = useState(0);
  const [cachedInternships, setCachedInternships] = useState([]);

  // Fetch search suggestions from app pages and actual internships
  const fetchGlobalSuggestions = async (query) => {
    const q = query.toLowerCase();
    const matchedPages = SYSTEM_PAGES.filter(
      (p) => p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q)
    );

    let matchedInternships = [];
    try {
      let list = cachedInternships;
      if (list.length === 0) {
        const { getInternships } = await import('../../services/api');
        list = await getInternships();
        setCachedInternships(list);
      }
      matchedInternships = list
        .filter(
          (item) =>
            item.role?.toLowerCase().includes(q) ||
            item.company?.toLowerCase().includes(q) ||
            (Array.isArray(item.required_skills) && item.required_skills.some((s) => s.toLowerCase().includes(q)))
        )
        .slice(0, 5)
        .map((item) => ({
          id: `internship-${item.id}`,
          label: item.role,
          sub: `${item.company} • ${item.location || 'Remote'}`,
          path: `/internships/${item.id}`,
          category: 'Internship',
          icon: 'work',
        }));
    } catch (e) {
      // Fallback gracefully to pages if internships API is temporarily unreachable
    }

    return [...matchedPages, ...matchedInternships];
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const profileCompletion = appUser?.profile_completion ?? 0;
  const careerGoal = appUser?.career_goal ?? 'Not set';
  const hasCareerGoal = Boolean(careerGoal && careerGoal !== 'Not set');
  const hasProfileData = Boolean(profileCompletion > 0 || hasCareerGoal);

  useEffect(() => {
    let mounted = true;
    const studentId = appUser?.student_id || appUser?.id;
    if (!studentId) return;

    // Defer non-critical auxiliary badge requests so primary route requests get uninterrupted bandwidth
    const timer = setTimeout(() => {
      if (!mounted) return;
      import('../../services/api').then(({ getSavedInternships, getApplications }) => {
        if (!mounted) return;
        getSavedInternships()
          .then((data) => {
            if (mounted && Array.isArray(data)) setSavedInternshipsCount(data.length);
          })
          .catch(() => {});

        getApplications()
          .then((data) => {
            if (mounted && Array.isArray(data)) setApplicationsCount(data.length);
          })
          .catch(() => {});
      });
    }, 500);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [appUser?.student_id, appUser?.id]);

  const getNotifications = () => {
    const notifs = [];

    // 1. Resume / Skills
    if (hasProfileData) {
      notifs.push({
        id: 'resume',
        title: 'Resume Analyzed',
        message: 'Your latest profile and skills are active. Review your extracted skills.',
        icon: 'description',
        link: '/resume',
        color: 'text-primary',
        bg: 'bg-secondary'
      });
    }

    // 2. Profile completion
    if (profileCompletion < 100) {
      notifs.push({
        id: 'profile',
        title: 'Complete Your Profile',
        message: `Your profile is ${profileCompletion}% complete. Complete it to improve your career recommendations.`,
        icon: 'person',
        link: '/profile',
        color: 'text-text-primary',
        bg: 'bg-surface-container'
      });
    }

    // 3. Career goal
    if (!hasCareerGoal) {
      notifs.push({
        id: 'goal',
        title: 'Set Your Career Goal',
        message: 'Add a career goal to get more relevant internship recommendations.',
        icon: 'track_changes',
        link: '/profile',
        color: 'text-text-primary',
        bg: 'bg-surface-container'
      });
    }

    // 4. Internship recommendations
    if (profileCompletion > 0) {
      notifs.push({
        id: 'matches',
        title: 'New Internship Matches',
        message: 'You have relevant internship recommendations waiting for you.',
        icon: 'work',
        link: '/recommendations',
        color: 'text-text-primary',
        bg: 'bg-secondary'
      });
    }

    // 5. Saved internships
    if (savedInternshipsCount > 0) {
      notifs.push({
        id: 'saved',
        title: 'Saved Internships',
        message: 'You have saved internships waiting to be reviewed.',
        icon: 'bookmark',
        link: '/saved-internships',
        color: 'text-primary',
        bg: 'bg-surface-container'
      });
    }

    // 6. Application tracker
    if (applicationsCount > 0) {
      notifs.push({
        id: 'apps',
        title: 'Application Tracker',
        message: 'You have applications being tracked.',
        icon: 'fact_check',
        link: '/application-tracker',
        color: 'text-primary',
        bg: 'bg-surface-container'
      });
    }

    return notifs;
  };

  const notifications = getNotifications();

  return (
    <header className="fixed top-0 left-[240px] lg:left-[260px] xl:left-[280px] right-0 min-h-20 bg-white/95 backdrop-blur-md border-b border-silver-gray z-40 px-4 lg:px-8 py-3 lg:py-0 flex flex-wrap items-center justify-between gap-y-4 gap-x-2 font-sans transition-all text-charcoal">
      <div className="flex items-center gap-2 lg:gap-4 min-w-0">
        <h1 className="font-display-sm text-charcoal m-0 p-0 leading-none truncate font-semibold text-lg">
          {pageTitle}
        </h1>
        <span className="text-silver-gray font-label-md hidden sm:inline">/</span>
        <div className="hidden sm:flex items-center gap-2 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-signal-red"></span>
          <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[11px]">Overview</span>
        </div>
      </div>
      <div className="flex items-center gap-3 lg:gap-6">
        <div className="w-full max-w-[14rem] lg:max-w-[20rem]">
          <AutocompleteInput
            placeholder="Search roles, skills, pages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            fetchSuggestions={fetchGlobalSuggestions}
            onSelect={(item) => {
              if (item.path) {
                navigate(item.path);
                setSearchQuery('');
              }
            }}
            icon="search"
            minChars={1}
            dropdownClassName="w-80 -left-10 lg:left-0 bg-white border border-silver-gray shadow-md"
            renderSuggestion={(item, match) => (
              <div className="flex items-center justify-between w-full py-1">
                <div className="flex items-center gap-2.5 truncate">
                  <span className="material-symbols-outlined text-[18px] text-slate-muted shrink-0">
                    {item.icon || 'arrow_outward'}
                  </span>
                  <div className="flex flex-col truncate">
                    <span className="text-charcoal text-xs font-medium truncate">
                      <HighlightMatch text={item.label} match={match} />
                    </span>
                    {item.sub && (
                      <span className="text-[10px] text-slate-muted truncate">{item.sub}</span>
                    )}
                  </div>
                </div>
                <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm border border-silver-gray bg-silver-light text-slate-muted shrink-0 font-mono">
                  {item.category}
                </span>
              </div>
            )}
          />
        </div>
        <div className="relative" ref={notifRef}>
          <button
            aria-expanded={isNotifOpen}
            aria-haspopup="menu"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-sm text-slate-muted hover:text-charcoal hover:bg-silver-light transition-colors focus:outline-none"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {notifications.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-signal-red border border-white"></span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-sm shadow-md border border-silver-gray py-2 z-50 overflow-hidden">
              <div className="px-5 py-3 border-b border-silver-gray bg-silver-light flex justify-between items-center">
                <span className="font-label-md text-charcoal tracking-wide font-medium">Notifications</span>
                {notifications.length > 0 && (
                  <span className="font-label-sm text-white bg-signal-red px-2 py-0.5 rounded-sm font-semibold text-[10px]">{notifications.length} New</span>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <Link
                      key={notif.id}
                      to={notif.link}
                      onClick={() => setIsNotifOpen(false)}
                      className="w-full text-left px-5 py-4 hover:bg-silver-light transition-colors flex items-start gap-4 border-b border-silver-gray/50 last:border-0 focus:outline-none"
                    >
                      <div className={`w-8 h-8 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <span className={`material-symbols-outlined text-signal-red text-[18px]`}>{notif.icon}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-md text-charcoal font-medium text-xs">{notif.title}</span>
                        <span className="font-body-sm text-slate-muted text-xs mt-1">{notif.message}</span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="px-5 py-10 flex flex-col items-center text-center">
                    <span className="material-symbols-outlined text-[32px] text-silver-gray mb-3">notifications_off</span>
                    <p className="font-body-sm text-slate-muted">No new notifications</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="h-6 w-px bg-silver-gray"></div>
        <div className="relative" ref={menuRef}>
          <button
            aria-expanded={isMenuOpen}
            aria-haspopup="menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex items-center gap-2 cursor-pointer group p-1 rounded-sm hover:bg-silver-light transition-colors outline-none"
          >
            <div className="w-8 h-8 rounded-sm bg-charcoal text-white flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
            <span className="material-symbols-outlined text-slate-muted text-[18px] group-hover:text-charcoal transition-colors">expand_more</span>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-sm shadow-md border border-silver-gray py-2 z-50">
              <div className="px-5 py-3 border-b border-silver-gray mb-2">
                <p className="font-label-md text-charcoal truncate tracking-wide font-medium">{appUser?.name || user?.name || 'User'}</p>
                <p className="font-body-sm text-slate-muted truncate mt-1 text-xs">{appUser?.email || user?.email || ''}</p>
              </div>

              <div className="py-2 border-b border-border-subtle">
                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">person</span>
                  Profile
                </Link>
                <Link
                  to="/onboarding?mode=edit"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                  Edit Onboarding Details
                </Link>
                <Link
                  to="/resume"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">description</span>
                  Resume Intelligence
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex flex-col focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[18px]">track_changes</span>
                    Career Goal
                  </div>
                  {(careerGoal && careerGoal !== 'Not set') && (
                    <span className="text-text-tertiary text-[12px] ml-[30px] mt-1 truncate">{careerGoal}</span>
                  )}
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">settings</span>
                  Settings
                </Link>
              </div>

              <div className="py-3 border-b border-border-subtle px-5">
                <div className="flex items-center justify-between">
                  <span className="font-body-sm text-text-secondary">Profile Completion</span>
                  <span className="font-label-sm tracking-widest text-primary">{profileCompletion}%</span>
                </div>
              </div>

              <div className="py-2 border-b border-border-subtle">
                <Link
                  to="/help"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-5 py-2 font-body-sm text-text-secondary hover:bg-surface-container-low hover:text-text-primary transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">help</span>
                  Help & About
                </Link>
              </div>

              <div className="py-2">
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    if (logout) logout();
                  }}
                  className="w-full text-left px-5 py-2 font-label-md text-error hover:bg-error-container transition-colors flex items-center gap-3 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
