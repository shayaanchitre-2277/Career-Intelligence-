import os

file_path = r"c:\Users\SAGAR\Downloads\stitch_career_intelligence_design_system (1)\stitch_career_intelligence_design_system\frontend\src\services\api.js"
content = """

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
  const token = (localStorage.getItem('token') || sessionStorage.getItem('token'));
  const response = await fetch(`${API_BASE_URL}/api/applications/${internshipId}`, {
    method: "DELETE",
    headers: {
      ...(token && { "Authorization": `Bearer ${token}` })
    }
  });
  if (!response.ok) {
    throw new Error('Failed to delete application');
  }
  return true;
}
"""

with open(file_path, "a") as f:
    f.write(content)
