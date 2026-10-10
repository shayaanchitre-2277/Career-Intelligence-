/**
 * API Service Layer
 * -----------------
 * Central module for all FastAPI backend communication.
 * Uses the browser fetch API — no extra dependencies needed.
 */

import { supabase } from '../lib/supabase';

const API_BASE_URL = "http://localhost:8000";

async function getHeaders() {
  const headers = { "Content-Type": "application/json" };
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    headers["Authorization"] = `Bearer ${session.access_token}`;
  }
  return headers;
}

/**
 * Generic GET request helper.
 * @param {string} path  - API path, e.g. "/api/internships/"
 * @returns {Promise<any>}
 */
async function get(path) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers
  });
  if (!response.ok) {
    let msg = `API request failed: ${response.status} ${response.statusText}`;
    try { const d = await response.json(); if(d.detail) msg = d.detail; } catch (e) {}
    throw new Error(msg);
  }
  return response.json();
}

/**
 * Generic POST request helper.
 * @param {string} path  - API path
 * @param {object} body  - Request body (will be JSON-stringified)
 * @returns {Promise<any>}
 */
async function post(path, body) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let msg = `API request failed: ${response.status} ${response.statusText}`;
    try { const d = await response.json(); if(d.detail) msg = d.detail; } catch (e) {}
    throw new Error(msg);
  }
  return response.json();
}

/**
 * Generic PUT request helper.
 * @param {string} path  - API path
 * @param {object} body  - Request body (will be JSON-stringified)
 * @returns {Promise<any>}
 */
async function put(path, body) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let msg = `API request failed: ${response.status} ${response.statusText}`;
    try { const d = await response.json(); if(d.detail) msg = d.detail; } catch (e) {}
    throw new Error(msg);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

export async function registerStudent(data) {
  return post("/api/auth/register", data);
}

export async function getCurrentStudent() {
  return get("/api/auth/me");
}

// ---------------------------------------------------------------------------
// Internship API
// ---------------------------------------------------------------------------

/**
 * Fetch all internships from the backend.
 * @returns {Promise<Array>}
 */
export async function getInternships() {
  return get("/api/internships/");
}

/**
 * Fetch a single internship by its numeric ID.
 * @param {number|string} id
 * @returns {Promise<object>}
 */
export async function getInternshipById(id) {
  return get(`/api/internships/${id}`);
}

// ---------------------------------------------------------------------------
// Recommendations API
// ---------------------------------------------------------------------------

export async function getRecommendations(studentId) {
  return get(`/api/recommendations/${studentId}`);
}

// ---------------------------------------------------------------------------
// Student API
// ---------------------------------------------------------------------------

export async function getStudent(studentId) {
  return get(`/api/students/${studentId}`);
}

export async function updateStudent(studentId, studentData) {
  return put(`/api/students/${studentId}`, studentData);
}

export async function getStudentSkills(studentId) {
  return get(`/api/students/${studentId}/skills`);
}

export async function updateStudentSkills(studentId, skills) {
  return put(`/api/students/${studentId}/skills`, { skills });
}

// ---------------------------------------------------------------------------
// Projects API
// ---------------------------------------------------------------------------

export async function getProjects(studentId) {
  return get(`/api/students/${studentId}/projects`);
}

export async function createProject(studentId, project) {
  return post(`/api/students/${studentId}/projects`, project);
}

export async function updateProject(projectId, project) {
  return put(`/api/projects/${projectId}`, project);
}

export async function deleteProject(projectId) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: "DELETE",
    headers
  });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// Skill Gaps API
// ---------------------------------------------------------------------------

export async function getSkillGaps(studentId) {
  return get(`/api/skill-gaps/${studentId}`);
}

// ---------------------------------------------------------------------------
// Career Roadmap API
// ---------------------------------------------------------------------------

export async function getCareerRoadmap(studentId) {
  return get(`/api/career-roadmap/${studentId}`);
}

// ---------------------------------------------------------------------------
// Resume Analysis API
// ---------------------------------------------------------------------------

export async function analyzeResume(studentId, file) {
  const formData = new FormData();
  formData.append('file', file);

  const headers = await getHeaders();
  delete headers['Content-Type'];

  const response = await fetch(`${API_BASE_URL}/api/resume/analyze/${studentId}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `API request failed: ${response.status}`);
  }
  return response.json();
}

export async function analyzeAndUpdateResume(studentId, file) {
  const formData = new FormData();
  formData.append('file', file);

  const headers = await getHeaders();
  delete headers['Content-Type'];

  const response = await fetch(`${API_BASE_URL}/api/resume/analyze-and-update/${studentId}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `API request failed: ${response.status}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// Dashboard API
// ---------------------------------------------------------------------------

export async function getDashboard(studentId) {
  return get(`/api/dashboard/${studentId}`);
}

// ---------------------------------------------------------------------------
// GitHub Intelligence API
// ---------------------------------------------------------------------------

export async function getGitHubProfile(studentId) {
  return get(`/api/github/${studentId}`);
}

export async function updateGitHubUsername(studentId, github_username) {
  return put(`/api/github/${studentId}`, { github_username });
}

export async function addGitHubSkills(studentId, skills) {
  return post(`/api/github/${studentId}/skills`, { skills });
}

// ---------------------------------------------------------------------------
// Codeforces Intelligence API
// ---------------------------------------------------------------------------

export async function getCodeforcesProfile(studentId) {
  return get(`/api/codeforces/${studentId}`);
}

export async function updateCodeforcesHandle(studentId, codeforces_handle) {
  return put(`/api/codeforces/${studentId}`, { codeforces_handle });
}

export async function addCodeforcesSkills(studentId, skills) {
  return post(`/api/codeforces/${studentId}/skills`, { skills });
}

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

export async function healthCheck() {
  return get("/api/health");
}

export { API_BASE_URL };
// ---------------------------------------------------------------------------
// Saved Internships API
// ---------------------------------------------------------------------------

export async function getSavedInternships() {
  return get("/api/saved-internships/");
}

export async function saveInternship(internshipId) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}/api/saved-internships/${internshipId}`, {
    method: "POST",
    headers
  });
  if (!response.ok) {
    if (response.status === 409) {
      return; // Already saved
    }
    throw new Error('Failed to save internship');
  }
  return response.json();
}

export async function unsaveInternship(internshipId) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}/api/saved-internships/${internshipId}`, {
    method: "DELETE",
    headers
  });
  if (!response.ok) {
    throw new Error('Failed to unsave internship');
  }
  return true;
}
// ---------------------------------------------------------------------------
// Applications API
// ---------------------------------------------------------------------------

export async function getApplications() {
  return get("/api/applications/");
}


export async function createApplication(internshipId) {
  return post(`/api/applications/${internshipId}`, {});
}

export async function getApplication(internshipId) {
  return get(`/api/applications/${internshipId}`);
}

export async function updateApplication(internshipId, applicationData) {
  return put(`/api/applications/${internshipId}`, applicationData);
}

export async function deleteApplication(internshipId) {
  const headers = await getHeaders();
  const response = await fetch(`${API_BASE_URL}/api/applications/${internshipId}`, {
    method: "DELETE",
    headers
  });
  if (!response.ok) {
    throw new Error('Failed to delete application');
  }
  return true;
}
