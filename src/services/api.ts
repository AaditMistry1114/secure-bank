import axios from "axios";

// Point this at your Express backend
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("bank_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle unauthorized responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("Session expired or invalid. Logging out...");
      localStorage.removeItem("bank_token");
      localStorage.removeItem("bank_user");
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ---------- Auth ----------
export const registerUser = (data: {
  username: string;
  password: string;
  pin: string;
}) => api.post("/api/register", data);

export const loginUser = (data: { username: string; password: string }) =>
  api.post("/api/login", data);

// ---------- Dashboard ----------
export const getDashboard = () => api.get("/api/dashboard");

// ---------- Transactions ----------
export const addMoney = (data: { amount: number }) =>
  api.post("/api/add-money", data);

export const sendMoney = (data: {
  receiver: string;
  amount: number;
  pin: string;
  encryptedData?: string;
  iv?: string;
}) => api.post("/api/send-money", data);

export const getTransactions = () => api.get("/api/transactions");

// ---------- Fraud ----------
export const getFraudLogs = () => api.get("/api/fraud-logs");

// ---------- Admin ----------
export const getAdminStats = () => api.get("/api/admin/stats");
export const getAdminUsers = () => api.get("/api/admin/users");

export default api;
