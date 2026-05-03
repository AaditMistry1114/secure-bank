import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { addMoney } from "@/services/api";
import { PlusCircle, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AddMoneyDialog } from "@/components/AddMoneyDialog";

export default function AddMoneyPage() {
  const { user, updateUser } = useAuth();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const quickAmounts = [100, 500, 1000, 5000];

  const handleOpenDialog = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const num = parseFloat(amount);
    if (!num || num <= 0) { 
      setError("Enter a valid amount"); 
      return; 
    }
    setIsDialogOpen(true);
  };

  const handleConfirmAddMoney = async () => {
    const num = parseFloat(amount);
    try {
      const res = await addMoney({ amount: num });
      updateUser({ ...user!, balance: res.data.balance });
      setAmount("");
      // Note: toast is handled via the dialog success state or we can keep it here
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || "Failed to add money";
      setError(msg);
      toast.error(msg);
      throw err; // Re-throw so dialog knows it failed
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-lg animate-fade-in-up">
        <h1 className="text-2xl font-bold mb-1">Add Money</h1>
        <p className="text-sm text-muted-foreground mb-8">Deposit funds into your account — protected by JWT authentication</p>
        <div className="bank-card p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent"><PlusCircle className="h-5 w-5 text-primary" /></div>
            <div>
              <p className="text-sm font-semibold">Current Balance</p>
              <p className="text-lg font-bold tabular-nums text-primary">${(user?.balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>
          )}
          <form onSubmit={handleOpenDialog} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="bank-input w-full pl-8 text-lg font-semibold tabular-nums" placeholder="0.00" />
              </div>
            </div>
            <div className="flex gap-2">
              {quickAmounts.map((qa) => (
                <button key={qa} type="button" onClick={() => setAmount(String(qa))} className="flex-1 rounded-lg border border-border py-2 text-sm font-medium transition-all hover:bg-accent hover:border-primary/30 active:scale-[0.97]">${qa.toLocaleString()}</button>
              ))}
            </div>
            <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-[0.97]">
              <CheckCircle2 className="h-4 w-4" />Review Deposit
            </button>
          </form>
        </div>
      </div>

      <AddMoneyDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        amount={parseFloat(amount) || 0}
        currentBalance={user?.balance || 0}
        onConfirm={handleConfirmAddMoney}
      />
    </DashboardLayout>
  );
}
