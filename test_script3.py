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
    print("Logging in...")
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testA@test.com', 'password': 'password'})
    tokenA = r.json()['access_token']
    headersA = {'Authorization': f'Bearer {tokenA}'}
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testB@test.com', 'password': 'password'})
    tokenB = r.json()['access_token']
    headersB = {'Authorization': f'Bearer {tokenB}'}

    internship_id = 1
    # Cleanup previous runs
    requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersB)
    
    print("TEST 3: Authenticated student A saves internship 1.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 201, f"Expected 201, got {r.status_code}"

    print("TEST 4: GET saved internships.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersA)
    saved = r.json()
    assert r.status_code == 200
    assert len(saved) >= 1
    
    print("TEST 5: Save same internship again.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 409

    print("TEST 6: Save invalid internship ID.")
    r = requests.post(f'{BASE_URL}/saved-internships/99999', headers=headersA)
    assert r.status_code == 404

    print("TEST 10: Student Isolation.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersB)
    # Could be > 0 if B saved things, but shouldn't have internship_id
    b_saved = [x for x in r.json() if x['internship_id'] == internship_id]
    assert len(b_saved) == 0, "Student B sees Student A's saved internship"
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersB)
    assert r.status_code == 404, "Student B could delete Student A's internship"

    print("TEST 7: Delete saved internship.")
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    assert r.status_code == 204

    print("TEST 8: GET saved internships after deletion.")
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersA)
    assert internship_id not in [x['internship_id'] for x in r.json()]

    print("TEST 9: Unauthenticated request.")
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}')
    assert r.status_code == 401
    
    print("ALL TESTS PASSED!")

finally:
    proc.terminate()
