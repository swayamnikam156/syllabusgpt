"use client";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Summary() {
  const [files, setFiles] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch(`${API}/files`, { headers: { Authorization: await bearer() } })
        .catch(() => null);
      if (!res?.ok) return setAnswer(`Error: ${res?.status ?? "no connection"}`);
      setFiles((await res.json()).files);
    })();
  }, []);

  async function make() {
    setAnswer("Summarising...");
    const res = await fetch(`${API}/summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ name }),
    }).catch(() => null);
    if (!res?.ok) return setAnswer(`Error: ${res?.status ?? "no connection"}`);
    const data = await res.json();
    setAnswer(data.answer + (data.partial ? "\n\nOnly the first part of this file was summarised." : ""));
  }

  const box = "border-2 border-black rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">Summary</h1>
      <select className={box} aria-label="File" value={name} onChange={(e) => setName(e.target.value)}>
        <option value="">Choose a file</option>
        {files.map((f) => <option key={f}>{f}</option>)}
      </select>
      <button className={`${box} bg-yellow-300 font-bold`} disabled={!name} onClick={make}>
        Summarise
      </button>
      <p className="whitespace-pre-wrap">{answer}</p>
    </main>
  );
}