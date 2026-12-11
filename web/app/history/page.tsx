"use client";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

type Item = { id: number; question: string; answer: string };

export default function History() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("Loading...");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/history`, {
        headers: { Authorization: await bearer() },
      }).catch(() => null);
      if (!res?.ok) return setMessage(`Error: ${res?.status ?? "no connection"}`);
      const data = await res.json();
      setItems(data.items);
      setMessage(data.items.length ? "" : "No questions yet.");
    }
    load();
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">History</h1>
      <p>{message}</p>
      <input className="border-2 border-black rounded-lg p-3" placeholder="Search your questions" value={search} onChange={(e) => setSearch(e.target.value)} />
      {items.filter((i) => (i.question + " " + i.answer).toLowerCase().includes(search.toLowerCase())).map((i) => (
        <details key={i.id} className="border-2 border-black rounded-lg p-3">
          <summary className="font-bold">{i.question}</summary>
          <p className="whitespace-pre-wrap pt-2">{i.answer}</p>
        </details>
      ))}
    </main>
  );
}
