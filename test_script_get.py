import requests
import time
import subprocess
import os

BASE_URL = 'http://localhost:8000/api'
cwd = os.path.join(os.getcwd(), 'backend')
python_exe = os.path.join(cwd, 'venv', 'Scripts', 'python.exe')

proc = subprocess.Popen(
    [python_exe, '-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000'],
    cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)
time.sleep(3)

try:
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testA@test.com', 'password': 'password'})
    token = r.json()['access_token']
    headers = {'Authorization': f'Bearer {token}'}
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headers)
    print("GET STATUS", r.status_code)
    print("GET BODY", r.text)
finally:
    proc.terminate()
