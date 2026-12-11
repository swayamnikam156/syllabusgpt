"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

type Topic = { topic: string; percent: number };

export default function Progress() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [exam, setExam] = useState("");
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    setExam(localStorage.getItem("exam") ?? "");
    (async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/progress`, {
        headers: { Authorization: await bearer() },
      }).catch(() => null);
      if (!res?.ok) return setMessage(res?.status === 401 ? "Please log in (Account)." : "Could not load progress.");
      const data = await res.json();
      setTopics(data.topics);
      setMessage(data.topics.length ? "" : "Take a quiz first.");
    })();
  }, []);

  const days = exam ? Math.max(0, Math.ceil((new Date(exam).getTime() - Date.now()) / 86400000)) : null;
  const average = topics.length ? Math.round(topics.reduce((a, t) => a + t.percent, 0) / topics.length) : 0;
  const stats = [[days === null ? "–" : String(days), "days until your exam"],
    [String(topics.length), "topics practised"], [`${average}%`, "practice average"]];

  return (
    <main className="wide">
      <h1 className="text-3xl">Your progress</h1>
      <p>{message}</p>
      <section className="row">
        {stats.map(([n, label]) => <article key={label} className="card"><span className="big">{n}</span>{label}</article>)}
      </section>
      <section className="row">
        <article className="card">
          <h2 className="text-2xl">Weak topics</h2>
          {topics.slice(0, 6).map((t) => (
            <div key={t.topic}><p>{t.topic}: {t.percent}%</p><div className="bar"><i style={{ width: `${t.percent}%` }} /></div></div>
          ))}
        </article>
        <article className="card">
          <h2 className="text-2xl">Today’s plan</h2>
          <label>Exam date: <input type="date" value={exam}
            onChange={(e) => { setExam(e.target.value); localStorage.setItem("exam", e.target.value); }} /></label>
          {topics.slice(0, 2).map((t) => <p key={t.topic}>Revise {t.topic}</p>)}
          <p>Take a short quiz and review your mistakes.</p>
          <Link href="/quiz" className="btn yellow">Start quiz</Link>
        </article>
      </section>
    </main>
  );
}
