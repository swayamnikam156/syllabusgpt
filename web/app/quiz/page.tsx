"use client";
import { bearer } from "@/lib/auth";
import { useState } from "react";

type Item = { question: string; model_answer: string; answer?: string; result?: string };

export default function Quiz() {
  const [password, setPassword] = useState("");
  const [topic, setTopic] = useState("");
  const [subject, setSubject] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");

  async function post(path: string, body: object) {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (res?.ok) return res.json();
    setMessage(`Error: ${res?.status ?? "no connection"}`);
  }

  const change = (i: number, extra: Partial<Item>) =>
    setItems((old) => old.map((q, n) => (n === i ? { ...q, ...extra } : q)));

  async function start() {
    setItems([]);
    setMessage("Making questions...");
    const data = await post("/quiz", { topic, subject });
    if (!data) return;
    setItems(data.questions);
    setMessage(data.questions.length ? "" : "Not found in your material.");
  }

  async function mark(i: number) {
    const { question, model_answer, answer = "" } = items[i];
    change(i, { result: "Marking..." });
    const data = await post("/mark", { topic, question, model_answer, answer });
    change(i, { result: data
      ? `${data.score}/2. ${data.feedback} Model answer: ${model_answer}` : "Try again." });
  }

  const box = "border-2 border-gray-500 rounded-lg p-3";
  const button = `${box} bg-yellow-300 text-black font-bold`;
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">Practice quiz</h1>
      <select className={box} aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option><option>Physics</option><option>Chemistry</option><option>Maths</option><option>Biology</option><option>General</option></select>
      <input className={box} placeholder="Topic, for example Lenz law"
        value={topic} onChange={(e) => setTopic(e.target.value)} />
      <button className={button} onClick={start}>Make questions</button>
      <p>{message}</p>
      {items.map((q, i) => (
        <div key={i} className="flex flex-col gap-2">
          <p className="font-bold">{i + 1}. {q.question}</p>
          <textarea className={box} aria-label={`Answer ${i + 1}`}
            onChange={(e) => change(i, { answer: e.target.value })} />
          <button className={button} onClick={() => mark(i)}>Mark</button>
          <p>{q.result}</p>
        </div>
      ))}
    </main>
  );
}


