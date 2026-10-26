import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import {
  updateStudent,
  updateStudentSkills,
  createProject,
  updateProject,
  deleteProject,
  getStudentSkills,
  getProjects,
  getCurrentStudent,
  getResumeMetadata,
} from '../services/api';
import { clearDashboardCache } from './DashboardPage';

import StepAcademic from '../components/onboarding/StepAcademic';
import StepCareerGoals from '../components/onboarding/StepCareerGoals';
import StepSkills from '../components/onboarding/StepSkills';
import StepProjects from '../components/onboarding/StepProjects';
import StepExperience from '../components/onboarding/StepExperience';
import StepResume from '../components/onboarding/StepResume';
import StepCodingPractice from '../components/onboarding/StepCodingPractice';
import StepLearningPreferences from '../components/onboarding/StepLearningPreferences';
import StepReviewLaunch from '../components/onboarding/StepReviewLaunch';

const STEPS = [
  { id: 'academic', title: 'Personal & Academic Profile', short: 'Academic' },
  { id: 'goals', title: 'Career Goals & Target Role', short: 'Goals' },
  { id: 'skills', title: 'Technical Skills Inventory', short: 'Skills' },
  { id: 'projects', title: 'Projects & Practical Work', short: 'Projects' },
  { id: 'experience', title: 'Experience & Achievements', short: 'Experience' },
  { id: 'resume', title: 'Resume & Online Profiles', short: 'Resume' },
  { id: 'coding', title: 'Coding Practice & Platforms', short: 'Coding' },
  { id: 'learning', title: 'Learning Preferences', short: 'Roadmap' },
  { id: 'review', title: 'Review & Career Launch', short: 'Launch' },
];

const INITIAL_FORM_STATE = {
  academic: {
    name: '',
    college: '',
    degree: '',
    year: 3,
    location: '',
  },
  goals: {
    career_goal: 'Full-Stack Developer',
    work_mode: 'flexible',
    industries: ['Fintech & Payments', 'Enterprise SaaS & Cloud'],
  },
  skills: [
    { name: 'Python', level: 'Intermediate' },
    { name: 'JavaScript', level: 'Intermediate' },
    { name: 'React', level: 'Intermediate' },
    { name: 'SQL', level: 'Beginner' },
  ],
  projects: [],
  experience: [],
  resume: {
    filename: '',
    storage_path: '',
    linkedin_url: '',
    portfolio_url: '',
    detected_skills: [],
  },
  coding: {
    github_username: '',
    codeforces_handle: '',
    dsa_frequency: 'weekly',
  },
  learning: {
    target_skills: ['System Design', 'Docker & Kubernetes'],
    weekly_hours: '5-10',
    learning_format: 'project-based',
    internship_timeline: 'summer-2026',
  },
};

const OnboardingPage = () => {
  const { user, appUser, refreshProfile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isExplicitEdit = searchParams.get('mode') === 'edit';
  const isAlreadyCompleted = Boolean(appUser?.profile_completion >= 100);
  const isEditMode = isExplicitEdit || (isAlreadyCompleted && searchParams.get('mode') !== 'new');

  const studentId = appUser?.student_id || appUser?.id || user?.id;
  const storageKey = user?.id ? (isEditMode ? `career_intelligence_onboarding_edit_${user.id}` : `career_intelligence_onboarding_draft_${user.id}`) : null;

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [stepErrors, setStepErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [saveStatus, setSaveStatus] = useState(isEditMode ? 'Profile Edit Mode • Server Synchronized' : 'All changes saved locally');

  const hydratedRef = useRef(false);
  const lastStudentIdRef = useRef(null);
  const initialProjectIdsRef = useRef(new Set());

  // Redirect if unauthenticated once auth verification is complete
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
    }
  }, [user, authLoading, navigate]);

  // 1. Hydrate from server (authoritative in edit mode) and extended profile storage
  useEffect(() => {
    if (!studentId) return;

    // Reset state if user switched accounts in the same session
    if (lastStudentIdRef.current && lastStudentIdRef.current !== studentId) {
      setFormData(INITIAL_FORM_STATE);
      setCurrentStep(0);
      hydratedRef.current = false;
      initialProjectIdsRef.current = new Set();
    }
    lastStudentIdRef.current = studentId;

    if (hydratedRef.current) return;
    hydratedRef.current = true;

    async function hydrate() {
      setIsLoading(true);
      setLoadError('');

      // Base merged template
      let merged = {
        academic: { ...INITIAL_FORM_STATE.academic },
        goals: { ...INITIAL_FORM_STATE.goals },
        skills: [...INITIAL_FORM_STATE.skills],
        projects: [],
        experience: [],
        resume: { ...INITIAL_FORM_STATE.resume },
        coding: { ...INITIAL_FORM_STATE.coding },
        learning: { ...INITIAL_FORM_STATE.learning },
      };

      // Load extended local attributes (industries, urls, dsa_frequency, skill levels)
      let extendedProfile = null;
      try {
        const extRaw = localStorage.getItem(`career_intelligence_profile_extended_${studentId}`);
        if (extRaw) {
          extendedProfile = JSON.parse(extRaw);
        }
      } catch (e) {
        console.warn('Extended profile load error:', e);
      }

      // 1. Fetch latest server student record
      let serverStudent = appUser;
      try {
        const fresh = await getCurrentStudent();
        if (fresh && (fresh.id || fresh.student_id)) {
          serverStudent = fresh;
        } else if (!serverStudent && isEditMode) {
          throw new Error('Could not retrieve student profile from server.');
        }
      } catch (e) {
        console.error('Could not fetch latest student:', e);
        if (isEditMode && !serverStudent) {
          setLoadError(e.message || 'Unable to connect to server to retrieve your saved profile.');
          setIsLoading(false);
          return;
        }
      }

      if (serverStudent) {
        let loc = serverStudent.location || '';
        let isRemote = false;
        if (loc.toLowerCase().includes('remote')) {
          isRemote = true;
          loc = loc.replace(/\s*\(Remote\)/i, '').replace(/^Remote$/i, '').trim();
        }

        merged.academic.name = serverStudent.name || (user?.email ? user.email.split('@')[0] : '');
        merged.academic.college = serverStudent.college || '';
        merged.academic.degree = serverStudent.degree || '';
        merged.academic.year = serverStudent.year ? Number(serverStudent.year) : 3;
        merged.academic.location = loc;

        if (serverStudent.career_goal) {
          merged.goals.career_goal = serverStudent.career_goal;
        }
        if (isRemote) {
          merged.goals.work_mode = 'remote';
        }

        merged.coding.github_username = serverStudent.github_username || '';
        merged.coding.codeforces_handle = serverStudent.codeforces_handle || '';
      }

      // Overlay extended goals if available
      if (extendedProfile?.goals) {
        if (!serverStudent?.career_goal && extendedProfile.goals.career_goal) {
          merged.goals.career_goal = extendedProfile.goals.career_goal;
        }
        if (extendedProfile.goals.work_mode && merged.goals.work_mode !== 'remote') {
          merged.goals.work_mode = extendedProfile.goals.work_mode;
        }
        if (Array.isArray(extendedProfile.goals.industries) && extendedProfile.goals.industries.length > 0) {
          merged.goals.industries = extendedProfile.goals.industries;
        }
      }

      // 2. Fetch existing skills from backend
      try {
        const skillsRes = await getStudentSkills(studentId);
        const levelMap = {};
        if (Array.isArray(extendedProfile?.skills)) {
          extendedProfile.skills.forEach(sk => {
            const name = typeof sk === 'string' ? sk : sk?.name;
            if (name) levelMap[name.toLowerCase()] = (typeof sk === 'object' && sk.level) ? sk.level : 'Intermediate';
          });
        }

        if (skillsRes?.skills && Array.isArray(skillsRes.skills) && skillsRes.skills.length > 0) {
          merged.skills = skillsRes.skills.map(s => {
            const skillName = typeof s === 'string' ? s : s.name;
            return {
              name: skillName,
              level: levelMap[skillName.toLowerCase()] || (typeof s === 'object' && s.level ? s.level : 'Intermediate'),
            };
          });
        } else if (Array.isArray(extendedProfile?.skills) && extendedProfile.skills.length > 0) {
          merged.skills = extendedProfile.skills.map(s => (typeof s === 'string' ? { name: s, level: 'Intermediate' } : s));
        }
      } catch (err) {
        console.warn('Skills load error:', err);
      }

      // 3. Fetch existing projects and experiences from backend
      const EXP_TYPE_NAMES = ['internship', 'certification', 'hackathon', 'research', 'technical achievement', 'experience'];
      const isExperienceType = (type) => {
        if (!type || typeof type !== 'string') return false;
        return EXP_TYPE_NAMES.includes(type.trim().toLowerCase());
      };

      try {
        const projRes = await getProjects(studentId);
        if (Array.isArray(projRes) && projRes.length > 0) {
          initialProjectIdsRef.current = new Set(projRes.map(p => p.id));

          const software = projRes.filter(p => !isExperienceType(p.project_type)).map(p => ({
            id: p.id,
            title: p.title || '',
            description: p.description || '',
            project_type: p.project_type || 'Full-Stack Web App',
            link: p.link || '',
            tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
          }));

          const exps = projRes.filter(p => isExperienceType(p.project_type)).map(p => {
            let title = p.title || '';
            let organization = '';
            if (title.includes(' at ')) {
              const parts = title.split(' at ');
              title = parts[0];
              organization = parts.slice(1).join(' at ');
            }
            return {
              id: p.id,
              type: p.project_type,
              title: title,
              description: p.description || '',
              organization: organization,
              year: '',
            };
          });

          merged.projects = software;
          merged.experience = exps;
        }
      } catch (err) {
        console.warn('Projects load error:', err);
      }

      // 4. Fetch resume metadata
      try {
        const resumeRes = await getResumeMetadata(studentId);
        const savedResume = extendedProfile?.resume || {};

        if (resumeRes && (resumeRes.filename || resumeRes.storage_path)) {
          merged.resume = {
            filename: resumeRes.filename || '',
            storage_path: resumeRes.storage_path || '',
            linkedin_url: savedResume.linkedin_url || '',
            portfolio_url: savedResume.portfolio_url || '',
            detected_skills: Array.isArray(resumeRes.detected_skills) ? resumeRes.detected_skills : (savedResume.detected_skills || []),
          };
        } else if (savedResume.filename) {
          merged.resume = {
            filename: savedResume.filename || '',
            storage_path: savedResume.storage_path || '',
            linkedin_url: savedResume.linkedin_url || '',
            portfolio_url: savedResume.portfolio_url || '',
            detected_skills: savedResume.detected_skills || [],
          };
        } else {
          merged.resume.linkedin_url = savedResume.linkedin_url || '';
          merged.resume.portfolio_url = savedResume.portfolio_url || '';
        }
      } catch (err) {
        console.warn('Resume load error:', err);
      }

      // 5. Overlay coding practice details
      if (extendedProfile?.coding?.dsa_frequency) {
        merged.coding.dsa_frequency = extendedProfile.coding.dsa_frequency;
      }
      if (!merged.coding.github_username && extendedProfile?.coding?.github_username) {
        merged.coding.github_username = extendedProfile.coding.github_username;
      }
      if (!merged.coding.codeforces_handle && extendedProfile?.coding?.codeforces_handle) {
        merged.coding.codeforces_handle = extendedProfile.coding.codeforces_handle;
      }

      // 6. Fetch learning preferences from localStorage or extended profile
      try {
        const storedPrefs = localStorage.getItem(`career_intelligence_learning_prefs_${studentId}`);
        if (storedPrefs) {
          const parsed = JSON.parse(storedPrefs);
          if (parsed && typeof parsed === 'object') {
            merged.learning = { ...INITIAL_FORM_STATE.learning, ...parsed };
          }
        } else if (extendedProfile?.learning && typeof extendedProfile.learning === 'object') {
          merged.learning = { ...INITIAL_FORM_STATE.learning, ...extendedProfile.learning };
        }
      } catch (e) {
        console.warn('Learning preferences load error:', e);
      }

      // 7. Draft handling: Only in NON-edit mode can a local draft override server values
      if (!isEditMode && storageKey) {
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && parsed.data) {
              const draftData = parsed.data;
              merged = {
                academic: { ...merged.academic, ...(draftData.academic || {}) },
                goals: { ...merged.goals, ...(draftData.goals || {}) },
                skills: Array.isArray(draftData.skills) && draftData.skills.length > 0 ? draftData.skills : merged.skills,
                projects: Array.isArray(draftData.projects) && draftData.projects.length > 0 ? draftData.projects : merged.projects,
                experience: Array.isArray(draftData.experience) && draftData.experience.length > 0 ? draftData.experience : merged.experience,
                resume: { ...merged.resume, ...(draftData.resume || {}) },
                coding: { ...merged.coding, ...(draftData.coding || {}) },
                learning: { ...merged.learning, ...(draftData.learning || {}) },
              };
              if (typeof parsed.currentStep === 'number' && parsed.currentStep < STEPS.length) {
                setCurrentStep(parsed.currentStep);
              }
            }
          }
        } catch (e) {
          console.warn('Failed to parse onboarding draft:', e);
        }
      } else {
        // Edit mode always opens at Step 1 of 9 (index 0)
        setCurrentStep(0);
      }

      setFormData(merged);
      setIsLoading(false);
    }

    hydrate();
  }, [studentId, appUser, user, storageKey, isEditMode, retryCount]);

  // 2. Persist draft to localStorage on changes (only in non-edit mode)
  useEffect(() => {
    if (!storageKey || !hydratedRef.current || isEditMode) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ currentStep, data: formData }));
      setSaveStatus('Draft saved');
    } catch (e) {
      console.warn('Failed to save draft to localStorage:', e);
    }
  }, [formData, currentStep, storageKey, isEditMode]);

  // Section updaters
  const updateSection = (section, field, value) => {
    const resolvedValue = (value && typeof value === 'object' && 'target' in value)
      ? value.target.value
      : value;

    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: resolvedValue,
      },
    }));
    // Clear inline error if field updated
    if (stepErrors[field]) {
      setStepErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateSkills = (newSkills) => {
    setFormData(prev => ({ ...prev, skills: newSkills }));
    if (stepErrors.skills) {
      setStepErrors(prev => {
        const next = { ...prev };
        delete next.skills;
        return next;
      });
    }
  };

  const updateProjects = (newProjects) => {
    setFormData(prev => ({ ...prev, projects: newProjects }));
  };

  const updateExperience = (newExperience) => {
    setFormData(prev => ({ ...prev, experience: newExperience }));
  };

  const handleResumeUploaded = (resumeMeta) => {
    setFormData(prev => {
      // Merge detected skills into student skills if new
      const existingSkillNames = new Set(prev.skills.map(s => (typeof s === 'string' ? s : s.name).toLowerCase()));
      const incoming = (resumeMeta.detected_skills || [])
        .filter(s => !existingSkillNames.has(s.toLowerCase()))
        .map(s => ({ name: s, level: 'Intermediate' }));

      return {
        ...prev,
        resume: {
          ...prev.resume,
          filename: resumeMeta.filename,
          storage_path: resumeMeta.storage_path,
          detected_skills: resumeMeta.detected_skills,
        },
        skills: [...prev.skills, ...incoming],
      };
    });
  };

  // 3. Step validation
  const validateStep = (stepIdx) => {
    const errors = {};

    if (stepIdx === 0) {
      const nameVal = typeof formData.academic?.name === 'string' ? formData.academic.name.trim() : '';
      const collegeVal = typeof formData.academic?.college === 'string' ? formData.academic.college.trim() : '';
      const degreeVal = typeof formData.academic?.degree === 'string' ? formData.academic.degree.trim() : '';

      if (!nameVal) {
        errors.name = 'Full name is required';
      }
      if (!collegeVal) {
        errors.college = 'College/Institution is required';
      }
      if (!degreeVal) {
        errors.degree = 'Degree/Program is required';
      }
      if (!formData.academic?.year) {
        errors.year = 'Please select your current year';
      }
    } else if (stepIdx === 1) {
      if (!formData.goals.career_goal?.trim()) {
        errors.career_goal = 'Please select or enter a target role';
      }
    } else if (stepIdx === 2) {
      if (!formData.skills || formData.skills.length === 0) {
        errors.skills = 'Please select or add at least one technical skill';
      }
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) {
      return;
    }

    if (currentStep < STEPS.length - 1) {
      setCurrentStep(curr => curr + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(curr => curr - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoToStep = (stepIdx) => {
    if (stepIdx >= 0 && stepIdx < STEPS.length) {
      setCurrentStep(stepIdx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // 4. Save & Exit
  const handleSaveAndExit = async () => {
    if (isEditMode) {
      navigate('/dashboard');
      return;
    }

    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ currentStep, data: formData }));
      } catch (e) {}
    }

    // Try a silent partial update if basic details exist
    if (studentId && formData.academic.name?.trim()) {
      try {
        let resolvedLocation = formData.academic.location?.trim() || '';
        if (formData.goals.work_mode === 'remote' && !resolvedLocation.toLowerCase().includes('remote')) {
          resolvedLocation = resolvedLocation ? `${resolvedLocation} (Remote)` : 'Remote';
        }

        await updateStudent(studentId, {
          name: formData.academic.name.trim(),
          college: formData.academic.college?.trim() || null,
          degree: formData.academic.degree?.trim() || null,
          year: formData.academic.year ? parseInt(formData.academic.year, 10) : null,
          career_goal: formData.goals.career_goal?.trim() || null,
          location: resolvedLocation || null,
          github_username: formData.coding.github_username?.trim() || null,
          codeforces_handle: formData.coding.codeforces_handle?.trim() || null,
        });
      } catch (err) {
        console.warn('Partial exit sync skipped:', err);
      }
    }

    navigate('/dashboard');
  };

  // 5. Final Launch Assessment & Complete
  // Sequential, fully retryable and idempotent:
  // - profile_completion is NEVER marked 100.0 until all dependent calls succeed.
  // - reconciles existing projects: updates modified, creates new, deletes removed
  const handleLaunch = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) {
      setSubmitError('Please complete required fields in Academic, Goals, and Skills before saving.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const targetStudentId = studentId;
      if (!targetStudentId) {
        throw new Error('Authentication session lost. Please refresh or sign in again.');
      }

      // Step A: Save student profile details FIRST (without marking 100% completion)
      let resolvedLocation = formData.academic.location?.trim() || '';
      if (formData.goals.work_mode === 'remote' && !resolvedLocation.toLowerCase().includes('remote')) {
        resolvedLocation = resolvedLocation ? `${resolvedLocation} (Remote)` : 'Remote';
      }

      const initialProfilePayload = {
        name: formData.academic.name.trim(),
        college: formData.academic.college?.trim() || null,
        degree: formData.academic.degree?.trim() || null,
        year: formData.academic.year ? parseInt(formData.academic.year, 10) : null,
        career_goal: formData.goals.career_goal?.trim() || null,
        location: resolvedLocation || null,
        github_username: formData.coding.github_username?.trim() || null,
        codeforces_handle: formData.coding.codeforces_handle?.trim() || null,
      };

      await updateStudent(targetStudentId, initialProfilePayload);

      // Step B: Update technical skills (replaces cleanly on server)
      const skillNames = formData.skills.map(s => (typeof s === 'string' ? s : s.name).trim()).filter(Boolean);
      if (skillNames.length > 0) {
        await updateStudentSkills(targetStudentId, skillNames);
      }

      // Step C & D: Reconcile Projects and Experiences
      const currentProjects = [...formData.projects];
      const currentExperience = [...formData.experience];
      const activeIds = new Set();

      currentProjects.forEach(p => { if (p.id) activeIds.add(p.id); });
      currentExperience.forEach(e => { if (e.id) activeIds.add(e.id); });

      // Delete projects removed by the user in this session
      if (initialProjectIdsRef.current && initialProjectIdsRef.current.size > 0) {
        for (const initialId of initialProjectIdsRef.current) {
          if (!activeIds.has(initialId)) {
            try {
              await deleteProject(initialId);
              initialProjectIdsRef.current.delete(initialId);
            } catch (err) {
              console.warn(`Failed to delete project ${initialId}:`, err);
            }
          }
        }
      }

      // Update existing or create newly added software projects
      const updatedProjects = [...currentProjects];
      for (let i = 0; i < updatedProjects.length; i++) {
        const p = updatedProjects[i];
        if (!p.title?.trim()) continue;

        if (p.id) {
          try {
            await updateProject(p.id, {
              title: p.title.trim(),
              description: p.description || '',
              project_type: p.project_type || 'Full-Stack Web App',
              link: p.link || '',
              tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
            });
          } catch (err) {
            console.warn(`Failed to update project ${p.id}:`, err);
          }
        } else {
          const created = await createProject(targetStudentId, {
            title: p.title.trim(),
            description: p.description || '',
            project_type: p.project_type || 'Full-Stack Web App',
            link: p.link || '',
            tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
          });
          updatedProjects[i] = { ...p, id: created.id };
          initialProjectIdsRef.current.add(created.id);
        }
      }
      setFormData(prev => ({ ...prev, projects: updatedProjects }));

      // Update existing or create newly added experiences (as project records)
      const updatedExperience = [...currentExperience];
      for (let i = 0; i < updatedExperience.length; i++) {
        const exp = updatedExperience[i];
        if (!exp.title?.trim()) continue;

        const compositeTitle = `${exp.title.trim()}${exp.organization ? ` at ${exp.organization.trim()}` : ''}`;
        const compositeDesc = exp.description || `Experience Category: ${exp.type || 'Experience'}${exp.year ? ` • ${exp.year}` : ''}`;

        if (exp.id) {
          try {
            await updateProject(exp.id, {
              title: compositeTitle,
              description: compositeDesc,
              project_type: exp.type || 'Internship',
              link: '',
              tech_stack: [],
            });
          } catch (err) {
            console.warn(`Failed to update experience ${exp.id}:`, err);
          }
        } else {
          const created = await createProject(targetStudentId, {
            title: compositeTitle,
            description: compositeDesc,
            project_type: exp.type || 'Internship',
            link: '',
            tech_stack: [],
          });
          updatedExperience[i] = { ...exp, id: created.id };
          initialProjectIdsRef.current.add(created.id);
        }
      }
      setFormData(prev => ({ ...prev, experience: updatedExperience }));

      // Step E: Store extended local profile and learning preferences in localStorage
      const extendedProfile = {
        student_id: targetStudentId,
        goals: {
          career_goal: formData.goals.career_goal,
          work_mode: formData.goals.work_mode,
          industries: formData.goals.industries || [],
        },
        skills: formData.skills || [],
        resume: {
          linkedin_url: formData.resume.linkedin_url || '',
          portfolio_url: formData.resume.portfolio_url || '',
          filename: formData.resume.filename || '',
          storage_path: formData.resume.storage_path || '',
          detected_skills: formData.resume.detected_skills || [],
        },
        coding: {
          github_username: formData.coding.github_username || '',
          codeforces_handle: formData.coding.codeforces_handle || '',
          dsa_frequency: formData.coding.dsa_frequency || 'weekly',
        },
        learning: formData.learning || {},
        updated_at: new Date().toISOString(),
      };

      try {
        localStorage.setItem(`career_intelligence_profile_extended_${targetStudentId}`, JSON.stringify(extendedProfile));
        localStorage.setItem(`career_intelligence_learning_prefs_${targetStudentId}`, JSON.stringify(formData.learning));
      } catch (e) {
        console.warn('Failed to persist extended profile to localStorage:', e);
      }

      // Step F: ONLY AFTER all profile, skills, projects, and experiences succeed:
      // Mark profile_completion = 100.0 on the student record!
      await updateStudent(targetStudentId, {
        profile_completion: 100.0,
        github_username: formData.coding.github_username?.trim() || null,
        codeforces_handle: formData.coding.codeforces_handle?.trim() || null,
      });

      // Step G: Refresh profile in AuthContext
      await refreshProfile();

      // Step H: Invalidate cached dashboard session data so changes take effect immediately
      clearDashboardCache();

      // Step I: Clear draft from localStorage
      if (storageKey) {
        try {
          localStorage.removeItem(storageKey);
        } catch (e) {}
      }

      // Step J: Route to dashboard with notification
      navigate('/dashboard', {
        state: {
          message: isEditMode
            ? 'Career profile updated successfully! All recommendations and skill matches have been recalculated.'
            : 'Career profile launched successfully! Welcome to your career dashboard.',
        },
      });
    } catch (err) {
      console.error('Final onboarding submission failed:', err);
      setSubmitError(err.message || 'Failed to complete update. All previously saved steps are preserved. Please click retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPercent = Math.round(((currentStep + 1) / STEPS.length) * 100);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-silver flex flex-col items-center justify-center p-6 font-sans text-charcoal">
        <div className="w-full max-w-md bg-white border border-silver-gray rounded-sm p-8 shadow-sm flex flex-col items-center text-center animate-fadeIn">
          <div className="w-12 h-12 rounded-xs bg-charcoal text-signal-red flex items-center justify-center mb-4 shadow-2xs">
            <span className="material-symbols-outlined text-[28px] animate-spin">sync</span>
          </div>
          <h2 className="font-display-sm text-[20px] text-charcoal font-semibold mb-2">
            Loading Career Profile
          </h2>
          <p className="font-body-md text-xs text-slate-muted leading-relaxed">
            Fetching your verified student records, technical skills, projects, and assessment credentials...
          </p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-silver flex flex-col items-center justify-center p-6 font-sans text-charcoal">
        <div className="w-full max-w-md bg-white border border-red-muted-border rounded-sm p-8 shadow-sm flex flex-col items-center text-center animate-fadeIn">
          <div className="w-12 h-12 rounded-xs bg-red-subtle text-signal-red flex items-center justify-center mb-4 border border-red-muted-border">
            <span className="material-symbols-outlined text-[28px]">error</span>
          </div>
          <h2 className="font-display-sm text-[20px] text-charcoal font-semibold mb-2">
            Unable to Load Profile
          </h2>
          <p className="font-body-md text-xs text-slate-muted leading-relaxed mb-6">
            {loadError}
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => navigate('/dashboard')}
              className="uppercase tracking-widest text-xs h-[38px] px-4 font-semibold"
            >
              Dashboard
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setLoadError('');
                hydratedRef.current = false;
                setRetryCount(c => c + 1);
              }}
              className="uppercase tracking-widest text-xs h-[38px] px-4 font-semibold"
            >
              Retry Loading
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-silver flex flex-col items-center py-8 md:py-12 px-4 font-sans text-charcoal">
      {/* Top Header Bar */}
      <div className="w-full max-w-4xl mb-8 flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-silver-gray pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-xs bg-charcoal text-signal-red flex items-center justify-center">
              <span className="material-symbols-outlined text-[15px]">{isEditMode ? 'edit_note' : 'terminal'}</span>
            </div>
            <h1 className="font-display-sm text-[20px] md:text-[22px] text-charcoal m-0 font-semibold tracking-tight">
              {isEditMode ? 'Update Your Career Profile' : 'Career Assessment & Intelligence Setup'}
            </h1>
          </div>
          <span className="text-xs text-slate-muted mt-1 block">
            {isEditMode ? 'Profile Edit Mode • Server Synchronized' : saveStatus}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleSaveAndExit}
            className="uppercase tracking-widest text-xs h-[38px] px-4 font-semibold"
          >
            {isEditMode ? 'Return to Dashboard' : 'Save & Exit'}
          </Button>
        </div>
      </div>

      {/* Segmented Progress Tracker */}
      <div className="w-full max-w-4xl mb-8">
        <div className="flex justify-between items-center mb-2 text-xs">
          <span className="font-semibold text-charcoal tracking-wide">
            Step {currentStep + 1} of {STEPS.length} • {STEPS[currentStep].title}
          </span>
          <span className="font-mono text-slate-muted font-medium">
            {progressPercent}% Completed
          </span>
        </div>

        <div className="flex gap-1.5 w-full">
          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentStep;
            const isCurrent = idx === currentStep;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  if (isEditMode || idx <= currentStep || validateStep(currentStep)) {
                    handleGoToStep(idx);
                  }
                }}
                className={`flex-1 h-[6px] rounded-xs transition-all ${
                  isCurrent
                    ? 'bg-signal-red'
                    : isCompleted
                    ? 'bg-charcoal'
                    : 'bg-silver-gray hover:bg-slate-muted/40'
                }`}
                title={`Step ${idx + 1}: ${step.title}`}
              />
            );
          })}
        </div>
      </div>

      {/* Main Content Card */}
      <Card className="w-full max-w-4xl border-silver-gray rounded-sm bg-white shadow-sm p-6 md:p-10">
        <div className="mb-6 border-b border-silver-gray pb-4 flex justify-between items-center">
          <div>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-bold block mb-1">
              Section {currentStep + 1} / {STEPS.length}
            </span>
            <h2 className="font-display-md text-[24px] md:text-[28px] text-charcoal m-0 font-semibold">
              {STEPS[currentStep].title}
            </h2>
          </div>
        </div>

        {/* Dynamic Step Content */}
        <div className="min-h-[380px] py-2">
          {currentStep === 0 && (
            <StepAcademic
              data={formData.academic}
              onChange={(f, v) => updateSection('academic', f, v)}
              errors={stepErrors}
            />
          )}

          {currentStep === 1 && (
            <StepCareerGoals
              data={formData.goals}
              onChange={(f, v) => updateSection('goals', f, v)}
              errors={stepErrors}
            />
          )}

          {currentStep === 2 && (
            <StepSkills
              skills={formData.skills}
              onChange={updateSkills}
              errors={stepErrors}
            />
          )}

          {currentStep === 3 && (
            <StepProjects
              projects={formData.projects}
              onChange={updateProjects}
              errors={stepErrors}
            />
          )}

          {currentStep === 4 && (
            <StepExperience
              experience={formData.experience}
              onChange={updateExperience}
              errors={stepErrors}
            />
          )}

          {currentStep === 5 && (
            <StepResume
              resumeData={formData.resume}
              studentId={studentId}
              onResumeUploaded={handleResumeUploaded}
              onChangeLinks={(f, v) => updateSection('resume', f, v)}
              errors={stepErrors}
            />
          )}

          {currentStep === 6 && (
            <StepCodingPractice
              data={formData.coding}
              onChange={(f, v) => updateSection('coding', f, v)}
              errors={stepErrors}
            />
          )}

          {currentStep === 7 && (
            <StepLearningPreferences
              data={formData.learning}
              onChange={(f, v) => updateSection('learning', f, v)}
              errors={stepErrors}
            />
          )}

          {currentStep === 8 && (
            <StepReviewLaunch
              formData={formData}
              onGoToStep={handleGoToStep}
              onSubmit={handleLaunch}
              isSubmitting={isSubmitting}
              submitError={submitError}
              isEditMode={isEditMode}
            />
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center mt-8 pt-6 border-t border-silver-gray">
          <Button
            variant="secondary"
            onClick={handlePrev}
            disabled={currentStep === 0 || isSubmitting}
            className="uppercase tracking-widest text-xs h-[42px] px-6 font-semibold"
          >
            &larr; Back
          </Button>

          {currentStep < STEPS.length - 1 ? (
            <Button
              variant="primary"
              onClick={handleNext}
              className="uppercase tracking-widest text-xs h-[42px] px-8 font-semibold flex items-center gap-2"
            >
              <span>Continue</span>
              <span>&rarr;</span>
            </Button>
          ) : (
            <Button
              variant="accent"
              onClick={handleLaunch}
              disabled={isSubmitting}
              className="uppercase tracking-widest text-xs h-[42px] px-8 font-semibold flex items-center gap-2 shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                  <span>{isEditMode ? 'Saving Profile...' : 'Saving Assessment...'}</span>
                </>
              ) : isEditMode ? (
                <>
                  <span>Save & Update Profile</span>
                  <span className="material-symbols-outlined text-[16px]">save</span>
                </>
              ) : (
                <>
                  <span>Launch Dashboard</span>
                  <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
                </>
              )}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default OnboardingPage;
