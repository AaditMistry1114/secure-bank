
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from app import hash_password, verify_password
    print("SUCCESS: Imported from app.py!")
    print(f"hash_password imported! verify_password imported!")
    
    test_pw = "testpassword1234"
    hashed = hash_password(test_pw)
    print(f"\nTesting hash_password('{test_pw}')...")
    print(f"Hashed result: {hashed}")
    print(f"Hashed starts with '$2b$'? {hashed.startswith('$2b$')}")
    print(f"Length: {len(hashed)}")
    
    print("\nTesting verify_password...")
    print(f"Correct password: {verify_password(test_pw, hashed)}")
    print(f"Wrong password: {verify_password('wrongpass', hashed)}")
    
except Exception as e:
    print("ERROR:")
    print(type(e))
    print(str(e))
    import traceback
    traceback.print_exc()

print("\nDone!")
