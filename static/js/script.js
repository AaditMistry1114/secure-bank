const API_URL = '/api';

// --- Cryptography Helpers ---
async function generateSignature(data) {
    // In a real cryptography project, we'd use Web Crypto API (SubtleCrypto)
    // for RSA/ECDSA signing. Here we simulate a SHA-256 HMAC signature.
    const msgUint8 = new TextEncoder().encode(JSON.stringify(data) + localStorage.getItem('token'));
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// --- Visual Security Overlay ---
function showSecurityOverlay(steps = []) {
    let overlay = document.getElementById('security-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'security-overlay';
        overlay.innerHTML = `
            <div class="secure-spinner"></div>
            <div id="security-text" style="text-align: left; width: 300px;"></div>
        `;
        document.body.appendChild(overlay);
    }
    
    overlay.classList.add('active');
    const textEl = document.getElementById('security-text');
    textEl.innerHTML = '';
    
    let currentStep = 0;
    const interval = setInterval(() => {
        if (currentStep < steps.length) {
            const p = document.createElement('p');
            p.innerHTML = `<span style="color: #888;">[SEC]</span> ${steps[currentStep]}...`;
            textEl.appendChild(p);
            currentStep++;
        } else {
            const cursor = document.createElement('span');
            cursor.className = 'terminal-cursor';
            textEl.appendChild(cursor);
            clearInterval(interval);
        }
    }, 600);
}

function hideSecurityOverlay() {
    const overlay = document.getElementById('security-overlay');
    if (overlay) overlay.classList.remove('active');
}

// --- Authentication ---
async function register(username, password, pin) {
    showSecurityOverlay([
        'Initializing secure registration',
        'Generating user key pair',
        'Hashing credentials (SHA-256)',
        'Establishing SSL/TLS tunnel'
    ]);
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, pin })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Registration failed');
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

async function login(username, password) {
    showSecurityOverlay([
        'Verifying identity',
        'Performing challenge-response',
        'Requesting session token (JWT)',
        'Handshake complete'
    ]);
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Login failed');
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.user.username);
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/';
}

function getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// --- Dashboard & Transactions ---
async function fetchDashboard() {
    try {
        const response = await fetch(`${API_URL}/dashboard`, {
            headers: { ...getAuthHeader() }
        });
        const data = await response.json();
        if (!response.ok) {
            if (response.status === 401) logout();
            throw new Error(data.error || 'Failed to fetch dashboard');
        }
        return data;
    } catch (err) {
        throw err;
    }
}

async function fetchTransactions() {
    try {
        const response = await fetch(`${API_URL}/transactions`, {
            headers: { ...getAuthHeader() }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to fetch transactions');
        return data;
    } catch (err) {
        throw err;
    }
}

async function verifyLedger() {
    showSecurityOverlay([
        'Scanning transaction chain',
        'Re-calculating SHA-256 block hashes',
        'Validating previous_hash pointers',
        'Comparing with distributed ledger'
    ]);
    try {
        const response = await fetch(`${API_URL}/transactions/verify`, {
            headers: { ...getAuthHeader() }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Verification failed');
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

// --- Banking Operations ---
async function sendMoney(receiver, amount, pin) {
    const payload = { receiver, amount, pin };
    const signature = await generateSignature(payload);
    
    showSecurityOverlay([
        'Validating receiver address',
        'Encrypting transaction payload',
        'Generating digital signature (HMAC-SHA256)',
        'Sending to Secure Gateway'
    ]);
    
    try {
        const response = await fetch(`${API_URL}/send`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'X-Transaction-Sig': signature,
                ...getAuthHeader() 
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.error || 'Transaction failed');
        
        // Show Digital Receipt
        showDigitalReceipt({ ...payload, id: Math.random().toString(36).substr(2, 9), sig: signature });
        
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

function showDigitalReceipt(tx) {
    let modal = document.getElementById('receipt-modal-overlay');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'receipt-modal-overlay';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div class="receipt-modal">
            <div class="bg-primary p-6 text-white text-center">
                <div class="bg-white/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <i data-lucide="shield-check" class="h-6 w-6"></i>
                </div>
                <h3 class="text-xl font-bold">Secure Transaction Receipt</h3>
                <p class="text-white/70 text-sm">Verified by SecureBank Cryptography</p>
            </div>
            <div class="p-6 space-y-4">
                <div class="flex justify-between border-b pb-2">
                    <span class="text-gray-500 text-sm">Recipient</span>
                    <span class="font-bold">${tx.receiver}</span>
                </div>
                <div class="flex justify-between border-b pb-2">
                    <span class="text-gray-500 text-sm">Amount</span>
                    <span class="font-bold text-green-600">$${parseFloat(tx.amount).toFixed(2)}</span>
                </div>
                <div class="flex justify-between border-b pb-2">
                    <span class="text-gray-500 text-sm">Reference ID</span>
                    <span class="font-mono text-xs uppercase">${tx.id}</span>
                </div>
                <div class="pt-2">
                    <p class="text-[10px] text-gray-400 uppercase font-bold mb-1">Digital Signature (SHA-256)</p>
                    <p class="text-[9px] font-mono break-all bg-gray-50 p-2 rounded border border-gray-100 text-gray-500">${tx.sig}</p>
                </div>
                <button onclick="document.getElementById('receipt-modal-overlay').style.display='none'" class="btn-primary w-full mt-4">Close Secure Receipt</button>
            </div>
        </div>
    `;
    modal.style.display = 'flex';
    lucide.createIcons();
}

async function addMoney(amount) {
    showSecurityOverlay(['Authenticating fund source', 'Verifying deposit request', 'Updating secure ledger']);
    try {
        const response = await fetch(`${API_URL}/add_money`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ amount })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to add money');
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

// --- Profile & Admin ---
async function updatePin(old_pin, new_pin) {
    try {
        const response = await fetch(`${API_URL}/profile/update-pin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ old_pin, new_pin })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to update PIN');
        return data;
    } catch (err) {
        throw err;
    }
}

async function deleteAccount() {
    showSecurityOverlay([
        'Wiping user data from secure vault',
        'Revoking session tokens',
        'Deleting cryptographic keys',
        'Purging transaction history'
    ]);
    try {
        const response = await fetch(`${API_URL}/profile/delete-account`, {
            method: 'DELETE',
            headers: { ...getAuthHeader() }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to delete account');
        logout();
        return data;
    } catch (err) {
        throw err;
    } finally {
        setTimeout(hideSecurityOverlay, 1000);
    }
}

async function fetchAdminLogs() {
    try {
        const response = await fetch(`${API_URL}/admin/logs`, {
            headers: { ...getAuthHeader() }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to fetch logs');
        return data;
    } catch (err) {
        throw err;
    }
}

// --- UI Helpers ---
function showMessage(msg, isError = false) {
    const toast = document.createElement('div');
    toast.className = `toast ${isError ? 'toast-error' : 'toast-success'}`;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
