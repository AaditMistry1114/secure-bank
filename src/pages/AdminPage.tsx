import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { getAdminStats, getAdminUsers, getFraudLogs } from "@/services/api";
import { 
  Users, 
  Activity, 
  DollarSign, 
  ShieldAlert, 
  AlertTriangle,
  UserCheck,
  UserX,
  Clock
} from "lucide-react";

interface AdminStats {
  total_users: number;
  total_transactions: number;
  total_system_balance: number;
}

interface AdminUser {
  id: number;
  username: string;
  balance: number;
  failed_attempts: number;
}

interface FraudLog {
  id: string;
  user: string;
  amount: number;
  reason: string;
  timestamp: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<FraudLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsRes, usersRes, logsRes] = await Promise.all([
          getAdminStats(),
          getAdminUsers(),
          getFraudLogs()
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setLogs(logsRes.data);
      } catch (err) {
        console.error("Failed to load admin data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-[60vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-bold mb-1">System Administration</h1>
        <p className="text-sm text-muted-foreground mb-8">System-wide monitoring and user management</p>

        {/* Stats Grid */}
        <div className="grid gap-5 sm:grid-cols-3 mb-8">
          <div className="bank-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Users</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500"><Users className="h-4 w-4" /></div>
            </div>
            <p className="text-2xl font-bold">{stats?.total_users ?? 0}</p>
          </div>
          <div className="bank-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Transactions</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10 text-green-500"><Activity className="h-4 w-4" /></div>
            </div>
            <p className="text-2xl font-bold">{stats?.total_transactions ?? 0}</p>
          </div>
          <div className="bank-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">System Liquidity</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-500"><DollarSign className="h-4 w-4" /></div>
            </div>
            <p className="text-2xl font-bold">${stats?.total_system_balance.toLocaleString()}</p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* User Management */}
          <div className="bank-card">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-sm font-semibold flex items-center gap-2"><UserCheck className="h-4 w-4" /> User Registry</h2>
            </div>
            <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-medium">{u.username}</p>
                    <p className="text-xs text-muted-foreground">ID: {u.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-primary">${u.balance.toLocaleString()}</p>
                    {u.failed_attempts > 0 && (
                      <p className="text-[10px] text-destructive flex items-center gap-1 justify-end">
                        <UserX className="h-3 w-3" /> {u.failed_attempts} failed attempts
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fraud Logs */}
          <div className="bank-card border-destructive/20">
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-destructive/5">
              <h2 className="text-sm font-semibold flex items-center gap-2 text-destructive"><ShieldAlert className="h-4 w-4" /> Fraud Alerts</h2>
            </div>
            <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="px-6 py-12 text-center text-muted-foreground">
                  <p className="text-sm">No suspicious activity detected</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="px-6 py-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium flex items-center gap-2"><AlertTriangle className="h-3 w-3 text-yellow-500" /> {log.user}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-xs text-destructive font-medium mb-1">Blocked: ${log.amount.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground italic">"{log.reason}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
