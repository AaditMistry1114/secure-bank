import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { getTransactions } from "@/services/api";
import { ArrowUpRight, ArrowDownLeft, Lock } from "lucide-react";

interface Transaction {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  date: string;
  status: string;
  encryptedData?: string;
  encrypted_data?: string;
}

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user?.id) { setLoading(false); return; }
      try {
        const res = await getTransactions();
        setTransactions(res.data);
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
        <h1 className="text-2xl font-bold mb-1">Transaction History</h1>
        <p className="text-sm text-muted-foreground mb-8">All transactions are AES-encrypted and stored securely</p>
        <div className="bank-card">
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 px-6 py-3 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>Details</span><span>Date</span><span>Status</span><span className="text-right">Amount</span>
          </div>
          {loading ? (
            <div className="space-y-3 p-6">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : transactions.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Lock className="mx-auto h-8 w-8 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No transactions found</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Add money or send money to see transactions here</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {transactions.map((tx, i) => {
                const isSender = tx.sender === user?.username;
                return (
                  <div key={tx.id} className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 items-center px-6 py-4 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${isSender ? "bg-destructive/10" : "bg-accent"}`}>
                        {isSender ? <ArrowUpRight className="h-3.5 w-3.5 text-destructive" /> : <ArrowDownLeft className="h-3.5 w-3.5 text-primary" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{isSender ? `To ${tx.receiver}` : `From ${tx.sender}`}</p>
                        {(tx.encryptedData || tx.encrypted_data) && <p className="text-[10px] font-mono text-muted-foreground/50 truncate max-w-[120px]">🔒 {(tx.encryptedData || tx.encrypted_data || "").slice(0, 16)}…</p>}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {tx.date ? new Date(tx.date).toLocaleString() : "N/A"}
                    </p>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${tx.status === "completed" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                      <div className={tx.status === "completed" ? "status-dot-success" : "status-dot-pending"} />{tx.status}
                    </span>
                    <p className={`text-sm font-semibold tabular-nums text-right ${isSender ? "text-destructive" : "text-primary"}`}>{isSender ? "-" : "+"}${tx.amount.toLocaleString()}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
