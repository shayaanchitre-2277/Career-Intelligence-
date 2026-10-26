/**
 * API Service Layer
 * -----------------
 * Central module for all FastAPI backend communication.
 * Uses the browser fetch API — no extra dependencies needed.
 */

import { supabase } from '../lib/supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1'
    ? 'http://127.0.0.1:8000'
    : 'http://localhost:8000');

async function getHeaders(customHeaders = {}) {
  const headers = { "Content-Type": "application/json", ...customHeaders };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers["Authorization"] = `Bearer ${session.access_token}`;
    }
  } catch (e) {
    // If getting session fails, continue with anonymous headers
  }
  return headers;
}

/**
 * Core HTTP request handler with automatic token refresh, network error diagnostics, and clean JSON parsing.
 */
async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const initialHeaders = await getHeaders(options.headers || {});

  // If sending FormData, omit Content-Type so browser sets boundary automatically
  if (options.body instanceof FormData) {
    delete initialHeaders["Content-Type"];
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: initialHeaders,
    });
  } catch (netErr) {
    // Distinguish browser-level connection failures from HTTP responses
    throw new Error(`Unable to connect to backend API at ${API_BASE_URL}. Please ensure the server is running.`);
  }

  // Handle expired token: attempt one transparent refresh if unauthorized
  if (response.status === 401) {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (data?.session?.access_token) {
        const retryHeaders = {
          ...initialHeaders,
          "Authorization": `Bearer ${data.session.access_token}`
        };
        response = await fetch(url, {
          ...options,
          headers: retryHeaders,
        });
      }
    } catch (refreshErr) {
      // Refresh failed; proceed with original response status handling
    }
  }

  if (!response.ok) {
    let msg = `API request failed: ${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData?.detail) {
        msg = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
      }
    } catch (e) {
      // Non-JSON response body or empty
    }
    const err = new Error(msg);
    err.status = response.status;
    throw err;
  }

  // Handle empty bodies (204 No Content or zero-length responses)
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
}

/**
 * Generic GET request helper.
 * @param {string} path  - API path, e.g. "/api/internships/"
 * @returns {Promise<any>}
 */
async function get(path, options = {}) {
  return request(path, { method: "GET", ...options });
}

/**
 * Generic POST request helper.
 * @param {string} path  - API path
 * @param {object} body  - Request body (will be JSON-stringified)
 * @returns {Promise<any>}
 */
async function post(path, body, options = {}) {
  const isFormData = body instanceof FormData;
  return request(path, {
    method: "POST",
    body: isFormData ? body : JSON.stringify(body),
    ...options
  });
}

/**
 * Generic PUT request helper.
 * @param {string} path  - API path
 * @param {object} body  - Request body (will be JSON-stringified)
 * @returns {Promise<any>}
 */
async function put(path, body, options = {}) {
  const isFormData = body instanceof FormData;
  return request(path, {
    method: "PUT",
    body: isFormData ? body : JSON.stringify(body),
    ...options
  });
}

/**
 * Generic DELETE request helper.
 */
async function del(path, options = {}) {
  return request(path, { method: "DELETE", ...options });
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
  return del(`/api/projects/${projectId}`);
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

export async function toggleRoadmapTask(studentId, { internshipId, taskId, completed }) {
  return post('/api/career-roadmap/toggle-task', {
    student_id: studentId,
    internship_id: internshipId,
    task_id: taskId,
    completed: completed
  });
}

// ---------------------------------------------------------------------------
// Resume Analysis API
// ---------------------------------------------------------------------------

export async function analyzeResume(studentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  return post(`/api/resume/analyze/${studentId}`, formData);
}

export async function analyzeAndUpdateResume(studentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  return post(`/api/resume/analyze-and-update/${studentId}`, formData);
}

export async function getResumeMetadata(studentId) {
  try {
    return await get(`/api/resume/${studentId}`);
  } catch (e) {
    return null;
  }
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
// Real-time Event Notification Helper
// ---------------------------------------------------------------------------

export function notifyDataUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('career_intelligence:data_updated'));
  }
}

// ---------------------------------------------------------------------------
// Saved Internships API
// ---------------------------------------------------------------------------

export async function getSavedInternships() {
  return get("/api/saved-internships/");
}

export async function getSavedInternshipsRubric() {
  return get("/api/saved-internships/rubric");
}

export async function saveInternship(internshipId) {
  try {
    const res = await post(`/api/saved-internships/${internshipId}`, {});
    notifyDataUpdated();
    return res;
  } catch (err) {
    if (err.status === 409) {
      return null; // Already saved
    }
    throw err;
  }
}

export async function unsaveInternship(internshipId) {
  await del(`/api/saved-internships/${internshipId}`);
  notifyDataUpdated();
  return true;
}
// ---------------------------------------------------------------------------
// Applications API
// ---------------------------------------------------------------------------

export async function getApplications() {
  return get("/api/applications/");
}


export async function createApplication(internshipId) {
  try {
    const res = await post(`/api/applications/${internshipId}`, {});
    notifyDataUpdated();
    return res;
  } catch (err) {
    if (err.status === 409) {
      const res = await put(`/api/applications/${internshipId}`, { status: "Applied" });
      notifyDataUpdated();
      return res;
    }
    throw err;
  }
}

export async function getApplication(internshipId) {
  return get(`/api/applications/${internshipId}`);
}

export async function updateApplication(internshipId, applicationData) {
  const res = await put(`/api/applications/${internshipId}`, applicationData);
  notifyDataUpdated();
  return res;
}

export async function deleteApplication(internshipId) {
  await del(`/api/applications/${internshipId}`);
  notifyDataUpdated();
  return true;
}
