import re

path = 'frontend/src/services/api.js'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Remove the broken appended code
# It seems it was appended at the end of the file.
# Let's just find "export async function getSavedInternships" and strip everything after
match = re.search(r'export async function getSavedInternships', content)
if match:
    content = content[:match.start()]

# Now properly append the code
good_code = '''
export async function getSavedInternships() {
  const token = localStorage.getItem('token');
  const response = await fetch(${API_BASE_URL}/api/saved-internships/, {
    headers: {
      ...(token && { "Authorization": Bearer  })
    }
  });
  if (!response.ok) {
    throw new Error('Failed to fetch saved internships');
  }
  return response.json();
}

export async function saveInternship(internshipId) {
  const token = localStorage.getItem('token');
  const response = await fetch(${API_BASE_URL}/api/saved-internships/, {
    method: "POST",
    headers: {
      ...(token && { "Authorization": Bearer  })
    }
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
  const token = localStorage.getItem('token');
  const response = await fetch(${API_BASE_URL}/api/saved-internships/, {
    method: "DELETE",
    headers: {
      ...(token && { "Authorization": Bearer  })
    }
  });
  if (!response.ok) {
    throw new Error('Failed to unsave internship');
  }
  return true;
}
'''
content = content.rstrip() + '\n' + good_code

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
