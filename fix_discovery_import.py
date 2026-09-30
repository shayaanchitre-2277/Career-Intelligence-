import re

path = 'frontend/src/pages/InternshipDiscoveryPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix import
content = content.replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect, useMemo } from 'react';"
)

# Fix mapped logic
old_map = """        const mapped = data.map(item => ({
          ...item,
          role: item.title,
          stipend: item.stipend ? ',1' + item.stipend.toLocaleString() + '/mo' : 'Unpaid'
        }));"""

new_map = """        const mapped = data.map(apiItem => ({
          ...apiItem,
          role: apiItem.title,
          location: [apiItem.location, apiItem.work_mode].filter(Boolean).join(', '),
          rawLocation: apiItem.location || '',
          rawWorkMode: apiItem.work_mode || '',
          rawStipend: apiItem.stipend || 0,
          stipend: apiItem.stipend
            ? `\\u20B9${apiItem.stipend.toLocaleString('en-IN')}/mo`
            : 'Stipend not listed',
          duration: apiItem.duration || 'Duration not specified',
          description: apiItem.description || '',
          required_skills: apiItem.required_skills || [],
        }));"""

content = content.replace(old_map, new_map)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
