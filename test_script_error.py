import requests
import time
import subprocess
import os

BASE_URL = 'http://localhost:8000/api'
cwd = os.path.join(os.getcwd(), 'backend')
python_exe = os.path.join(cwd, 'venv', 'Scripts', 'python.exe')

log_file = open('backend_error.log', 'w')
proc = subprocess.Popen(
    [python_exe, '-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000'],
    cwd=cwd,
    stdout=log_file,
    stderr=subprocess.STDOUT
)
time.sleep(4)

try:
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testA@test.com', 'password': 'password'})
    token = r.json()['access_token']
    headers = {'Authorization': f'Bearer {token}'}
    r = requests.post(f'{BASE_URL}/saved-internships/1', headers=headers)
    print("STATUS", r.status_code)
    print("BODY", r.text)
finally:
    proc.terminate()
    log_file.close()
