import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, CheckCircle2 } from "lucide-react";

const steps = [
  { label: "Initializing Security Protocols", duration: 600 },
  { label: "Generating RSA Key Pair (2048-bit)", duration: 800 },
  { label: "Establishing AES-256 Encryption", duration: 700 },
  { label: "Verifying Credentials via JWT", duration: 600 },
  { label: "Connecting to Secure Server", duration: 500 },
  { label: "Session Established", duration: 400 },
];

export default function SystemMonitorPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);

  useEffect(() => {
    if (currentStep >= steps.length) return;
    const timer = setTimeout(() => {
      setCompleted((prev) => [...prev, currentStep]);
      setCurrentStep((prev) => prev + 1);
    }, steps[currentStep].duration);
    return () => clearTimeout(timer);
  }, [currentStep]);

  return (
    <div className="flex min-h-screen items-center justify-center bank-gradient text-primary-foreground">
      <div className="w-full max-w-md px-6">
        <div className="mb-10 text-center animate-fade-in-up">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold mb-1">System Initialization</h1>
          <p className="text-sm text-white/40">Secure Boot Sequence</p>
        </div>

        <div className="space-y-3">
          {steps.map((step, i) => {
            const isDone = completed.includes(i);
            const isActive = currentStep === i && !isDone;

            return (
              <div
                key={i}
                className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-all duration-500 ${
                  isDone
                    ? "border-primary/30 bg-primary/10"
                    : isActive
                    ? "border-white/20 bg-white/5"
                    : "border-white/5 bg-transparent opacity-30"
                }`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                ) : isActive ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent shrink-0" />
                ) : (
                  <div className="h-4 w-4 rounded-full border border-white/20 shrink-0" />
                )}
                <span className={isDone ? "text-white" : isActive ? "text-white/80" : "text-white/30"}>
                  {step.label}
                </span>
                {isDone && (
                  <span className="ml-auto text-xs font-mono text-primary">OK</span>
                )}
              </div>
            );
          })}
        </div>

        {currentStep >= steps.length && (
          <div className="mt-8 text-center animate-fade-in-up">
            <p className="text-sm text-primary font-medium mb-1">All Systems Operational</p>
            <p className="text-xs text-white/30">Secure session active — all cryptography modules loaded</p>
          </div>
        )}
      </div>
    </div>
  );
}
