import sqlite3
import os

DATABASE = "database.db"

def init_db():
    # Remove os.remove(DATABASE) to persist users
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Table: users
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        pin TEXT NOT NULL,
        email TEXT,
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
        current_hash TEXT,
        FOREIGN KEY (username) REFERENCES users (username)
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
    conn.close()
    print("Database initialized successfully.")

if __name__ == "__main__":
    init_db()
