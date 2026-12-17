"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_KEY!
);

export default function Account() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user.email ?? ""));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "signup" && password.length < 8) return setMessage("Use at least 8 characters.");
    if (mode === "signup" && password !== confirm) return setMessage("The passwords do not match.");
    setBusy(true);
    setMessage(mode === "signup" ? "Creating your account..." : "Signing in...");
    if (mode === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else { setUser(data.user.email ?? ""); setMessage(""); setPassword(""); }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) setMessage(error.message);
      else if (data.session) { setUser(email); setMessage(""); setPassword(""); }
      else if (data.user?.identities?.length === 0) setMessage("This email already has an account. Please log in.");
      else setMessage("Account created. Check your email and click the confirmation link, then log in.");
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

  const field = "w-full";
  return (
    <main className="wide" style={{ padding: 0, maxWidth: 460, margin: 0 }}>
      <div className="card">
        {user ? (
          <>
            <h2 className="text-xl">Signed in</h2>
            <p>{user}</p>
            <button onClick={signOut}>Log out</button>
            <button className="underline" onClick={deleteAccount}>Delete my account</button>
          </>
        ) : (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="text-xl">{mode === "login" ? "Log in" : "Create your account"}</h2>
            <input className={field} type="email" placeholder="Email" aria-label="Email" autoComplete="email"
              required value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className={field} type="password" placeholder="Password" aria-label="Password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === "signup" && (
              <input className={field} type="password" placeholder="Confirm password" aria-label="Confirm password"
                autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            )}
            <button className="yellow" type="submit" disabled={busy}>
              {mode === "login" ? "Log in" : "Create account"}
            </button>
            <button type="button" className="underline"
              onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>
              {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
            </button>
          </form>
        )}
        <p role="status">{message}</p>
      </div>
    </main>
  );
}
