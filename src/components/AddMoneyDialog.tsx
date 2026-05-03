import React, { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent 
} from "@/components/ui/dialog";
import { 
  CheckCircle2, 
  PlusCircle,
  Loader2,
  ShieldCheck,
  ArrowDownCircle,
  TrendingUp,
  Wallet
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AddMoneyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  onConfirm: () => Promise<void>;
  currentBalance: number;
}

export function AddMoneyDialog({ 
  isOpen, 
  onClose, 
  amount, 
  onConfirm,
  currentBalance
}: AddMoneyDialogProps) {
  const [step, setStep] = useState<"confirm" | "processing" | "success">("confirm");

  useEffect(() => {
    if (isOpen) setStep("confirm");
  }, [isOpen]);

  const handleConfirm = async () => {
    setStep("processing");
    try {
      await onConfirm();
      setStep("success");
    } catch (error) {
      setStep("confirm");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && step !== "processing" && onClose()}>
      <DialogContent className="sm:max-w-md overflow-hidden p-0 border-none bg-background rounded-3xl">
        {step === "confirm" && (
          <div className="animate-in fade-in zoom-in duration-300">
            <div className="bank-gradient p-8 text-primary-foreground text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-4 ring-white/5 backdrop-blur-sm">
                <PlusCircle className="h-10 w-10 text-white" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-1">Confirm Deposit</p>
              <h2 className="text-4xl font-bold tabular-nums text-white">${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-accent/30 border border-accent/50">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Wallet className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-tighter font-bold">New Balance</p>
                      <p className="text-lg font-bold text-primary">${(currentBalance + amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <p className="text-sm text-center text-muted-foreground px-4">
                  Funds will be added instantly to your wallet via our secure gateway.
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 rounded-xl h-12 border-border/60" onClick={onClose}>
                  Cancel
                </Button>
                <Button className="flex-1 rounded-xl h-12 bg-primary text-primary-foreground hover:brightness-110 shadow-lg shadow-primary/20" onClick={handleConfirm}>
                  Confirm
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === "processing" && (
          <div className="py-20 flex flex-col items-center justify-center space-y-6 animate-in fade-in zoom-in">
            <div className="relative">
              <div className="h-20 w-20 rounded-full border-4 border-primary/20" />
              <Loader2 className="h-20 w-20 text-primary animate-spin absolute top-0 left-0" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold">Processing Deposit</h3>
              <p className="text-sm text-muted-foreground">Encrypting transaction data...</p>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bank-gradient-green p-8 text-primary-foreground text-center relative">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/10 backdrop-blur-sm animate-bounce-in">
                <CheckCircle2 className="h-10 w-10 text-white" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80 mb-1">Success</p>
              <h2 className="text-4xl font-bold tabular-nums text-white">${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
            <div className="p-8 space-y-6 text-center">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-foreground">Funds Added!</h3>
                <p className="text-sm text-muted-foreground">
                  Your wallet has been updated successfully. Transaction ID: <span className="font-mono text-primary">DEP-{Math.random().toString(36).substring(2, 10).toUpperCase()}</span>
                </p>
              </div>
              <Button className="w-full rounded-xl h-12 bg-primary text-primary-foreground hover:brightness-110" onClick={onClose}>
                Great
              </Button>
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1.5 italic">
                <ShieldCheck className="h-3 w-3" /> SecureBank Ledger Verified
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
