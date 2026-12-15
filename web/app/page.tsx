import Link from "next/link";

const cards = [["Cited answers", "Every answer shows the file and page it came from, so you can check it."],
  ["Practice with marking", "Quizzes made from your notes, marked out of the marks available, with feedback."],
  ["A plan to exam day", "Daily revision that puts your weak topics first."]];
const steps = [["Upload your files", "Syllabus, textbooks, notes and past papers."],
  ["Ask or practise", "Get exam-style answers, quizzes and flashcards."],
  ["Revise what is weak", "Track your scores and follow a daily plan."]];

export default function Home() {
  return (
    <main style={{ maxWidth: 1168, margin: "0 auto", padding: "0 24px 56px" }}>
      <section className="hero">
        <div>
          <p style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", color: "#1D4ED8" }}>Exam prep from your own material</p>
          <h1 style={{ margin: 0, fontSize: 56, lineHeight: 1.05 }}>Stop asking the internet. <mark>Ask your own notes.</mark></h1>
          <p style={{ margin: "24px 0 32px", fontSize: 19, lineHeight: 1.55, color: "#475569", maxWidth: 480 }}>
            Upload your syllabus, textbooks and notes. Every answer comes only from them, with the file and page it was found on.</p>
          <Link href="/ask" className="btn yellow" style={{ marginRight: 12 }}>Open workspace</Link>
          <Link href="/login" className="btn">Log in</Link>
        </div>
        <div>
          <div style={{ background: "#fff", border: "1px solid #CBD8E6", borderRadius: 14, padding: 28, boxShadow: "0 2px 0 #CBD8E6" }}>
            <p className="mut" style={{ margin: "0 0 12px", fontWeight: 600 }}>Sample question · 2 marks</p>
            <p style={{ margin: "0 0 16px", fontFamily: "var(--head)", fontSize: 22, fontWeight: 600 }}>State Lenz’s law.</p>
            <p style={{ margin: "0 0 20px", fontSize: 17, lineHeight: 1.6 }}>The induced current flows in a direction that opposes the change in magnetic flux that produced it.</p>
            <span className="chip">Physics_Textbook.pdf · page 212</span>
          </div>
          <div style={{ margin: "16px 0 0 40px", background: "#FDE68A", borderRadius: 12, padding: "16px 20px" }}><b>Not in your notes?</b> It says so, instead of guessing.</div>
        </div>
      </section>
      <h2 id="features" style={{ fontSize: 32, margin: "0 0 24px" }}>Built for the weeks before exams</h2>
      <div className="r3" style={{ marginBottom: 64 }}>
        {cards.map(([t, d]) => <div key={t} style={{ borderTop: "3px solid #0F172A", paddingTop: 16 }}><h3 style={{ margin: "0 0 8px", fontSize: 18 }}>{t}</h3><p className="mut" style={{ fontSize: 15, lineHeight: 1.55 }}>{d}</p></div>)}
      </div>
      <h2 id="how" style={{ fontSize: 32, margin: "0 0 24px" }}>How it works</h2>
      <div className="r3">
        {steps.map(([t, d], i) => (
          <div key={t} className="card"><span className="big">{i + 1}</span><b>{t}</b><span className="mut" style={{ fontSize: 15 }}>{d}</span></div>
        ))}
      </div>
    </main>
  );
}
