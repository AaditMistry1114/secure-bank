import React from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { 
  CheckCircle2, 
  User, 
  CreditCard, 
  Calendar, 
  Hash, 
  Download,
  ShieldCheck,
  ArrowUpRight
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ReceiptData {
  id: string;
  amount: number;
  receiver: string;
  timestamp: string;
  hash: string;
}

interface UserData {
  id: string;
  username: string;
  balance: number;
}

interface TransactionSuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: ReceiptData | null;
  user: UserData | null;
}

export function TransactionSuccessDialog({ 
  isOpen, 
  onClose, 
  receipt, 
  user 
}: TransactionSuccessDialogProps) {
  if (!receipt || !user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md overflow-hidden p-0 border-none bg-background rounded-3xl">
        <div className="bank-gradient p-8 text-primary-foreground text-center relative">
          <div className="absolute top-4 right-4 opacity-20">
            <ShieldCheck className="h-24 w-24" />
          </div>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 ring-4 ring-white/10 backdrop-blur-sm animate-bounce-in">
            <CheckCircle2 className="h-10 w-10 text-white" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70 mb-1">Payment Successful</p>
          <h2 className="text-4xl font-bold tabular-nums text-white">${receipt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Sender (You)</p>
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-accent flex items-center justify-center">
                  <User className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold truncate">{user.username}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">ID: {user.id.substring(0, 8)}...</p>
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Recipient</p>
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
                  <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold truncate">{receipt.receiver}</p>
                  <p className="text-[10px] text-muted-foreground">Verified Recipient</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-accent/30 p-4 border border-accent/50 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-2"><CreditCard className="h-3.5 w-3.5" /> Remaining Balance</span>
              <span className="font-bold text-primary tabular-nums">${user.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-3.5 w-3.5" /> Date & Time</span>
              <span className="text-foreground font-medium">{new Date(receipt.timestamp).toLocaleDateString()} {new Date(receipt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-2"><Hash className="h-3.5 w-3.5" /> Reference ID</span>
              <span className="font-mono text-[11px] text-foreground bg-white/50 px-2 py-0.5 rounded">{receipt.id.substring(0, 12)}...</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 rounded-xl h-12 border-border/60 hover:bg-accent transition-all" onClick={() => {}}>
              <Download className="h-4 w-4 mr-2" /> Receipt
            </Button>
            <Button className="flex-1 rounded-xl h-12 bg-primary text-primary-foreground hover:brightness-110 shadow-lg shadow-primary/20 transition-all" onClick={onClose}>
              Done
            </Button>
          </div>
          
          <p className="text-[10px] text-center text-muted-foreground flex items-center justify-center gap-1.5 italic">
            <ShieldCheck className="h-3 w-3" /> End-to-end encrypted & Ledger verified
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
