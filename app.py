import os
import sqlite3
import hashlib
import datetime
import traceback
import bcrypt
from functools import wraps
from flask import Flask, request, jsonify, render_template, g, session, send_from_directory
from flask_cors import CORS
import jwt
from cryptography.fernet import Fernet
from dotenv import load_dotenv
import psycopg2
import psycopg2.extras
from urllib.parse import urlparse

load_dotenv()

app = Flask(__name__, static_folder="dist", static_url_path="/")
CORS(app)
app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY", "secure-wallet-hub-default-key")

# For persistence on Render Disk, we use /data/database.db if /data exists
if os.path.exists("/data"):
    DATABASE = "/data/database.db"
else:
    DATABASE = "database.db"

# ── Encryption Helpers ──────────────────────────────────────────────

def load_key():
    # Priority: Environment variable -> Local file -> Generate new
    key = os.getenv("ENCRYPTION_KEY")
    if key:
        return key.encode()
        
    key_file_path = "secret.key"
    if os.path.exists(key_file_path):
        return open(key_file_path, "rb").read()
        
    # Generate new key if none found (fallback for local development)
    new_key = Fernet.generate_key()
    with open(key_file_path, "wb") as key_file:
        key_file.write(new_key)
    return new_key

cipher_suite = Fernet(load_key())

def encrypt_data(data: str) -> str:
    if data is None: return None
    return cipher_suite.encrypt(data.encode()).decode()

def decrypt_data(data: str) -> str:
    if data is None: return None
    try:
        return cipher_suite.decrypt(data.encode()).decode()
    except Exception:
        return data # Fallback if not encrypted (for migration or errors)

# ── Database Helpers ────────────────────────────────────────────────

DATABASE_URL = os.getenv("DATABASE_URL")
IS_POSTGRES = DATABASE_URL is not None and DATABASE_URL.startswith("postgres")

def get_db():
    if "db" not in g:
        if IS_POSTGRES:
            # Fix for render: postgres:// -> postgresql://
            url = DATABASE_URL.replace("postgres://", "postgresql://", 1)
            g.db = psycopg2.connect(url, cursor_factory=psycopg2.extras.DictCursor)
        else:
            g.db = sqlite3.connect(DATABASE)
            g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()

def db_execute(query, params=()):
    db = get_db()
    if IS_POSTGRES:
        query = query.replace("?", "%s")
        cur = db.cursor()
        cur.execute(query, params)
        if any(cmd in query.upper() for cmd in ["INSERT", "UPDATE", "DELETE"]):
            db.commit()
        return cur
    else:
        cur = db.execute(query, params)
        if any(cmd in query.upper() for cmd in ["INSERT", "UPDATE", "DELETE"]):
            db.commit()
        return cur

def init_db():
    db = get_db()
    if IS_POSTGRES:
        cur = db.cursor()
        # Table: users
        cur.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            pin TEXT NOT NULL,
            balance TEXT NOT NULL,
            failed_attempts INTEGER DEFAULT 0,
            blocked_until TEXT
        )
        ''')
        # Table: transactions
        cur.execute('''
        CREATE TABLE IF NOT EXISTS transactions (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL,
            type TEXT NOT NULL,
            amount TEXT NOT NULL,
            receiver TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            previous_hash TEXT,
            current_hash TEXT
        )
        ''')
        # Table: fraud_logs
        cur.execute('''
        CREATE TABLE IF NOT EXISTS fraud_logs (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL,
            amount TEXT NOT NULL,
            reason TEXT NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        # Table: audit_logs
        cur.execute('''
        CREATE TABLE IF NOT EXISTS audit_logs (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL,
            action TEXT NOT NULL,
            details TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        db.commit()
        cur.close()
    else:
        with sqlite3.connect(DATABASE) as conn:
            cursor = conn.cursor()
            # Table: users
            cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                pin TEXT NOT NULL,
                balance TEXT NOT NULL,
                failed_attempts INTEGER DEFAULT 0,
                blocked_until TEXT
            )
            ''')
            # Table: transactions
            cursor.execute('''
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                type TEXT NOT NULL,
                amount TEXT NOT NULL,
                receiver TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                previous_hash TEXT,
                current_hash TEXT
            )
            ''')
            # Table: fraud_logs
            cursor.execute('''
            CREATE TABLE IF NOT EXISTS fraud_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                amount TEXT NOT NULL,
                reason TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            ''')
            # Table: audit_logs
            cursor.execute('''
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                action TEXT NOT NULL,
                details TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            ''')
            conn.commit()

# ── Utility ─────────────────────────────────────────────────────────

def log_audit(username, action, details=None):
    db = get_db()
    db_execute(
        "INSERT INTO audit_logs (username, action, details) VALUES (?, ?, ?)",
        (username, action, encrypt_data(details) if details else None)
    )
    db.commit()

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))

def hash_sha256(data: str) -> str:
    return hashlib.sha256(data.encode("utf-8")).hexdigest()

def calculate_txn_hash(username, txn_type, amount, receiver, timestamp, prev_hash):
    block_data = f"{username}{txn_type}{amount}{receiver}{timestamp}{prev_hash}"
    return hash_sha256(block_data)

def get_last_transaction_hash(db, username):
    txn = db_execute(
        "SELECT current_hash FROM transactions WHERE username = ? ORDER BY id DESC LIMIT 1",
        (username,)
    ).fetchone()
    return txn["current_hash"] if txn else "0" * 64

def create_token(username: str) -> str:
    payload = {
        "username": username,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24),
        "iat": datetime.datetime.utcnow(),
    }
    return jwt.encode(payload, app.config["SECRET_KEY"], algorithm="HS256")

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization")
        if not token or not token.startswith("Bearer "):
            print("[DEBUG] Token missing or invalid format")
            return jsonify({"error": "Token missing"}), 401
        
        token = token.split(" ")[1]
        try:
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            db = get_db()
            user = db_execute("SELECT * FROM users WHERE username = ?", (data["username"],)).fetchone()
            if not user:
                print(f"[DEBUG] User not found: {data.get('username')}")
                return jsonify({"error": "User not found"}), 401
            g.user = dict(user)
        except Exception as e:
            print(f"[DEBUG] Token validation failed: {str(e)}")
            return jsonify({"error": "Invalid token"}), 401
        
        return f(*args, **kwargs)
    return decorated

# ── API Routes ──────────────────────────────────────────────────────

@app.route("/api/register", methods=["POST"])
def register_api():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    pin = data.get("pin")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    # Admin doesn't need a PIN
    is_admin = username.lower() == 'admin'
    if not is_admin and not pin:
        return jsonify({"error": "PIN is required for standard users"}), 400

    db = get_db()
    try:
        balance_val = 0.0 if is_admin else 5000.0
        # For admin, we store a dummy hashed PIN since the column is NOT NULL
        stored_pin = hash_password("0000") if is_admin else hash_password(pin)

        query = "INSERT INTO users (username, password, pin, balance) VALUES (?, ?, ?, ?)"
        if IS_POSTGRES:
            query += " RETURNING id"

        cursor = db_execute(query, (username, hash_password(password), stored_pin, encrypt_data(str(balance_val))))

        if IS_POSTGRES:
            user_id = cursor.fetchone()[0]
        else:
            user_id = cursor.lastrowid

        db.commit()
        log_audit(username, "REGISTER", f"Initial balance: {balance_val}")

        return jsonify({
            "message": "Registration successful",
            "user": {
                "id": str(user_id),
                "username": username,
                "balance": balance_val
            }
        }), 201
    except (sqlite3.IntegrityError, psycopg2.IntegrityError):
        return jsonify({"error": "Username already exists"}), 409
@app.route("/api/login", methods=["POST"])
def login_api():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    db = get_db()
    user = db_execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    
    if not user:
        return jsonify({"error": "User not found"}), 404

    # Check if blocked
    now = datetime.datetime.utcnow()
    if user["blocked_until"]:
        blocked_until = datetime.datetime.fromisoformat(user["blocked_until"])
        if now < blocked_until:
            return jsonify({"error": f"Account blocked. Try again after {blocked_until}"}), 403

    if verify_password(password, user["password"]):
        # Reset failed attempts
        db_execute("UPDATE users SET failed_attempts = 0, blocked_until = NULL WHERE username = ?", (username,))
        db.commit()
        log_audit(username, "LOGIN", "Successful login")
        token = create_token(username)
        return jsonify({
            "token": token, 
            "user": {
                "id": str(user["id"]),
                "username": user["username"],
                "balance": float(decrypt_data(user["balance"]))
            }
        })
    else:
        # Increment failed attempts
        attempts = user["failed_attempts"] + 1
        blocked_until = None
        if attempts >= 3:
            blocked_until = (now + datetime.timedelta(minutes=15)).isoformat()
            db_execute("UPDATE users SET failed_attempts = ?, blocked_until = ? WHERE username = ?", (attempts, blocked_until, username))
            db.commit()
            return jsonify({"error": "Too many failed attempts. Account blocked for 15 minutes."}), 403
        else:
            db_execute("UPDATE users SET failed_attempts = ? WHERE username = ?", (attempts, username))
            db.commit()
            return jsonify({"error": f"Invalid password. {3 - attempts} attempts remaining."}), 401

@app.route("/api/dashboard", methods=["GET"])
@token_required
def dashboard_api():
    db = get_db()
    user = g.user
    txns = db_execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY timestamp DESC LIMIT 5",
        (user["username"],),
    ).fetchall()
    
    formatted_txns = []
    for t in txns:
        txn_dict = {}
        txn_dict["id"] = str(t["id"])
        txn_dict["amount"] = float(decrypt_data(t["amount"]))
        
        if t["type"] == "debit":
            txn_dict["sender"] = t["username"]
            txn_dict["receiver"] = decrypt_data(t["receiver"])
        else:
            # For 'credit' (add money), the source is 'SYSTEM' or 'SELF'
            txn_dict["sender"] = decrypt_data(t["receiver"])
            txn_dict["receiver"] = t["username"]
            
        # Ensure timestamp is ISO format for JS
        ts = t["timestamp"]
        if " " in ts: # SQLite format YYYY-MM-DD HH:MM:SS
            ts = ts.replace(" ", "T")
        txn_dict["date"] = ts
        txn_dict["status"] = "completed"
        txn_dict["type"] = t["type"]
        formatted_txns.append(txn_dict)
    
    return jsonify({
        "user": {
            "id": str(user["id"]),
            "username": user["username"],
            "balance": float(decrypt_data(user["balance"]))
        },
        "transactions": formatted_txns
    })

@app.route("/api/send", methods=["POST"])
@app.route("/api/send-money", methods=["POST"])
@token_required
def send_api():
    if g.user["username"] == "admin":
        return jsonify({"error": "Admin cannot perform banking transactions"}), 403
        
    # Cryptographic Verification (skipped for simplicity)
    sig = request.headers.get('X-Transaction-Sig')
    if not sig:
        pass
        
    data = request.get_json()
    receiver = data.get("receiver")
    amount = float(data.get("amount", 0))
    pin = data.get("pin")

    if not receiver or amount <= 0 or not pin:
        return jsonify({"error": "Invalid input"}), 400

    if amount > 10000:
        db = get_db()
        db_execute(
            "INSERT INTO fraud_logs (username, amount, reason) VALUES (?, ?, ?)",
            (g.user["username"], encrypt_data(str(amount)), "Transaction amount exceeds $10,000 limit")
        )
        db.commit()
        return jsonify({"error": "Fraud detected: Transaction amount exceeds $10,000"}), 403

    db = get_db()
    user = g.user
    user_balance = float(decrypt_data(user["balance"]))
    new_balance = user_balance - amount

    # Verify PIN
    if not verify_password(pin, user["pin"]):
        return jsonify({"error": "Invalid PIN"}), 403

    # Check balance
    if user_balance < amount:
        return jsonify({"error": "Insufficient balance"}), 400

    # Verify receiver exists
    recv_user = db_execute("SELECT * FROM users WHERE username = ?", (receiver,)).fetchone()
    if not recv_user:
        return jsonify({"error": "Receiver not found"}), 404
    
    recv_balance = float(decrypt_data(recv_user["balance"]))

    # Perform transaction
    try:
        db_execute("UPDATE users SET balance = ? WHERE username = ?", (encrypt_data(str(new_balance)), user["username"]))
        db_execute("UPDATE users SET balance = ? WHERE username = ?", (encrypt_data(str(recv_balance + amount)), receiver))
        
        timestamp = datetime.datetime.utcnow().isoformat()
        
        # Record for sender
        sender_prev_hash = get_last_transaction_hash(db, user["username"])
        sender_current_hash = calculate_txn_hash(user["username"], "debit", amount, receiver, timestamp, sender_prev_hash)
        db_execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user["username"], "debit", encrypt_data(str(amount)), encrypt_data(receiver), timestamp, sender_prev_hash, sender_current_hash)
        )
        
        # Record for receiver
        recv_prev_hash = get_last_transaction_hash(db, receiver)
        recv_current_hash = calculate_txn_hash(receiver, "credit", amount, user["username"], timestamp, recv_prev_hash)
        db_execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (receiver, "credit", encrypt_data(str(amount)), encrypt_data(user["username"]), timestamp, recv_prev_hash, recv_current_hash)
        )
        
        db.commit()
        log_audit(user["username"], "SEND_MONEY", f"Sent {amount} to {receiver}")
        
        return jsonify({
            "message": "Transaction successful", 
            "balance": new_balance, 
            "new_balance": new_balance,
            "transaction": {
                "id": str(sender_current_hash[:16]),
                "amount": amount,
                "receiver": receiver,
                "timestamp": timestamp,
                "hash": sender_current_hash
            }
        })
    except Exception as e:
        print("ERROR in send_api:")
        traceback.print_exc()
        db.rollback()
        return jsonify({"error": "Transaction failed"}), 500

@app.route("/api/add_money", methods=["POST"])
@app.route("/api/add-money", methods=["POST"])
@token_required
def add_money_api():
    if g.user["username"] == "admin":
        return jsonify({"error": "Admin cannot add funds"}), 403
        
    data = request.get_json()
    amount = float(data.get("amount", 0))

    if amount <= 0:
        return jsonify({"error": "Invalid amount"}), 400

    db = get_db()
    user = g.user
    user_balance = float(decrypt_data(user["balance"]))
    new_balance = user_balance + amount

    try:
        db_execute("UPDATE users SET balance = ? WHERE username = ?", (encrypt_data(str(new_balance)), user["username"]))
        
        timestamp = datetime.datetime.utcnow().isoformat()
        prev_hash = get_last_transaction_hash(db, user["username"])
        current_hash = calculate_txn_hash(user["username"], "credit", amount, "SELF", timestamp, prev_hash)
        
        db_execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user["username"], "credit", encrypt_data(str(amount)), encrypt_data("SELF"), timestamp, prev_hash, current_hash)
        )
        
        db.commit()
        log_audit(user["username"], "ADD_MONEY", f"Added {amount}")
        
        return jsonify({"message": "Money added successfully", "balance": new_balance, "new_balance": new_balance})
    except Exception as e:
        print("ERROR in add_money_api:")
        traceback.print_exc()
        db.rollback()
        return jsonify({"error": "Failed to add money"}), 500

@app.route("/api/transactions", methods=["GET"])
@token_required
def transactions_api():
    db = get_db()
    user = g.user
    txns = db_execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY timestamp DESC",
        (user["username"],),
    ).fetchall()
    
    formatted_txns = []
    for t in txns:
        txn_dict = {}
        txn_dict["id"] = str(t["id"])
        txn_dict["amount"] = float(decrypt_data(t["amount"]))
        
        # If type is 'debit', they sent it. If 'credit', they received it.
        if t["type"] == "debit":
            txn_dict["sender"] = t["username"]
            txn_dict["receiver"] = decrypt_data(t["receiver"])
        else:
            # For 'credit' (add money), the source is 'SYSTEM' or 'SELF'
            txn_dict["sender"] = decrypt_data(t["receiver"])
            txn_dict["receiver"] = t["username"]
            
        # Ensure timestamp is ISO format for JS
        ts = t["timestamp"]
        if " " in ts: # SQLite format YYYY-MM-DD HH:MM:SS
            ts = ts.replace(" ", "T")
        txn_dict["date"] = ts
        txn_dict["status"] = "completed"
        txn_dict["type"] = t["type"]
        formatted_txns.append(txn_dict)
        
    return jsonify(formatted_txns)

@app.route("/api/profile/update-pin", methods=["POST"])
@token_required
def update_pin_api():
    data = request.get_json()
    old_pin = data.get("old_pin")
    new_pin = data.get("new_pin")
    
    if not old_pin or not new_pin:
        return jsonify({"error": "Both old and new PIN are required"}), 400
        
    db = get_db()
    if not verify_password(old_pin, g.user["pin"]):
        return jsonify({"error": "Incorrect current PIN"}), 403
        
    db_execute("UPDATE users SET pin = ? WHERE username = ?", (hash_password(new_pin), g.user["username"]))
    db.commit()
    log_audit(g.user["username"], "UPDATE_PIN", "PIN successfully updated")
    return jsonify({"message": "PIN updated successfully"})

@app.route("/api/profile/delete-account", methods=["DELETE"])
@token_required
def delete_account_api():
    if g.user["username"] == "admin":
        return jsonify({"error": "Admin account cannot be deleted"}), 403
        
    db = get_db()
    # Delete user's transactions and user record
    db_execute("DELETE FROM transactions WHERE username = ?", (g.user["username"],))
    db_execute("DELETE FROM users WHERE username = ?", (g.user["username"],))
    db.commit()
    return jsonify({"message": "Account deleted successfully"})

@app.route("/api/admin/logs", methods=["GET"])
@app.route("/api/fraud-logs", methods=["GET"])
@token_required
def admin_logs_api():
    # Simple check: only allow 'admin' user
    if g.user["username"] != "admin":
        return jsonify({"error": "Unauthorized"}), 403
        
    db = get_db()
    logs = db_execute("SELECT * FROM fraud_logs ORDER BY timestamp DESC").fetchall()
    
    formatted_logs = []
    for l in logs:
        log_dict = {}
        log_dict["id"] = str(l["id"])
        log_dict["user"] = l["username"]
        log_dict["amount"] = float(decrypt_data(l["amount"]))
        log_dict["reason"] = l["reason"]
        log_dict["timestamp"] = l["timestamp"]
        formatted_logs.append(log_dict)
        
    return jsonify(formatted_logs)

@app.route("/api/transactions/verify", methods=["GET"])
@token_required
def verify_ledger_api():
    db = get_db()
    txns = db_execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY id ASC",
        (g.user["username"],),
    ).fetchall()
    
    chain_valid = True
    prev_hash = "0" * 64
    
    for t in txns:
        # Re-calculate hash using decrypted data
        amount_dec = float(decrypt_data(t["amount"]))
        receiver_dec = decrypt_data(t["receiver"])
        expected_hash = calculate_txn_hash(
            t["username"], t["type"], amount_dec, receiver_dec, 
            t["timestamp"], t["previous_hash"]
        )
        
        # Check if hash matches AND previous hash matches the chain
        if t["current_hash"] != expected_hash or t["previous_hash"] != prev_hash:
            chain_valid = False
            break
        prev_hash = t["current_hash"]
        
    return jsonify({"valid": chain_valid, "count": len(txns)})

@app.route("/api/admin/stats", methods=["GET"])
@token_required
def admin_stats_api():
    if g.user["username"] != "admin":
        return jsonify({"error": "Unauthorized"}), 403
        
    db = get_db()
    total_users = db_execute("SELECT COUNT(*) FROM users").fetchone()[0]
    total_txns = db_execute("SELECT COUNT(*) FROM transactions").fetchone()[0]
    
    # Calculate total system balance (decrypted)
    users = db_execute("SELECT balance FROM users").fetchall()
    total_balance = sum(float(decrypt_data(u["balance"])) for u in users)
    
    return jsonify({
        "total_users": total_users,
        "total_transactions": total_txns,
        "total_system_balance": total_balance
    })

@app.route("/api/admin/users", methods=["GET"])
@token_required
def admin_users_api():
    if g.user["username"] != "admin":
        return jsonify({"error": "Unauthorized"}), 403
        
    db = get_db()
    users = db_execute("SELECT id, username, balance, failed_attempts FROM users").fetchall()
    
    formatted_users = []
    for u in users:
        formatted_users.append({
            "id": u["id"],
            "username": u["username"],
            "balance": float(decrypt_data(u["balance"])),
            "failed_attempts": u["failed_attempts"]
        })
    return jsonify(formatted_users)

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve(path):
    if path != "" and os.path.exists(app.static_folder + "/" + path):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, "index.html")

with app.app_context():
    init_db()

if __name__ == "__main__":
    app.run(debug=True, port=5000, use_reloader=False)
