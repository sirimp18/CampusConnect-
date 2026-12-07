"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertCircle, CheckCircle2, GraduationCap, Info, X } from "lucide-react";

type Toast = { id: string; message: string; type: "success" | "error" | "info" };
const ToastContext = createContext<{ toast: (message: string, type?: Toast["type"]) => void }>({
  toast: () => undefined,
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const toast = useCallback((message: string, type: Toast["type"] = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((current) => [...current, { id, message, type }]);
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4200);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border border-white/12 bg-navy2/95 px-4 py-3 text-sm text-ink shadow-2xl backdrop-blur"
          >
            {item.type === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" /> :
              item.type === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" /> :
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber" />}
            <span className="leading-relaxed">{item.message}</span>
            <button onClick={() => setItems((v) => v.filter((x) => x.id !== item.id))} aria-label="Dismiss notification" className="ml-auto text-muted hover:text-ink"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext).toast;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "amber" | "danger" | "subtle";
  size?: "sm" | "md";
  loading?: boolean;
};
export function Button({ variant = "primary", size = "md", loading, className = "", children, disabled, ...props }: ButtonProps) {
  const styles: Record<string, string> = {
    primary: "bg-teal text-white hover:bg-[#12968e]",
    ghost: "border border-white/12 bg-white/[0.04] text-ink hover:border-mint/35 hover:bg-white/[0.08]",
    amber: "bg-amber text-navy hover:bg-[#ffd28a]",
    danger: "border border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20",
    subtle: "bg-white/[0.06] text-ink hover:bg-white/[0.11]",
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint disabled:cursor-not-allowed disabled:opacity-50 ${size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5"} ${styles[variant]} ${className}`}
    >
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="cc-label">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted/75">{hint}</p>}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`cc-input ${props.className ?? ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`cc-input ${props.className ?? ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`cc-input min-h-[96px] resize-y ${props.className ?? ""}`} />;
}

export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: "neutral" | "teal" | "amber" | "green" | "red" | "blue"; className?: string }) {
  const tones: Record<string, string> = {
    neutral: "border-white/12 bg-white/[0.06] text-muted",
    teal: "border-teal/30 bg-teal/12 text-mint",
    amber: "border-amber/30 bg-amber/10 text-amber",
    green: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    red: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    blue: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { tone: "neutral" | "teal" | "amber" | "green" | "red" | "blue"; label: string }> = {
    submitted: { tone: "blue", label: "Submitted" },
    under_review: { tone: "amber", label: "Under Review" },
    shortlisted: { tone: "teal", label: "Shortlisted" },
    accepted: { tone: "green", label: "Accepted" },
    rejected: { tone: "red", label: "Rejected" },
    pending: { tone: "amber", label: "Pending Review" },
    approved: { tone: "green", label: "Approved" },
    verified: { tone: "teal", label: "Verified" },
    open: { tone: "red", label: "Open" },
    investigating: { tone: "amber", label: "Investigating" },
    resolved: { tone: "green", label: "Resolved" },
    active: { tone: "green", label: "Active" },
    suspended: { tone: "red", label: "Suspended" },
  };
  const value = map[status] ?? { tone: "neutral" as const, label: status.replaceAll("_", " ") };
  return <Badge tone={value.tone}>{value.label}</Badge>;
}

export function Modal({ open, onClose, title, description, children, wide = false }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/80 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`animate-fade-in my-auto w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-2xl border border-white/12 bg-navy2 shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div><h2 className="text-lg font-bold">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-muted transition hover:bg-white/10 hover:text-ink"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.025] px-6 py-12 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-teal/25 bg-teal/10 text-mint">{icon}</div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal text-white shadow-[0_8px_22px_rgba(22,163,154,.26)]"><GraduationCap className="h-5 w-5" /></span>
      {!compact && <span className="text-[17px] font-extrabold tracking-tight text-ink">Campus<span className="text-mint">Connect</span></span>}
    </span>
  );
}

export function Avatar({ name, size = "md", tone = "teal", src }: { name: string; size?: "sm" | "md" | "lg"; tone?: "teal" | "amber" | "blue"; src?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "CC";
  const sizes = { sm: "h-8 w-8 text-[10px]", md: "h-10 w-10 text-xs", lg: "h-14 w-14 text-base" };
  const tones = { teal: "bg-teal/20 text-mint border-teal/30", amber: "bg-amber/15 text-amber border-amber/30", blue: "bg-sky-400/15 text-sky-300 border-sky-400/30" };
  return (
    <span className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-xl border font-bold ${sizes[size]} ${tones[tone]}`}>
      {initials}
      {src && <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
    </span>
  );
}
