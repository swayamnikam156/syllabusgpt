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
  const [pick, setPick] = useState(0);

  const problem = (code?: number) => code === 401 ? "Please log in (Account)."
    : code === 429 ? "Daily limit reached."
    : code === 503 ? "The AI is busy or out of free quota. Please try again in a minute."
    : code === 500 ? "Server error. Please try again."
    : `Something went wrong (${code ?? "no connection"}).`;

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
    if (!res?.ok) return setStatus(problem(res?.status));
    setStatus("Reading file...");
    for (let i = 0; i < 400; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const poll = await fetch(`${API}/jobs`, { headers: { Authorization: await bearer() } }).catch(() => null);
      if (!poll?.ok) continue;
      const job = (await poll.json()).jobs.find((j: { name: string }) => j.name === f.name);
      if (!job) return setStatus("Status lost. Check Files in a minute.");
      if (job.state === "done") { setStatus("Uploaded."); return loadFiles(); }
      if (job.state === "error") return setStatus(job.message);
      setStatus(job.total ? `Processing ${job.done} of ${job.total}...` : "Reading file...");
    }
  }

  async function ask() {
    if (!question.trim()) return;
    setAsked(question);
    setReply({ answer: "Searching your notes...", sources: [] });
    setPick(0);
    const res = await fetch(`${API}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ question, style, file, subject }),
    }).catch(() => null);
    setReply(res?.ok ? await res.json() : { answer: problem(res?.status), sources: [] });
  }

  const picked = reply.sources[pick];
  return (
    <main className="wide" style={{ padding: 0, gap: 0 }}>
      <div className="wsg">
        <section style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
          <div className="row" style={{ alignItems: "center", gap: 8, paddingBottom: 16, borderBottom: "1px solid #CBD8E6" }}>
            <span className="mut">Answering only from</span>
            <select aria-label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setFile(""); }}>
              <option value="">All subjects</option>
              {["Physics", "Chemistry", "Maths", "Biology", "General"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="File" value={file} onChange={(e) => setFile(e.target.value)}>
              <option value="">All files</option>
              {files.map((f) => <option key={f}>{f}</option>)}
            </select>
            <label className="btn" style={{ cursor: "pointer" }}>Upload file
              <input className="sr-only" type="file" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.mp3,.wav"
                onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <span className="mut">{status}</span>
          </div>
          <div style={{ minHeight: 360, display: "flex", flexDirection: "column", gap: 20 }}>
            {asked && <div className="bubble-me">{asked}</div>}
            <div className="card" style={{ maxWidth: "86%", borderRadius: 14, padding: 22, flex: "none" }}>
              <p className="whitespace-pre-wrap" style={{ fontSize: 17, lineHeight: 1.6 }}>
                {reply.answer || "Upload your notes, then ask a question."}</p>
              {!!reply.sources.length && (
                <div className="row" style={{ gap: 8 }}>
                  {reply.sources.map((s, i) => (
                    <button key={s + i} className="chip" style={{ minHeight: 0, border: 0, background: i === pick ? "#1D4ED8" : "#DCE9F8", color: i === pick ? "#fff" : "#1D4ED8" }}
                      onClick={() => setPick(i)}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <select aria-label="Answer style" value={style} onChange={(e) => setStyle(e.target.value)}>
              {["Short, 2 to 3 marks", "Standard, 5 marks", "Long, 10 marks", "Simple explanation"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className="ask-row" style={{ flex: "1 1 320px" }}>
              <input aria-label="Ask a question from your notes" placeholder="Ask a question from your notes" value={question}
                onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask()} />
              <button className="yellow" onClick={ask}>Ask</button>
            </div>
          </div>
        </section>
        <aside className="srcpanel">
          <p className="mut" style={{ margin: "0 0 4px", fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>Source</p>
          {picked ? (<>
            <p style={{ margin: "0 0 16px", fontWeight: 600 }}>{picked}</p>
            <p className="mut" style={{ fontFamily: "var(--head)", fontSize: 15, lineHeight: 1.7 }}>{reply.texts?.[pick]}</p>
          </>) : <p className="mut">The source of each answer appears here.</p>}
        </aside>
      </div>
    </main>
  );
}
