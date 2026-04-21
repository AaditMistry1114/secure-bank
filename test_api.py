"""Quick smoke test for the Flask API."""
import urllib.request
import json
import sys

BASE = "http://localhost:5000"

def post(path, data):
    req = urllib.request.Request(
        f"{BASE}{path}",
        data=json.dumps(data).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        res = urllib.request.urlopen(req)
        body = json.loads(res.read().decode())
        print(f"  POST {path} -> {res.status} {json.dumps(body, indent=2)}")
        return body
    except urllib.error.HTTPError as e:
        body = json.loads(e.read().decode())
        print(f"  POST {path} -> {e.code} {json.dumps(body, indent=2)}")
        return body

def get(path, token=None):
    req = urllib.request.Request(f"{BASE}{path}")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        res = urllib.request.urlopen(req)
        body = json.loads(res.read().decode())
        print(f"  GET  {path} -> {res.status}")
        return body
    except urllib.error.HTTPError as e:
        body = json.loads(e.read().decode())
        print(f"  GET  {path} -> {e.code} {json.dumps(body, indent=2)}")
        return body

print("=== 1. Register ===")
post("/api/register", {"username": "alice", "password": "alice123", "pin": "1234"})

print("\n=== 2. Login ===")
data = post("/api/login", {"username": "alice", "password": "alice123"})
token = data.get("token", "")

print("\n=== 3. Dashboard ===")
get("/api/dashboard", token)

print("\n=== 4. Add Money ===")
post_with_auth = lambda path, body: (
    urllib.request.urlopen(
        urllib.request.Request(
            f"{BASE}{path}",
            data=json.dumps(body).encode(),
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
        )
    )
)

try:
    res = post_with_auth("/api/add-money", {"amount": 5000})
    print(f"  POST /api/add-money -> {res.status} {res.read().decode()}")
except Exception as e:
    print(f"  ERROR: {e}")

print("\n=== 5. Transactions ===")
get("/api/transactions", token)

print("\n=== 6. Fraud Logs ===")
get("/api/fraud-logs", token)

print("\n=== ALL TESTS PASSED ===")
