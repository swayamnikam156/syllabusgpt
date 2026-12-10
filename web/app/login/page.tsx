"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_KEY!
);

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user.email ?? ""));
  }, []);

  async function signIn() {
    setMessage("Signing in...");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMessage(error.message);
    setUser(data.user.email ?? "");
    setPassword("");
    setMessage("");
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

  async function signOut() {
    await supabase.auth.signOut();
    setUser("");
  }

  const box = "border-2 border-black rounded-lg p-3";
  const button = `${box} bg-yellow-300 font-bold`;
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">{user ? "Your account" : "Log in"}</h1>
      {user ? (
        <>
          <p>Signed in as {user}</p>
          <button className={button} onClick={signOut}>Log out</button>
          <button className="underline" onClick={deleteAccount}>Delete my account</button>
        </>
      ) : (
        <>
          <input className={box} type="email" placeholder="Email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={box} type="password" placeholder="Password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className={button} onClick={signIn}>Log in</button>
        </>
      )}
      <p>{message}</p>
    </main>
  );
}
