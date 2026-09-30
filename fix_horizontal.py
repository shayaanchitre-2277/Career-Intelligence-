path = 'frontend/src/layouts/DashboardLayout.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace pl-[250px] with ml-[250px] and remove w-full
content = content.replace(
    'className="pl-[250px] pt-24 min-h-screen w-full px-space-lg pb-space-lg"',
    'className="ml-[250px] pt-24 min-h-screen px-space-lg pb-space-lg"'
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
