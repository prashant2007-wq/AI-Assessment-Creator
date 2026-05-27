"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, ArrowLeft } from "lucide-react";

export default function TeacherLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSession] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(localStorage.getItem("vedaai_teacher"));
  });

  useEffect(() => {
    if (hasSession) {
      router.replace("/");
    }
  }, [router, hasSession]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password to continue.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      localStorage.setItem("vedaai_teacher", JSON.stringify({ email: email.trim(), name: email.split("@")[0] }));
      router.push("/");
    }, 400);
  };

  if (hasSession) {
    return null;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", background: "radial-gradient(circle at top, rgba(139, 92, 246, 0.14), transparent 32%), radial-gradient(circle at bottom right, rgba(236, 72, 153, 0.1), transparent 24%)" }}>
      <div className="glass-panel" style={{ width: "100%", maxWidth: "520px", padding: "36px 32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
          <div>
            <p style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-secondary)", marginBottom: "8px" }}>Teacher Login</p>
            <h1 style={{ fontSize: "32px", fontWeight: 800, lineHeight: 1.05 }}>Welcome back to VedaAI</h1>
            <p style={{ color: "var(--text-secondary)", marginTop: "12px", lineHeight: 1.7 }}>Sign in with your teacher credentials to manage your AI-generated assessments and print exam papers.</p>
          </div>
          <div style={{ width: "56px", height: "56px", borderRadius: "18px", display: "grid", placeItems: "center", background: "rgba(139, 92, 246, 0.12)" }}>
            <Lock size={28} color="var(--color-primary)" />
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "18px" }}>
          <label style={{ display: "grid", gap: "8px", fontSize: "14px", fontWeight: 600, color: "var(--text-secondary)" }}>
            Email Address
            <div style={{ position: "relative" }}>
              <User size={16} style={{ position: "absolute", top: "50%", left: "14px", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.edu"
                className="premium-input"
                style={{ paddingLeft: "42px" }}
              />
            </div>
          </label>

          <label style={{ display: "grid", gap: "8px", fontSize: "14px", fontWeight: 600, color: "var(--text-secondary)" }}>
            Password
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", top: "50%", left: "14px", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="premium-input"
                style={{ paddingLeft: "42px" }}
              />
            </div>
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", fontSize: "14px", color: "var(--text-secondary)" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
              <input
                type="checkbox"
                style={{ width: "16px", height: "16px", accentColor: "var(--color-primary)" }}
              />
              Remember me
            </label>
            <Link href="#" style={{ color: "var(--color-primary)", fontWeight: 600, textDecoration: "none" }}>Forgot password?</Link>
          </div>

          {error && (
            <div style={{ color: "#fb7185", background: "rgba(251, 113, 133, 0.12)", border: "1px solid rgba(251, 113, 133, 0.25)", borderRadius: "12px", padding: "14px" }}>
              {error}
            </div>
          )}

          <button type="submit" className="glow-btn" disabled={isSubmitting} style={{ width: "100%", justifyContent: "center", padding: "16px 20px" }}>
            {isSubmitting ? "Signing in…" : "Login as Teacher"}
          </button>
        </form>

        <div style={{ marginTop: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
          <Link href="/" style={{ textDecoration: "none" }}>
            <button className="ghost-btn" style={{ borderRadius: "12px", padding: "12px 18px", border: "1px solid var(--border-subtle)", background: "rgba(255,255,255,0.04)" }}>
              <ArrowLeft size={16} /> Back to Dashboard
            </button>
          </Link>
          <span style={{ color: "var(--text-secondary)", fontSize: "13px" }}>Secure teacher-only access</span>
        </div>
      </div>
    </div>
  );
}
