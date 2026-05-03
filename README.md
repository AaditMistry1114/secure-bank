# SecureBank — Full-Stack Cryptographic Banking System

Developed by **Aadit**

SecureBank is a professional full-stack banking application built with **React (Vite)** and **Flask**, designed with a focus on **Cryptography**, **Data Encryption**, and **Integrity Verification**.

---

## 🚀 Key Features

### **1. Advanced Cryptographic Security**
- **Symmetric Encryption (AES-256)**: Sensitive data like balances, transaction amounts, and recipient names are encrypted using `cryptography.fernet` before being stored in the database.
- **Robust Hashing (bcrypt)**: User passwords and PINs are protected using `bcrypt`.
- **JWT Authentication**: Secure, stateless session management.

### **2. Immutable Transaction Ledger**
- **Blockchain-Lite Integrity**: Every transaction is cryptographically linked to the previous one using SHA-256 hash chaining.
- **Ledger Verification**: A built-in tool verifies the entire transaction chain to detect any unauthorized tampering.

### **3. Banking Operations**
- **Real-time Dashboard**: Instant access to encrypted balance and recent activity.
- **Secure Transfers**: PIN-verified transfers with automatic encryption.
- **Transaction Success Popup**: Themed, detailed confirmation cards for sending and adding money.
- **Fraud Detection**: Transactions exceeding $10,000 are automatically blocked and logged.

---

## 🛠️ Local Installation & Setup

### **1. Prerequisites**
- **Python 3.12+**
- **Node.js 18+**

### **2. Setup Backend (Flask)**
1.  Open a terminal in the root directory.
2.  Install Python dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3.  Run the API server:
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
    *The UI will be available at **http://localhost:8080**.*

---

## 📂 Project Structure

```text
secure-bank/
├── app.py              # Flask REST API
├── src/                # React Frontend
│   ├── components/     # UI Components (Success Dialogs, Sidebar)
│   ├── pages/          # Dashboard, Login, Transactions, etc.
│   └── services/       # API Integration
├── database.db         # Local SQLite Database
└── requirements.txt    # Python Dependencies
```
