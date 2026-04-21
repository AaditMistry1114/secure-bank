# SecureBank — Full-Stack Cryptographic Banking System

SecureBank is a comprehensive full-stack banking simulation designed with a heavy focus on **Cryptography** and **Data Integrity**. It features a Flask backend, an SQLite database, and a dynamic frontend that simulates a real-world secure financial environment.

---

## 🚀 Features

### **1. Cryptographic Security**
- **Password & PIN Hashing**: All user credentials and transaction PINs are hashed using **SHA-256** before being stored in the database.
- **Digital Signatures (HMAC-SHA256)**: Every transaction generates a unique digital signature on the frontend to ensure the integrity of data in transit.
- **Session Management**: Secure authentication handled via **JWT (JSON Web Tokens)** with a 24-hour expiration.

### **2. Immutable Audit Trail (Blockchain-Lite)**
- **Hash Chaining**: Every transaction is cryptographically linked to the one before it using `previous_hash` and `current_hash` pointers.
- **Integrity Verification**: A dedicated feature on the History page allows users to scan the entire transaction ledger to verify that no data has been tampered with externally.

### **3. Banking Operations**
- **Secure Transfers**: Send money to other users using their username and your secret PIN.
- **Balance Management**: Instantly add funds to your account.
- **Transaction History**: View a detailed, cryptographically verified record of all your financial activities.

### **4. Security Monitoring & Admin Control**
- **Fraud Detection**: Automatically blocks and logs any transaction exceeding **$10,000**.
- **Admin Dashboard**: A specialized view for the `admin` user to monitor system-wide malicious activity logs.
- **Login Protection**: Tracks failed login attempts and blocks access for 15 minutes after 3 failures.

### **5. Account Management**
- **Profile Settings**: Securely update your transaction PIN.
- **Permanent Account Deletion**: Wipes all user data and cryptographic keys from the secure vault.

---

## 📂 File Structure

```text
secure-wallet-hub-main/
├── app.py              # Main Flask Backend (API Routes & Logic)
├── setup_db.py         # Database Initialization Script
├── database.db         # SQLite Database (Generated after setup)
├── requirements.txt    # Python Dependencies
├── static/             # Frontend Assets
│   ├── css/
│   │   └── style.css   # Custom Styles & Terminal Animations
│   └── js/
│       └── script.js   # API Integration & Cryptography Logic
└── templates/          # HTML Pages
    ├── index.html      # Login Page
    ├── register.html   # User Registration
    ├── dashboard.html  # Main Banking View
    ├── send.html       # Transfer Funds
    ├── transactions.html # Verification & History
    ├── profile.html    # Security Settings
    └── admin.html      # Fraud Monitoring (Admin Only)
```

---

## 🛠️ Installation & Setup

### **1. Prerequisites**
Ensure you have **Python 3.12+** installed.

### **2. Install Dependencies**
Run the following command to install the required libraries:
```powershell
pip install flask flask-cors pyjwt
```

### **3. Initialize the Database**
Create the database tables and schema:
```powershell
python setup_db.py
```
*Note: You only need to run this once. Your data will persist across restarts.*

### **4. Start the Application**
Launch the Flask server:
```powershell
python app.py
```
The app will be available at: **[http://127.0.0.1:5000/](http://127.0.0.1:5000/)**

---

## 🔄 Workflow & Testing Guide

### **Step 1: Create Your Accounts**
1. Navigate to the **Register** page.
2. Register a standard user (e.g., `aadit`).
3. Register the administrator account by using the username `admin` (notice the PIN field automatically hides for admin).

### **Step 2: Perform Banking Tasks**
1. Login as your standard user.
2. Add funds to your wallet using the **Add Money** page.
3. Send money to another registered user. Observe the **Secure Processing Overlay** and the **Digital Receipt** with the SHA-256 signature.

### **Step 3: Test Fraud Detection**
1. Go to **Send Money**.
2. Attempt to send **$15,000**.
3. The system will block the transaction and show a "Fraud Detected" message.

### **Step 4: Verify Admin Oversight**
1. Logout and login as `admin`.
2. Click **Admin Logs** in the sidebar.
3. Verify that the $15,000 attempt is logged with the user's name and a timestamp.

### **Step 5: Verify Ledger Integrity**
1. Login as a standard user.
2. Go to the **History** page.
3. Click **"Verify Ledger Integrity"**.
4. The system will perform a cryptographic scan of your transaction chain and confirm its validity.

---

## 🔒 Cryptographic Concepts Used
- **Integrity**: SHA-256 Hashing & Blockchain-style chaining.
- **Authentication**: HMAC-based Digital Signatures & JWT.
- **Confidentiality**: Credential Hashing.
- **Non-Repudiation**: Digitally signed receipts for every transaction.
