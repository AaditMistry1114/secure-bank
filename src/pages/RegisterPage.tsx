import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "@/services/api";
import { Shield, Lock, User, KeyRound, AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Username and password are required");
      return;
    }
    
    const isAdmin = username.toLowerCase() === "admin";
    if (!isAdmin && !pin.trim()) {
      setError("PIN is required for standard users");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (!isAdmin && !/^\d{4,6}$/.test(pin)) {
      setError("PIN must be 4-6 digits");
      return;
    }

    setLoading(true);
    try {
      const res = await registerUser({ username, password, pin: isAdmin ? "0000" : pin });
      toast.success("Account created!");
      // Automatically login or at least ensure we have data
      navigate("/login");
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const reqs = [
    { label: "At least 6 characters", met: password.length >= 6 },
    { label: "Contains letters", met: /[a-zA-Z]/.test(password) },
    { label: "Contains numbers", met: /\d/.test(password) },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Left */}
      <div className="hidden lg:flex lg:w-1/2 bank-gradient flex-col justify-between p-12 text-primary-foreground">
        <div className="animate-fade-in-up">
          <div className="flex items-center gap-3 mb-16">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary">
              <Shield className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-wide">SecureBank</span>
          </div>
          <h2 className="text-4xl font-bold leading-[1.1] mb-6">
            Open your<br />secure account<br />in minutes
          </h2>
          <p className="text-white/50 max-w-sm leading-relaxed">
            Your password and PIN are securely hashed with bcrypt. Sensitive data is protected with symmetric encryption.
          </p>
        </div>

        <div className="animate-fade-in-up delay-300 space-y-3 text-sm text-white/40">
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Password hashed (bcrypt)</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> PIN hashed (bcrypt)</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Database Encryption (AES)</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
                <Shield className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold">SecureBank</span>
            </div>
            <h1 className="text-2xl font-bold mb-2">Create Account</h1>
            <p className="text-muted-foreground text-sm">Set up your secure banking profile</p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bank-input w-full pl-10"
                  placeholder="Choose a username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bank-input w-full pl-10" placeholder="Create a strong password" />
              </div>
              {password && (
                <div className="mt-2 space-y-1">
                  {reqs.map((r) => (
                    <p key={r.label} className={`flex items-center gap-1.5 text-xs ${r.met ? "text-primary" : "text-muted-foreground"}`}>
                      <CheckCircle2 className="h-3 w-3" />
                      {r.label}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {username.toLowerCase() !== "admin" && (
              <div>
                <label className="mb-2 block text-sm font-medium">Transaction PIN</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                    className="bank-input w-full pl-10 font-mono tracking-[0.3em]"
                    placeholder="••••"
                    required
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">Required for sending money</p>
              </div>
            )}

            <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-all duration-200 hover:brightness-110 active:scale-[0.97] disabled:opacity-50">
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                <>Create Account <ArrowRight className="h-4 w-4" /></>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
