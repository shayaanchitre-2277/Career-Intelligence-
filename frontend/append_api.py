import os

file_path = r"c:\Users\SAGAR\Downloads\stitch_career_intelligence_design_system (1)\stitch_career_intelligence_design_system\frontend\src\services\api.js"
content = """
// ---------------------------------------------------------------------------
// Applications API
// ---------------------------------------------------------------------------

export async function getApplications() {
  return get("/api/applications/");
}
"""

with open(file_path, "a") as f:
    f.write(content)
