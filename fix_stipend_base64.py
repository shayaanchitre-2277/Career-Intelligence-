import base64

path = 'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# The base64 encoded string:
#              ? \u20B9/mo
#              : 'Stipend not listed',
b64 = "ICAgICAgICAgICAgICA/IGBcdTIwQjkke2RhdGEuc3RpcGVuZC50b0xvY2FsZVN0cmluZygnZW4tSU4nKX0vbW9gCiAgICAgICAgICAgICAgOiAnU3RpcGVuZCBub3QgbGlzdGVkJyw="

replacement = base64.b64decode(b64).decode('utf-8')

# Let's find what's between "stipend: data.stipend" and "duration: data.duration"
import re
content = re.sub(
    r'stipend:\s*data\.stipend\s*\?.*?duration:\s*data\.duration',
    'stipend: data.stipend\n' + replacement + '\n            duration: data.duration',
    content,
    flags=re.DOTALL
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
