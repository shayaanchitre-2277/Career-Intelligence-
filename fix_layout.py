path = 'frontend/src/layouts/DashboardLayout.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace pt-16 with pt-24 and py-space-lg with pb-space-lg
content = content.replace(
    'className="pl-[250px] pt-16 min-h-screen w-full px-space-lg py-space-lg"',
    'className="pl-[250px] pt-24 min-h-screen w-full px-space-lg pb-space-lg"'
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
