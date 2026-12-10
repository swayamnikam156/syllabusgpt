"use client";
import { useState } from "react";

export default function Progress() {
  const [password, setPassword] = useState("");
  const [topics, setTopics] = useState<{ topic: string; percent: number }[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    setMessage("Loading...");
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/progress`, {
      headers: { "x-app-password": password },
    }).catch(() => null);
    if (!res?.ok) return setMessage(`Error: ${res?.status ?? "no connection"}`);
    const data = await res.json();
    setTopics(data.topics);
    setMessage(data.topics.length ? "Weakest topics first" : "Take a quiz first.");
  }

  const box = "border-2 border-gray-500 rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">My progress</h1>
      <input className={box} type="password" placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className={`${box} bg-yellow-300 text-black font-bold`} onClick={load}>Show</button>
      <p>{message}</p>
      {topics.map((t) => (
        <div key={t.topic}>
          <p>{t.topic}: {t.percent}%</p>
          <progress className="w-full" max={100} value={t.percent} />
        </div>
      ))}
    </main>
  );
}