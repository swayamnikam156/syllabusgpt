"use client";
import { useState } from "react";
import { bearer } from "@/lib/auth";

export default function Assignment() {
  const [question, setQuestion] = useState("");
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<string[]>([]);

  async function send() {
    setAnswer("Reading your notes...");
    setSources([]);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/hint`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ question, draft }),
    }).catch(() => null);
    if (!res?.ok) return setAnswer(`Error: ${res?.status ?? "no connection"}`);
    const data = await res.json();
    setAnswer(data.answer);
    setSources(data.sources);
  }

  const box = "border-2 border-black rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">Assignment helper</h1>
      <textarea className={box} placeholder="Paste one assignment question"
        value={question} onChange={(e) => setQuestion(e.target.value)} />
      <textarea className={`${box} min-h-40`} placeholder="Your draft (leave empty for hints)"
        value={draft} onChange={(e) => setDraft(e.target.value)} />
      <button className={`${box} bg-yellow-300 font-bold`} onClick={send}>
        {draft.trim() ? "Check my draft" : "Give me hints"}
      </button>
      <p className="whitespace-pre-wrap">{answer}</p>
      {sources.map((s) => <p key={s} className="text-sm">{s}</p>)}
    </main>
  );
}