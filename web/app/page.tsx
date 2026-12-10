"use client";
import { useState } from "react";

export default function Home() {
  const [password, setPassword] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<string[]>([]);

  async function ask() {
    setAnswer("Searching your notes...");
    setSources([]);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-app-password": password },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setAnswer(data.answer);
      setSources(data.sources);
    } catch {
      setAnswer("Could not get an answer. Check the password and the server.");
    }
  }

  const box = "border-2 border-black rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">SyllabusGPT</h1>
      <input className={box} type="password" placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <input className={box} placeholder="Ask your notes"
        value={question} onChange={(e) => setQuestion(e.target.value)} />
      <button className={`${box} bg-yellow-300 text-black font-bold`} onClick={ask}>Ask</button>
      <p className="whitespace-pre-wrap">{answer}</p>
      {sources.map((s) => <p key={s} className="text-sm">{s}</p>)}
    </main>
  );
}