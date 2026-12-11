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
      <div className="row" style={{ background: "none", border: 0, padding: 0 }}>
        <aside className="card side">
          <h2 className="text-xl">My files</h2>
          <select aria-label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setFile(""); }}>
            <option value="">All subjects</option>
            {["Physics", "Chemistry", "Maths", "Biology", "General"].map((s) => <option key={s}>{s}</option>)}
          </select>
          {["", ...files].map((f) => (
            <button key={f} className={f === file ? "yellow" : ""} onClick={() => setFile(f)}>{f || "All files"}</button>
          ))}
          <label className="btn text-center">Upload file
            <input className="sr-only" type="file" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.mp3,.wav"
              onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          <p className="note">{status}</p>
        </aside>
        <section className="card chat">
          <h1 className="text-2xl">Ask your material</h1>
          {asked && <p style={{ alignSelf: "flex-end", background: "#23201a", color: "#fffdf6", borderRadius: 10, padding: "10px 14px" }}>{asked}</p>}
          <p className="whitespace-pre-wrap">{reply.answer}</p>
          <div style={{ marginTop: "auto" }} className="flex flex-col gap-2">
            <select aria-label="Answer style" value={style} onChange={(e) => setStyle(e.target.value)}>
              {["Short, 2 to 3 marks", "Standard, 5 marks", "Long, 10 marks", "Simple explanation"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className="flex gap-2">
              <input className="flex-1" aria-label="Your question" placeholder="Type a question" value={question}
                onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask()} />
              <button className="yellow" onClick={ask}>Ask</button>
            </div>
          </div>
        </section>
        <aside className="card side">
          <h2 className="text-xl">Sources</h2>
          {!reply.sources.length && <p className="note">Sources appear here.</p>}
          {reply.sources.map((s, i) => (
            <details key={s + i}><summary><b>{s}</b></summary><p className="pt-2">{reply.texts?.[i]}</p></details>
          ))}
        </aside>
      </div>
    </main>
  );
}
