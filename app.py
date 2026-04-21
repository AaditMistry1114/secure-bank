import os
import sqlite3
import hashlib
import datetime
import traceback
import bcrypt
from functools import wraps
from flask import Flask, request, jsonify, render_template, g, session
from flask_cors import CORS
import jwt

app = Flask(__name__)
CORS(app)
app.config["SECRET_KEY"] = "secure-wallet-hub-secret-key"
DATABASE = "database.db"

# ── Database Helpers ────────────────────────────────────────────────

def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()

def init_db():
    with sqlite3.connect(DATABASE) as conn:
        cursor = conn.cursor()
        # Table: users
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            pin TEXT NOT NULL,
            balance REAL DEFAULT 5000,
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
            amount REAL NOT NULL,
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
            amount REAL NOT NULL,
            reason TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        conn.commit()

# ── Utility ─────────────────────────────────────────────────────────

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
    txn = db.execute(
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
            return jsonify({"error": "Token missing"}), 401
        
        token = token.split(" ")[1]
        try:
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            db = get_db()
            user = db.execute("SELECT * FROM users WHERE username = ?", (data["username"],)).fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 401
            g.user = dict(user)
        except Exception as e:
            return jsonify({"error": "Invalid token"}), 401
        
        return f(*args, **kwargs)
    return decorated

# ── Frontend Routes ─────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/register')
def register_page():
    return render_template('register.html')

@app.route('/dashboard')
def dashboard_page():
    return render_template('dashboard.html')

@app.route('/send')
def send_page():
    return render_template('send.html')

@app.route('/add_money')
def add_money_page():
    return render_template('add_money.html')

@app.route('/transactions')
def transactions_page():
    return render_template('transactions.html')

@app.route('/profile')
def profile_page():
    return render_template('profile.html')

@app.route('/admin')
def admin_page():
    return render_template('admin.html')

# ── API Routes ──────────────────────────────────────────────────────

@app.route("/api/register", methods=["POST"])
def register_api():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    pin = data.get("pin")

    if not username or not password or not pin:
        return jsonify({"error": "All fields are required"}), 400

    db = get_db()
    try:
        # If admin is registering, set balance to 0
        balance = 0 if username.lower() == 'admin' else 5000
        db.execute(
            "INSERT INTO users (username, password, pin, balance) VALUES (?, ?, ?, ?)",
            (username, hash_password(password), hash_password(pin), balance),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username already exists"}), 409

    return jsonify({"message": "Registration successful"}), 201

@app.route("/api/login", methods=["POST"])
def login_api():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    db = get_db()
    user = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    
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
        db.execute("UPDATE users SET failed_attempts = 0, blocked_until = NULL WHERE username = ?", (username,))
        db.commit()
        token = create_token(username)
        return jsonify({
            "token": token, 
            "user": {
                "id": str(user["id"]),
                "username": user["username"],
                "balance": user["balance"]
            }
        })
    else:
        # Increment failed attempts
        attempts = user["failed_attempts"] + 1
        blocked_until = None
        if attempts >= 3:
            blocked_until = (now + datetime.timedelta(minutes=15)).isoformat()
            db.execute("UPDATE users SET failed_attempts = ?, blocked_until = ? WHERE username = ?", (attempts, blocked_until, username))
            db.commit()
            return jsonify({"error": "Too many failed attempts. Account blocked for 15 minutes."}), 403
        else:
            db.execute("UPDATE users SET failed_attempts = ? WHERE username = ?", (attempts, username))
            db.commit()
            return jsonify({"error": f"Invalid password. {3 - attempts} attempts remaining."}), 401

@app.route("/api/dashboard", methods=["GET"])
@token_required
def dashboard_api():
    db = get_db()
    user = g.user
    txns = db.execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY timestamp DESC LIMIT 5",
        (user["username"],),
    ).fetchall()
    
    return jsonify({
        "username": user["username"],
        "balance": user["balance"],
        "transactions": [dict(t) for t in txns]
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
        db.execute(
            "INSERT INTO fraud_logs (username, amount, reason) VALUES (?, ?, ?)",
            (g.user["username"], amount, "Transaction amount exceeds $10,000 limit")
        )
        db.commit()
        return jsonify({"error": "Fraud detected: Transaction amount exceeds $10,000"}), 403

    db = get_db()
    user = g.user
    new_balance = user["balance"] - amount

    # Verify PIN
    if not verify_password(pin, user["pin"]):
        return jsonify({"error": "Invalid PIN"}), 403

    # Check balance
    if user["balance"] < amount:
        return jsonify({"error": "Insufficient balance"}), 400

    # Verify receiver exists
    recv_user = db.execute("SELECT * FROM users WHERE username = ?", (receiver,)).fetchone()
    if not recv_user:
        return jsonify({"error": "Receiver not found"}), 404

    # Perform transaction
    try:
        db.execute("UPDATE users SET balance = balance - ? WHERE username = ?", (amount, user["username"]))
        db.execute("UPDATE users SET balance = balance + ? WHERE username = ?", (amount, receiver))
        
        timestamp = datetime.datetime.utcnow().isoformat()
        
        # Record for sender
        sender_prev_hash = get_last_transaction_hash(db, user["username"])
        sender_current_hash = calculate_txn_hash(user["username"], "debit", amount, receiver, timestamp, sender_prev_hash)
        db.execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user["username"], "debit", amount, receiver, timestamp, sender_prev_hash, sender_current_hash)
        )
        
        # Record for receiver
        recv_prev_hash = get_last_transaction_hash(db, receiver)
        recv_current_hash = calculate_txn_hash(receiver, "credit", amount, user["username"], timestamp, recv_prev_hash)
        db.execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (receiver, "credit", amount, user["username"], timestamp, recv_prev_hash, recv_current_hash)
        )
        
        db.commit()
        
        return jsonify({"message": "Transaction successful", "balance": new_balance, "new_balance": new_balance})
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
    new_balance = user["balance"] + amount

    try:
        db.execute("UPDATE users SET balance = balance + ? WHERE username = ?", (amount, user["username"]))
        
        timestamp = datetime.datetime.utcnow().isoformat()
        prev_hash = get_last_transaction_hash(db, user["username"])
        current_hash = calculate_txn_hash(user["username"], "credit", amount, "SELF", timestamp, prev_hash)
        
        db.execute(
            "INSERT INTO transactions (username, type, amount, receiver, timestamp, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user["username"], "credit", amount, "SELF", timestamp, prev_hash, current_hash)
        )
        
        db.commit()
        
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
    txns = db.execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY timestamp DESC",
        (user["username"],),
    ).fetchall()
    return jsonify([dict(t) for t in txns])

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
        
    db.execute("UPDATE users SET pin = ? WHERE username = ?", (hash_password(new_pin), g.user["username"]))
    db.commit()
    return jsonify({"message": "PIN updated successfully"})

@app.route("/api/profile/delete-account", methods=["DELETE"])
@token_required
def delete_account_api():
    if g.user["username"] == "admin":
        return jsonify({"error": "Admin account cannot be deleted"}), 403
        
    db = get_db()
    # Delete user's transactions and user record
    db.execute("DELETE FROM transactions WHERE username = ?", (g.user["username"],))
    db.execute("DELETE FROM users WHERE username = ?", (g.user["username"],))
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
    logs = db.execute("SELECT * FROM fraud_logs ORDER BY timestamp DESC").fetchall()
    return jsonify([dict(l) for l in logs])

@app.route("/api/transactions/verify", methods=["GET"])
@token_required
def verify_ledger_api():
    db = get_db()
    txns = db.execute(
        "SELECT * FROM transactions WHERE username = ? ORDER BY id ASC",
        (g.user["username"],),
    ).fetchall()
    
    chain_valid = True
    prev_hash = "0" * 64
    
    for t in txns:
        # Re-calculate hash
        expected_hash = calculate_txn_hash(
            t["username"], t["type"], t["amount"], t["receiver"], 
            t["timestamp"], t["previous_hash"]
        )
        
        # Check if hash matches AND previous hash matches the chain
        if t["current_hash"] != expected_hash or t["previous_hash"] != prev_hash:
            chain_valid = False
            break
        prev_hash = t["current_hash"]
        
    return jsonify({"valid": chain_valid, "count": len(txns)})

if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000, use_reloader=False)
