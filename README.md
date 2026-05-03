# SecureBank — Full-Stack Cryptographic Banking System

Developed by **Aadit**

SecureBank is a professional full-stack banking application built with **React (Vite)** and **Flask**, designed with a heavy focus on **Cryptography**, **Data Encryption**, and **Integrity Verification**.

---

## 🚀 Key Features

### **1. Advanced Cryptographic Security**
- **Symmetric Encryption (AES-256)**: Sensitive data like balances, transaction amounts, and recipient names are encrypted using `cryptography.fernet` before being stored in the database.
- **Robust Hashing (bcrypt)**: User passwords and PINs are protected using `bcrypt`, making them resistant to brute-force attacks.
- **JWT Authentication**: Secure, stateless session management using JSON Web Tokens with environment-based secret keys.

### **2. Immutable Transaction Ledger**
- **Blockchain-Lite Integrity**: Every transaction is cryptographically linked to the previous one using SHA-256 hash chaining (`previous_hash` -> `current_hash`).
- **Ledger Verification**: A built-in tool verifies the entire transaction chain to detect any unauthorized tampering with the database.

### **3. Banking Operations**
- **Real-time Dashboard**: Instant access to encrypted balance and recent activity.
- **Secure Transfers**: PIN-verified transfers with automatic encryption of all transaction details.
- **Transaction Success Popup**: A themed, detailed confirmation card that appears after sending money, showing sender/recipient info and real-time remaining balance.
- **Fraud Detection**: Transactions exceeding **$10,000** are automatically blocked and recorded in an encrypted fraud log.
- **Encrypted Audit Logs**: Every critical action (Login, Register, PIN Update) is logged with encrypted metadata for security auditing.

---

## 🛠️ Installation & Setup

### **1. Prerequisites**
- **Python 3.12+**
- **Node.js 18+**

### **2. Setup Backend (Flask)**
1.  Open a terminal in the root directory.
2.  Install Python dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3.  Create a `.env` file based on the environment needs (see `.env.example`).
4.  Run the API server:
    ```bash
    python app.py
    ```
    *The API will run at **http://localhost:5000**.*

### **3. Setup Frontend (React)**
1.  Open a **second terminal** in the root directory.
2.  Install Node.js dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *The UI will be available at **http://localhost:5173**.*

---

## 📂 Project Structure

```text
secure-wallet-hub-main/
├── app.py              # Flask REST API (Encryption, Logic, Auth)
├── src/                # React Frontend (Vite, TypeScript, Tailwind)
│   ├── components/     # UI Components (Shadcn UI, Success Dialog)
│   ├── pages/          # Dashboard, Login, Transactions, etc.
│   └── services/       # API Integration & Auth Services
├── .env                # Secure Keys (Never commit this!)
├── database.db         # Encrypted SQLite Database
└── requirements.txt    # Python Dependencies
```

---

## 🔄 Development Workflow
1.  **Register**: Create a new account. Your initial $5,000 balance will be instantly encrypted.
2.  **Add Money**: Deposit funds; notice the audit log recording the encrypted transaction.
3.  **Send Money**: Transfer to another user. Requires your PIN and checks the fraud detection system. Upon success, a detailed **Transaction Card** pops up with your updated balance.
4.  **Verify**: Use the History page to run a cryptographic scan of the ledger to ensure no data has been tampered with.

---

## 🌐 Deployment (Unified Approach)

The easiest way to deploy this project is as a unified application where the Flask backend serves the React frontend.

### **1. Build the Frontend**
Run this in your local environment to generate the `dist` folder:
```bash
npm run build
```

### **2. Deployment Options**
#### **Option A: Render / Railway (Recommended for Persistence)**
1.  Connect your GitHub repository.
2.  **Add a PostgreSQL Database:** On Render, click **New+** -> **PostgreSQL**.
3.  **Link Database:** Go to your Web Service settings -> **Environment** -> **Connect Database** (or manually add `DATABASE_URL` from the DB's "External Connection String").
4.  Set the **Build Command**:
    ```bash
    npm install && npm run build && pip install -r requirements.txt
    ```
5.  Set the **Start Command**:
    ```bash
    gunicorn app:app
    ```
6.  Add **Environment Variables**:
    - `FLASK_SECRET_KEY`: A random secure string.
    - `ENCRYPTION_KEY`: A 32-byte base64 string (generate via `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`).
    - `DATABASE_URL`: Automatically added by Render when linked.

---

#### **Option B: Manual VPS (Nginx + Gunicorn)**
1.  Clone the repo on your server.
2.  Build the frontend: `npm install && npm run build`.
3.  Install backend: `pip install -r requirements.txt`.
4.  Run with Gunicorn: `gunicorn --bind 0.0.0.0:5000 app:app`.
5.  Configure Nginx to proxy requests to port 5000.
