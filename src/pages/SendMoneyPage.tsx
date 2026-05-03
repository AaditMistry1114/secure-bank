import { useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { sendMoney } from "@/services/api";
import { 
  SendHorizontal, 
  AlertCircle, 
  User, 
  KeyRound, 
  ShieldCheck
} from "lucide-react";
import { toast } from "sonner";
import { TransactionSuccessDialog } from "@/components/TransactionSuccessDialog";

interface ReceiptData {
  id: string;
  amount: number;
  receiver: string;
  timestamp: string;
  hash: string;
}

export default function SendMoneyPage() {
  const { user, updateUser } = useAuth();
  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const num = parseFloat(amount);
    if (!receiver.trim()) return setError("Enter receiver username");
    if (!num || num <= 0) return setError("Enter a valid amount");
    if (!pin.trim()) return setError("Enter your PIN");

    setLoading(true);
    try {
      const res = await sendMoney({ receiver, amount: num, pin });
      const updatedUser = { ...user!, balance: res.data.balance };
      updateUser(updatedUser);
      setReceipt(res.data.transaction);
      setIsDialogOpen(true);
      toast.success(`$${num.toLocaleString()} sent successfully`);
      setReceiver(""); setAmount(""); setPin("");
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Transaction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-lg animate-fade-in-up">
        <h1 className="text-2xl font-bold mb-1">Send Money</h1>
        <p className="text-sm text-muted-foreground mb-8">Transfer funds securely — AES-encrypted and PIN-verified</p>
        <div className="bank-card p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent"><SendHorizontal className="h-5 w-5 text-primary" /></div>
            <div>
              <p className="text-sm font-semibold">Available Balance</p>
              <p className="text-lg font-bold tabular-nums text-primary">${(user?.balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">Receiver</label>
              <div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input type="text" value={receiver} onChange={(e) => setReceiver(e.target.value)} className="bank-input w-full pl-10" placeholder="Recipient username" /></div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Amount</label>
              <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span><input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="bank-input w-full pl-8 text-lg font-semibold tabular-nums" placeholder="0.00" /></div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Transaction PIN</label>
              <div className="relative"><KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="bank-input w-full pl-10 font-mono tracking-[0.3em]" placeholder="••••" /></div>
            </div>
            <div className="rounded-lg bg-accent/50 p-3 text-xs text-muted-foreground flex items-start gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /><span>Transaction data is AES-256 encrypted. Amounts over $10,000 trigger fraud detection.</span></div>
            <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-[0.97] disabled:opacity-50">
              {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" /> : <><SendHorizontal className="h-4 w-4" />Send Money</>}
            </button>
          </form>
        </div>
      </div>

      <TransactionSuccessDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        receipt={receipt} 
        user={user} 
      />
    </DashboardLayout>
  );
}
