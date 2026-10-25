import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import OnboardingLayout from './layouts/OnboardingLayout';

import LandingPage from './landing/LandingPage';
import SignInPage from './pages/SignInPage';
import RegisterPage from './pages/RegisterPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import StudentProfilePage from './pages/StudentProfilePage';
import CareerIntelligenceProfilePage from './pages/CareerIntelligenceProfilePage';
import ResumeIntelligencePage from './pages/ResumeIntelligencePage';
import GitHubIntelligencePage from './pages/GitHubIntelligencePage';
import InternshipDiscoveryPage from './pages/InternshipDiscoveryPage';
import InternshipDetailsPage from './pages/InternshipDetailsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import SavedInternshipsPage from './pages/SavedInternshipsPage';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage';
import SkillGapAnalysisPage from './pages/SkillGapAnalysisPage';
import CareerRoadmapPage from './pages/CareerRoadmapPage';
import RecruitingVelocityPage from './pages/RecruitingVelocityPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

import HelpPage from './pages/HelpPage';

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      
      <Route element={<OnboardingLayout />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
      </Route>
      
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<StudentProfilePage />} />
        <Route path="/career-profile" element={<CareerIntelligenceProfilePage />} />
        <Route path="/resume" element={<ResumeIntelligencePage />} />
        <Route path="/github" element={<GitHubIntelligencePage />} />
        <Route path="/internships" element={<InternshipDiscoveryPage />} />
        <Route path="/internships/:id" element={<InternshipDetailsPage />} />
        <Route path="/saved-internships" element={<SavedInternshipsPage />} />
        <Route path="/applications" element={<ApplicationTrackerPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/skill-gaps" element={<SkillGapAnalysisPage />} />
        <Route path="/career-roadmap" element={<CareerRoadmapPage />} />
        <Route path="/infographics/recruiting-velocity" element={<RecruitingVelocityPage />} />
        <Route path="/recruiting-velocity" element={<Navigate to="/infographics/recruiting-velocity" replace />} />
        <Route path="/settings" element={<AccountSettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;