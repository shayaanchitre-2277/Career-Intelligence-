import os

api_code = '''
// ---------------------------------------------------------------------------
// Saved Internships API
// ---------------------------------------------------------------------------

export async function getSavedInternships() {
  return get("/api/saved-internships/");
}

export async function saveInternship(internshipId) {
  const response = await fetch(\/api/saved-internships/\, {
    method: "POST",
    headers: {
      ...(localStorage.getItem('token') && { "Authorization": Bearer \ })
    }
  });
  if (!response.ok) {
    let msg = API request failed: \ \;
    try { const d = await response.json(); if(d.detail) msg = d.detail; } catch (e) {}
    throw new Error(msg);
  }
  return response.json();
}

export async function unsaveInternship(internshipId) {
  const response = await fetch(\/api/saved-internships/\, {
    method: "DELETE",
    headers: {
      ...(localStorage.getItem('token') && { "Authorization": Bearer \ })
    }
  });
  if (!response.ok) {
    let msg = API request failed: \ \;
    try { const d = await response.json(); if(d.detail) msg = d.detail; } catch (e) {}
    throw new Error(msg);
  }
  return true;
}
'''

with open('frontend/src/services/api.js', 'a', encoding='utf-8') as f:
    f.write(api_code)
