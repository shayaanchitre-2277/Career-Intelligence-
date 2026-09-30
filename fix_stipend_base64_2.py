import base64
import re

path = 'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

replacement = base64.b64decode("ICAgICAgICAgICAgICA/IGBcdTIwQjkke2RhdGEuc3RpcGVuZC50b0xvY2FsZVN0cmluZygnZW4tSU4nKX0vbW9gCiAgICAgICAgICAgICAgOiAnU3RpcGVuZCBub3QgbGlzdGVkJyw=").decode('utf-8')

def replacer(match):
    return 'stipend: data.stipend\n' + replacement + '\n            duration: data.duration'

content = re.sub(
    r'stipend:\s*data\.stipend\s*\?.*?duration:\s*data\.duration',
    replacer,
    content,
    flags=re.DOTALL
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
