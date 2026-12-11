"use client";
import { bearer } from "@/lib/auth";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [password, setPassword] = useState("");
  const [answer, setAnswer] = useState("");
  const [question, setQuestion] = useState("");
  const [file, setFile] = useState("");
  const [subject, setSubject] = useState("");
  const [files, setFiles] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch(`${API}/files`, { headers: { Authorization: await bearer() } })
        .catch(() => null);
      if (res?.ok) setFiles((await res.json()).files);
    })();
  }, [answer]);
  const [style, setStyle] = useState("Short, 2 to 3 marks");
  
  const [sources, setSources] = useState<string[]>([]);
  const [texts, setTexts] = useState<string[]>([]);

  async function ask() {
    setAnswer("Searching your notes...");
    setSources([]);
    const res = await fetch(`${API}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ question, style, file, subject }),
    }).catch(() => null);
    if (!res?.ok) return setAnswer(`Could not get an answer (${res?.status ?? "no connection"}).`);
    const data = await res.json();
    setAnswer(data.answer);
    setSources(data.sources); setTexts(data.texts ?? []);
  }

  async function upload(file?: File) {
    if (!file) return;
    setAnswer("Uploading...");
    setSources([]);
    const form = new FormData();
    form.append("file", file); form.append("subject", subject || "General");
    const res = await fetch(`${API}/upload`, {
      method: "POST", headers: { Authorization: await bearer() }, body: form,
    }).catch(() => null);
    setAnswer(res?.ok ? "Uploaded. Ask your question."
      : `Upload failed (${res?.status ?? "no connection"}).`);
  }

  const box = "border-2 border-gray-500 rounded-lg p-3";
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">SyllabusGPT</h1>
      <select className={box} aria-label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setFile(""); }}><option value="">All subjects</option><option>Physics</option><option>Chemistry</option><option>Maths</option><option>Biology</option><option>General</option></select>
      <label className={box}>Upload a file:{" "}
        <input type="file" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.mp3,.wav" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <select className={box} aria-label="Answer style" value={style} onChange={(e) => setStyle(e.target.value)}><option>Short, 2 to 3 marks</option><option>Standard, 5 marks</option><option>Long, 10 marks</option><option>Simple explanation</option></select>
      <select className={box} aria-label="File" value={file} onChange={(e) => setFile(e.target.value)}><option value="">All my files</option>{files.map((f) => <option key={f}>{f}</option>)}</select>
      <input className={box} placeholder="Ask your notes"
        value={question} onChange={(e) => setQuestion(e.target.value)} />
      <button className={`${box} bg-yellow-300 text-black font-bold`} onClick={ask}>Ask</button>
      <p className="whitespace-pre-wrap">{answer}</p>
      {sources.map((s, i) => <details key={s + i} className="text-sm"><summary>{s}</summary><p className="p-3">{texts[i]}</p></details>)}
    </main>
  );
}








