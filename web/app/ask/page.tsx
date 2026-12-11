"use client";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL;
type Reply = { answer: string; sources: string[]; texts?: string[] };

export default function Workspace() {
  const [files, setFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [subject, setSubject] = useState("");
  const [style, setStyle] = useState("Short, 2 to 3 marks");
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [reply, setReply] = useState<Reply>({ answer: "", sources: [] });
  const [status, setStatus] = useState("");
  const [days, setDays] = useState("Not set");
  const [average, setAverage] = useState("–");
  const [weak, setWeak] = useState("Take a quiz");

  useEffect(() => {
    const exam = localStorage.getItem("exam");
    if (exam) setDays(`${Math.max(0, Math.ceil((new Date(exam).getTime() - Date.now()) / 86400000))} days`);
    (async () => {
      const res = await fetch(`${API}/progress`, { headers: { Authorization: await bearer() } }).catch(() => null);
      if (!res?.ok) return;
      const t: { topic: string; percent: number }[] = (await res.json()).topics;
      if (!t.length) return;
      setAverage(`${Math.round(t.reduce((a, x) => a + x.percent, 0) / t.length)}%`);
      setWeak(t[0].topic);
    })();
  }, []);

  const problem = (code?: number) => code === 401 ? "Please log in (Account)."
    : code === 429 ? "Daily limit reached." : `Something went wrong (${code ?? "no connection"}).`;

  async function loadFiles() {
    const res = await fetch(`${API}/files`, { headers: { Authorization: await bearer() } }).catch(() => null);
    if (res?.ok) setFiles((await res.json()).files);
    else setStatus(problem(res?.status));
  }
  useEffect(() => { loadFiles(); }, []);

  async function upload(f?: File) {
    if (!f) return;
    setStatus("Uploading...");
    const form = new FormData();
    form.append("file", f);
    form.append("subject", subject || "General");
    const res = await fetch(`${API}/upload`, {
      method: "POST", headers: { Authorization: await bearer() }, body: form,
    }).catch(() => null);
    setStatus(res?.ok ? "Uploaded." : problem(res?.status));
    if (res?.ok) loadFiles();
  }

  async function ask() {
    if (!question.trim()) return;
    setAsked(question);
    setReply({ answer: "Searching your notes...", sources: [] });
    const res = await fetch(`${API}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ question, style, file, subject }),
    }).catch(() => null);
    setReply(res?.ok ? await res.json() : { answer: problem(res?.status), sources: [] });
  }

  return (
    <main className="wide">
      <h1 className="text-3xl">What are we studying today?</h1>
      <section className="row">
        {[[days, "to your exam"], [average, "practice average"], [weak, "weakest topic"]].map(([a, b]) => (
          <article key={b} className="card"><b className="text-2xl" style={{ color: "#4f46e5" }}>{a}</b>{b}</article>
        ))}
      </section>
      <section className="row">
        <div className="card chat">
          {asked && <p style={{ alignSelf: "flex-end", background: "#4f46e5", color: "#fff", borderRadius: 14, padding: "10px 16px" }}>{asked}</p>}
          <p className="whitespace-pre-wrap">{reply.answer || "Upload your notes, then ask a question."}</p>
          <p className="note" style={{ marginTop: "auto" }}>{status}</p>
          <div className="pick">
            <select aria-label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setFile(""); }}>
              <option value="">All subjects</option>
              {["Physics", "Chemistry", "Maths", "Biology", "General"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="File" value={file} onChange={(e) => setFile(e.target.value)}>
              <option value="">All files</option>
              {files.map((f) => <option key={f}>{f}</option>)}
            </select>
            <select aria-label="Answer style" value={style} onChange={(e) => setStyle(e.target.value)}>
              {["Short, 2 to 3 marks", "Standard, 5 marks", "Long, 10 marks", "Simple explanation"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <label className="cursor-pointer">+ Upload file
              <input className="sr-only" type="file" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.mp3,.wav"
                onChange={(e) => upload(e.target.files?.[0])} />
            </label>
          </div>
          <div className="ask-box">
            <input aria-label="Your question" placeholder="Ask your notes…" value={question}
              onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask()} />
            <button className="yellow" onClick={ask}>Ask</button>
          </div>
        </div>
        <aside className="card side">
          <h2 className="text-xl">Sources</h2>
          {!reply.sources.length && <p className="note">Sources appear here.</p>}
          {reply.sources.map((s, i) => (
            <details key={s + i}><summary><b>{s}</b></summary><p className="pt-2">{reply.texts?.[i]}</p></details>
          ))}
        </aside>
      </section>
    </main>
  );
}
