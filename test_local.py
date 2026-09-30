import requests

BASE_URL = 'http://localhost:8000/api'
try:
    print("Logging in A...")
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testA@test.com', 'password': 'password'})
    tokenA = r.json()['access_token']
    headersA = {'Authorization': f'Bearer {tokenA}'}
    
    print("Logging in B...")
    r = requests.post(f'{BASE_URL}/auth/login', data={'username': 'testB@test.com', 'password': 'password'})
    tokenB = r.json()['access_token']
    headersB = {'Authorization': f'Bearer {tokenB}'}

    internship_id = 1
    requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersB)
    
    r = requests.post(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    print("POST", r.status_code)
    
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersA)
    print("GET A", r.status_code, len(r.json()))
    
    r = requests.get(f'{BASE_URL}/saved-internships/', headers=headersB)
    print("GET B", r.status_code, len(r.json()))
    
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersB)
    print("DELETE B", r.status_code)
    
    r = requests.delete(f'{BASE_URL}/saved-internships/{internship_id}', headers=headersA)
    print("DELETE A", r.status_code)
    
except Exception as e:
    print(e)
