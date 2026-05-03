import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { getDashboard, getTransactions } from "@/services/api";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  Clock,
  ShieldCheck,
} from "lucide-react";

interface Transaction {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  date: string;
  status: string;
}

export default function DashboardPage() {
  const { user, updateUser } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [localBalance, setLocalBalance] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      // If user is admin, redirect to admin dashboard handled by component render
      if (user?.username === "admin") return;

      setLoading(true);
      try {
        const dashRes = await getDashboard();
        if (!mounted) return;

        console.log("Dashboard refreshed data:", dashRes.data.user);
        const userData = dashRes.data.user;
        
        // Only update context if data actually changed to avoid loops
        if (JSON.stringify(userData) !== JSON.stringify(user)) {
          updateUser(userData);
        }
        
        setLocalBalance(userData.balance);
        
        const txnRes = await getTransactions();
        if (mounted) setTransactions(txnRes.data.slice(0, 5));
      } catch (err) {
        console.error("Dashboard load failed", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => { mounted = false; };
  }, []); // Run once on mount

  if (user?.username === "admin") {
    return <Navigate to="/admin" replace />;
  }

  // Priority: Data just fetched from API -> Stored context balance -> fallback to 0
  const balance = localBalance ?? user?.balance ?? 0;

  const stats = [
    { label: "Total Balance", value: `$${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, icon: Wallet, color: "text-primary", bg: "bg-accent" },
    { label: "Session Status", value: "Active", icon: ShieldCheck, color: "text-primary", bg: "bg-accent" },
    { label: "Encryption", value: "AES-256", icon: TrendingUp, color: "text-primary", bg: "bg-accent" },
  ];

  return (
    <DashboardLayout>
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-2xl font-bold">Welcome, {user?.username || "User"}</h1>
        <p className="text-sm text-muted-foreground mt-1">Your secure banking dashboard — all data is end-to-end encrypted</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3 mb-8">
        {stats.map((s, i) => (
          <div key={s.label} className="bank-card p-5 animate-fade-in-up" style={{ animationDelay: `${(i + 1) * 80}ms` }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{s.label}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${s.bg}`}><s.icon className={`h-4 w-4 ${s.color}`} /></div>
            </div>
            <p className="text-xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bank-gradient rounded-2xl p-8 text-primary-foreground mb-8 animate-fade-in-up delay-300">
        <p className="text-sm text-white/50 mb-1">Available Balance</p>
        <p className="text-4xl font-bold tabular-nums mb-4">${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
        <div className="flex items-center gap-2 text-xs text-white/40"><div className="status-dot-success" />Secured with AES-256 encryption</div>
      </div>

      <div className="bank-card animate-fade-in-up delay-400">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold">Recent Transactions</h2>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </div>
        {loading ? (
          <div className="space-y-4 p-6">{[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}</div>
        ) : transactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">No transactions yet</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Add money or send money to see transactions here</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((tx) => {
              const isSender = tx.sender === user?.username;
              return (
                <div key={tx.id} className="flex items-center gap-4 px-6 py-4">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${isSender ? "bg-destructive/10" : "bg-accent"}`}>
                    {isSender ? <ArrowUpRight className="h-4 w-4 text-destructive" /> : <ArrowDownLeft className="h-4 w-4 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{isSender ? `To ${tx.receiver}` : `From ${tx.sender}`}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-tight">
                      {tx.date ? new Date(tx.date).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold tabular-nums ${isSender ? "text-destructive" : "text-primary"}`}>{isSender ? "-" : "+"}${tx.amount.toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
