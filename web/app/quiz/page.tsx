"use client";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL;
type Item = { question: string; model_answer: string; answer?: string; result?: string };

export default function Quiz() {
  const [files, setFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [topic, setTopic] = useState("");
  const [label, setLabel] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch(`${API}/files`, { headers: { Authorization: await bearer() } })
        .catch(() => null);
      if (res?.ok) setFiles((await res.json()).files);
    })();
  }, []);

  async function post(path: string, body: object) {
    const res = await fetch(`${API}${path}`, {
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
    setLabel(file ? file.replace(/\.[^.]+$/, "") : topic);
    const data = await post("/quiz", { topic, file });
    if (!data) return;
    setItems(data.questions);
    setMessage(data.questions.length ? "" : "Not found in your material.");
  }

  async function mark(i: number) {
    const { question, model_answer, answer = "" } = items[i];
    change(i, { result: "Marking..." });
    const data = await post("/mark", { topic: label, question, model_answer, answer });
    change(i, { result: data
      ? `${data.score}/2. ${data.feedback} Model answer: ${model_answer}` : "Try again." });
  }

  const box = "border-2 border-black rounded-lg p-3";
  const button = `${box} bg-yellow-300 font-bold`;
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">Chapter quiz</h1>
      <select className={box} aria-label="Chapter" value={file} onChange={(e) => setFile(e.target.value)}>
        <option value="">All chapters (type a topic)</option>
        {files.map((f) => <option key={f}>{f}</option>)}
      </select>
      <input className={box} placeholder="Topic (optional if you picked a chapter)"
        value={topic} onChange={(e) => setTopic(e.target.value)} />
      <button className={button} disabled={!file && !topic.trim()} onClick={start}>
        Make questions
      </button>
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