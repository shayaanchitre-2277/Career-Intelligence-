import requests
import json
import time
import subprocess
import threading
import sys
import os

BASE_URL = 'http://localhost:8000/api'
cwd = os.path.join(os.getcwd(), 'backend')
python_exe = os.path.join(cwd, 'venv', 'Scripts', 'python.exe')

def run_server():
    return subprocess.Popen(
        [python_exe, '-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000'],
        cwd=cwd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL
    )

print("Starting backend...")
proc = run_server()
time.sleep(5)

try:
    print("TEST 1: Backend starts successfully.")
    r = requests.get(f'{BASE_URL}/health')
    assert r.status_code == 200, "Backend failed to start"
    
    print("TEST 2: Swagger/OpenAPI contains saved-internships.")
    r = requests.get('http://localhost:8000/openapi.json')
    openapi = r.json()
    assert '/api/saved-internships/{internship_id}' in openapi['paths']
    assert '/api/saved-internships/' in openapi['paths']

    print("Registering student A...")
    try:
        requests.post(f'{BASE_URL}/auth/register', json={
            "name": "Test A", "email": "testA@test.com", "password": "password", "career_goal": "Goal"
        })
    except: pass
    
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testA@test.com', 'password': 'password'})
    tokenA = r.json()['access_token']
    headersA = {'Authorization': f'Bearer {tokenA}'}

    print("Registering student B...")
    try:
        requests.post(f'{BASE_URL}/auth/register', json={
            "name": "Test B", "email": "testB@test.com", "password": "password", "career_goal": "Goal"
        })
    except: pass
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testB@test.com', 'password': 'password'})
    tokenB = r.json()['access_token']
    headersB = {'Authorization': f'Bearer {tokenB}'}

    print("Fetching internship list to get a valid ID...")
    r = requests.get(f'{BASE_URL}/internships/')
    internships = r.json()
    assert len(internships) > 0, "No internships available"
    internship_id = internships[0]['id']

    print(f"TEST 3: Authenticated student A saves internship {internship_id}.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 201, f"Expected 201, got {r.status_code}. Response: {r.text}"

    print("TEST 4: GET saved internships.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersA)
    saved = r.json()
    assert r.status_code == 200
    assert len(saved) == 1
    assert saved[0]['internship_id'] == internship_id
    assert 'internship' in saved[0]
    assert saved[0]['internship']['id'] == internship_id
    
    print("TEST 5: Save same internship again.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 409

    print("TEST 6: Save invalid internship ID.")
    r = requests.post(f'{BASE_URL}/saved-internships/99999', headers=headersA)
    assert r.status_code == 404

    print("TEST 10: Student Isolation.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersB)
    assert len(r.json()) == 0, "Student B sees Student A's saved internship"
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersB)
    assert r.status_code == 404, "Student B could delete Student A's internship"

    print("TEST 7: Delete saved internship.")
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 204

    print("TEST 8: GET saved internships after deletion.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersA)
    assert len(r.json()) == 0

    print("TEST 9: Unauthenticated request.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}')
    assert r.status_code == 401
    
    print("TEST 11: Verify existing endpoints work.")
    r = requests.get(f'{BASE_URL}/internships/')
    assert r.status_code == 200
    r = requests.get(f'{BASE_URL}/internships/{internship_id}')
    assert r.status_code == 200

    print("ALL TESTS PASSED!")

finally:
    proc.terminate()
