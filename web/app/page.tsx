"use client";
import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [password, setPassword] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<string[]>([]);

  async function ask() {
    setAnswer("Searching your notes...");
    setSources([]);
    const res = await fetch(`${API}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-app-password": password },
      body: JSON.stringify({ question }),
    }).catch(() => null);
    if (!res?.ok) return setAnswer(`Could not get an answer (${res?.status ?? "no connection"}).`);
    const data = await res.json();
    setAnswer(data.answer);
    setSources(data.sources);
  }

  async function upload(file?: File) {
    if (!file) return;
    setAnswer("Uploading...");
    setSources([]);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API}/upload`, {
      method: "POST", headers: { "x-app-password": password }, body: form,
    }).catch(() => null);
    setAnswer(res?.ok ? "Uploaded. Ask your question."
      : `Upload failed (${res?.status ?? "no connection"}).`);
  }

  const box = "border-2 border-gray-500 rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">SyllabusGPT</h1>
      <input className={box} type="password" placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <label className={box}>Upload a PDF:{" "}
        <input type="file" accept=".pdf" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <input className={box} placeholder="Ask your notes"
        value={question} onChange={(e) => setQuestion(e.target.value)} />
      <button className={`${box} bg-yellow-300 text-black font-bold`} onClick={ask}>Ask</button>
      <p className="whitespace-pre-wrap">{answer}</p>
      {sources.map((s) => <p key={s} className="text-sm">{s}</p>)}
    </main>
  );
}