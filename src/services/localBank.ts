// Local storage-based banking backend simulation with real cryptography
import { sha256, generateAESKey, exportAESKey, importAESKey, aesEncrypt, aesDecrypt } from "./crypto";

const USERS_KEY = "securebank_users";
const TRANSACTIONS_KEY = "securebank_transactions";
const FRAUD_LOGS_KEY = "securebank_fraud_logs";
const AES_KEY_KEY = "securebank_aes_key";

interface StoredUser {
  id: string;
  username: string;
  passwordHash: string; // SHA-256 hashed
  encryptedPin: string;
  pinIv: string;
  balance: number;
  createdAt: string;
}

interface StoredTransaction {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  encryptedData: string;
  iv: string;
  date: string;
  status: string;
}

interface FraudLog {
  id: string;
  user: string;
  amount: number;
  reason: string;
  timestamp: string;
}

function getUsers(): StoredUser[] {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}
function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
function getTransactions(): StoredTransaction[] {
  return JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || "[]");
}
function saveTransactions(txns: StoredTransaction[]) {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txns));
}
function getFraudLogsRaw(): FraudLog[] {
  return JSON.parse(localStorage.getItem(FRAUD_LOGS_KEY) || "[]");
}
function saveFraudLogs(logs: FraudLog[]) {
  localStorage.setItem(FRAUD_LOGS_KEY, JSON.stringify(logs));
}

async function getOrCreateAESKey(): Promise<CryptoKey> {
  const stored = localStorage.getItem(AES_KEY_KEY);
  if (stored) return importAESKey(stored);
  const key = await generateAESKey();
  localStorage.setItem(AES_KEY_KEY, await exportAESKey(key));
  return key;
}

function generateToken(user: StoredUser): string {
  const payload = btoa(JSON.stringify({ id: user.id, username: user.username, exp: Date.now() + 86400000 }));
  return `local.${payload}.sig`;
}

export async function localRegister(data: { username: string; password: string; pin: string }) {
  const users = getUsers();
  if (users.find((u) => u.username === data.username)) {
    throw new Error("Username already exists");
  }

  const passwordHash = await sha256(data.password);
  const aesKey = await getOrCreateAESKey();
  const { ciphertext: encryptedPin, iv: pinIv } = await aesEncrypt(data.pin, aesKey);

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username: data.username,
    passwordHash,
    encryptedPin,
    pinIv,
    balance: 0,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);
  return { message: "Account created successfully" };
}

export async function localLogin(data: { username: string; password: string }) {
  const users = getUsers();
  const user = users.find((u) => u.username === data.username);
  if (!user) throw new Error("User not found");

  const hash = await sha256(data.password);
  if (hash !== user.passwordHash) throw new Error("Invalid password");

  const token = generateToken(user);
  return {
    token,
    user: { id: user.id, username: user.username, balance: user.balance },
  };
}

export async function localGetDashboard(userId: string) {
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error("User not found");

  const txns = getTransactions().filter(
    (t) => t.sender === user.username || t.receiver === user.username
  );

  return {
    user: { id: user.id, username: user.username, balance: user.balance },
    recentTransactions: txns.slice(-5).reverse(),
  };
}

export async function localAddMoney(userId: string, amount: number) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error("User not found");

  users[idx].balance += amount;
  saveUsers(users);

  const aesKey = await getOrCreateAESKey();
  const { ciphertext, iv } = await aesEncrypt(JSON.stringify({ type: "deposit", amount }), aesKey);

  const txns = getTransactions();
  txns.push({
    id: crypto.randomUUID(),
    sender: "SYSTEM",
    receiver: users[idx].username,
    amount,
    encryptedData: ciphertext,
    iv,
    date: new Date().toISOString(),
    status: "completed",
  });
  saveTransactions(txns);

  return { balance: users[idx].balance };
}

export async function localSendMoney(userId: string, data: { receiver: string; amount: number; pin: string }) {
  const users = getUsers();
  const senderIdx = users.findIndex((u) => u.id === userId);
  if (senderIdx === -1) throw new Error("Sender not found");

  const sender = users[senderIdx];
  const receiverIdx = users.findIndex((u) => u.username === data.receiver);
  if (receiverIdx === -1) throw new Error("Receiver not found");
  if (sender.username === data.receiver) throw new Error("Cannot send money to yourself");

  // Verify PIN
  const aesKey = await getOrCreateAESKey();
  const decryptedPin = await aesDecrypt(sender.encryptedPin, sender.pinIv, aesKey);
  if (decryptedPin !== data.pin) throw new Error("Invalid PIN");

  // Fraud check
  if (data.amount > 10000) {
    const logs = getFraudLogsRaw();
    logs.push({
      id: crypto.randomUUID(),
      user: sender.username,
      amount: data.amount,
      reason: "Transaction amount exceeds $10,000 limit",
      timestamp: new Date().toISOString(),
    });
    saveFraudLogs(logs);
    throw new Error("Transaction blocked: Amount exceeds fraud detection threshold ($10,000)");
  }

  if (sender.balance < data.amount) throw new Error("Insufficient balance");

  users[senderIdx].balance -= data.amount;
  users[receiverIdx].balance += data.amount;
  saveUsers(users);

  const { ciphertext, iv } = await aesEncrypt(
    JSON.stringify({ sender: sender.username, receiver: data.receiver, amount: data.amount }),
    aesKey
  );

  const txns = getTransactions();
  txns.push({
    id: crypto.randomUUID(),
    sender: sender.username,
    receiver: data.receiver,
    amount: data.amount,
    encryptedData: ciphertext,
    iv,
    date: new Date().toISOString(),
    status: "completed",
  });
  saveTransactions(txns);

  return { balance: users[senderIdx].balance };
}

export async function localGetTransactions(userId: string) {
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error("User not found");

  return getTransactions().filter(
    (t) => t.sender === user.username || t.receiver === user.username
  ).reverse();
}

export function localGetFraudLogs() {
  return getFraudLogsRaw().reverse();
}
