
import os
import urllib.request
import json
import sqlite3

BASE_URL = "http://127.0.0.1:5000"

def test_register(username, password, pin):
    data = json.dumps({"username": username, "password": password, "pin": pin}).encode('utf-8')
    req = urllib.request.Request(f"{BASE_URL}/api/register", data=data, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

def test_login(username, password):
    data = json.dumps({"username": username, "password": password}).encode('utf-8')
    req = urllib.request.Request(f"{BASE_URL}/api/login", data=data, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

def test_add_money(token, amount):
    data = json.dumps({"amount": amount}).encode('utf-8')
    req = urllib.request.Request(
        f"{BASE_URL}/api/add_money",
        data=data,
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {token}'
        }
    )
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

print("="*60)
print("MINIMAL TEST")
print("="*60)

# Step 1: Register test user
test_user = "test_minimal"
test_pass = "mypassword123"
test_pin = "1234"

print("\n1. Registering user...")
reg_status, reg_res = test_register(test_user, test_pass, test_pin)
print(f"   Status: {reg_status}")
print(f"   Response: {reg_res}")

# Step 2: Login
print("\n2. Logging in...")
login_status, login_res = test_login(test_user, test_pass)
print(f"   Status: {login_status}")
if login_status == 200:
    token = login_res.get('token')
    print(f"   Token received!")
else:
    token = None

# Step3: Add money
if token:
    print("\n3. Adding $5000...")
    add_status, add_res = test_add_money(token, 5000)
    print(f"   Status: {add_status}")
    print(f"   Response: {add_res}")

# Step4: Show database contents
print("\n" + "="*60)
print("DATABASE CONTENTS (for verification)")
print("="*60)
if os.path.exists("database.db"):
    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()
    
    print("\n--- USERS ---")
    for row in cursor.execute("SELECT * FROM users"):
        print(f"  {row}")
        
    print("\n--- TRANSACTIONS ---")
    for row in cursor.execute("SELECT * FROM transactions"):
        print(f"  {row}")
        
    conn.close()
else:
    print("\nDatabase doesn't exist yet!")

print("\n" + "="*60)
print("TEST COMPLETE")
print("="*60)
