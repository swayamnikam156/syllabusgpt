"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_KEY!
);

type Mode = "login" | "signup" | "forgot" | "reset";

export default function Account() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setMode("reset");
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user.email ?? ""));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setMode("reset");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const go = (next: Mode) => { setMode(next); setMessage(""); setPassword(""); setConfirm(""); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if ((mode === "signup" || mode === "reset") && password.length < 8) return setMessage("Use at least 8 characters.");
    if ((mode === "signup" || mode === "reset") && password !== confirm) return setMessage("The passwords do not match.");
    setBusy(true);
    setMessage("Please wait...");
    if (mode === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else { setUser(data.user.email ?? ""); setMessage(""); setPassword(""); }
    } else if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) setMessage(error.message);
      else if (data.session) { setUser(email); setMessage(""); setPassword(""); }
      else if (data.user?.identities?.length === 0) setMessage("This email already has an account. Please log in.");
      else setMessage("Account created. Check your email and click the confirmation link, then log in.");
    } else if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      setMessage(error ? error.message : "If this email has an account, a reset link is on its way. Check your inbox.");
    } else {
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) setMessage(error.message);
      else { setUser(data.user.email ?? ""); setMode("login"); setPassword(""); setConfirm(""); setMessage("Password updated. You are signed in."); }
    }
    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser("");
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all your data? This cannot be undone.")) return;
    const { data } = await supabase.auth.getSession();
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/account`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${data.session?.access_token}` },
    }).catch(() => null);
    if (!res?.ok) return setMessage("Could not delete the account.");
    await supabase.auth.signOut({ scope: "local" });
    setUser("");
    setMessage("Account deleted.");
  }

  const titles: Record<Mode, string> = { login: "Log in", signup: "Create your account",
    forgot: "Reset your password", reset: "Choose a new password" };
  const needsEmail = mode !== "reset";
  const needsPassword = mode !== "forgot";
  const needsConfirm = mode === "signup" || mode === "reset";

  return (
    <main className="wide" style={{ padding: 0, maxWidth: 460, margin: 0 }}>
      <div className="card">
        {user && mode !== "reset" ? (
          <>
            <h2 className="text-xl">Signed in</h2>
            <p>{user}</p>
            <button onClick={signOut}>Log out</button>
            <button className="underline" onClick={deleteAccount}>Delete my account</button>
          </>
        ) : (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="text-xl">{titles[mode]}</h2>
            {mode === "forgot" && <p className="mut">Enter your email and we will send you a link to reset your password.</p>}
            {needsEmail && (
              <input className="w-full" type="email" placeholder="Email" aria-label="Email" autoComplete="email"
                required value={email} onChange={(e) => setEmail(e.target.value)} />
            )}
            {needsPassword && (
              <input className="w-full" type="password" aria-label="Password"
                placeholder={mode === "reset" ? "New password" : "Password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
            {needsConfirm && (
              <input className="w-full" type="password" placeholder="Confirm password" aria-label="Confirm password"
                autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            )}
            <button className="yellow" type="submit" disabled={busy}>
              {{ login: "Log in", signup: "Create account", forgot: "Send reset link", reset: "Save new password" }[mode]}
            </button>
            {mode === "login" && (
              <>
                <button type="button" className="underline" onClick={() => go("forgot")}>Forgot password?</button>
                <button type="button" className="underline" onClick={() => go("signup")}>New here? Create an account</button>
              </>
            )}
            {(mode === "signup" || mode === "forgot") && (
              <button type="button" className="underline" onClick={() => go("login")}>Back to log in</button>
            )}
          </form>
        )}
        <p role="status">{message}</p>
      </div>
    </main>
  );
}
