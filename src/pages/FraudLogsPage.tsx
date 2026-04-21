import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { getFraudLogs } from "@/services/api";
import { ShieldAlert, AlertTriangle } from "lucide-react";

interface FraudLog {
  id: string;
  user: string;
  amount: number;
  reason: string;
  timestamp: string;
}

export default function FraudLogsPage() {
  const [logs, setLogs] = useState<FraudLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await getFraudLogs();
        setLogs(res.data);
      } catch {
        // no data
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <DashboardLayout>
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-bold mb-1">Fraud Detection Logs</h1>
        <p className="text-sm text-muted-foreground mb-8">Transactions exceeding $10,000 are flagged automatically</p>
        <div className="bank-card">
          <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-4 px-6 py-3 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>User</span><span>Amount</span><span>Reason</span><span>Time</span>
          </div>
          {loading ? (
            <div className="space-y-3 p-6">{[1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : logs.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No fraud alerts</p>
              <p className="text-xs text-muted-foreground/60 mt-1">The system monitors all transactions for suspicious activity</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((log, i) => (
                <div key={log.id} className="grid grid-cols-[1fr_auto_1fr_auto] gap-4 items-center px-6 py-4 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-yellow-500" /><span className="text-sm font-medium">{log.user}</span></div>
                  <p className="text-sm font-semibold tabular-nums text-destructive">${log.amount.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">{log.reason}</p>
                  <p className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
