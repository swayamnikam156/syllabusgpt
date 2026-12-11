import Link from "next/link";

const features = [["Cited answers", "Every answer shows the file and page it came from."],
  ["Practice with marking", "Quizzes from your notes, with marks and feedback."],
  ["A plan to exam day", "Daily revision that puts weak topics first."]];

export default function Home() {
  return (
    <main className="wide">
      <section className="row" style={{ alignItems: "center" }}>
        <div style={{ flex: "1 1 440px" }}>
          <h1 className="text-5xl leading-tight">Stop asking the internet. <mark>Ask your own notes.</mark></h1>
          <p className="text-lg my-4">Upload your syllabus, textbooks and notes. Get exam answers only from them.</p>
          <Link href="/login" className="btn yellow">Log in</Link>{" "}
          <Link href="/ask" className="btn">Open workspace</Link>
          <p className="note mt-3">Not in your material? It tells you.</p>
        </div>
        <div className="card shadow-ink" style={{ flex: "1 1 360px" }}>
          <b>Sample: State Lenz’s law (2 marks)</b>
          <p>The induced current flows in a direction that <mark>opposes the change in magnetic flux</mark> that produced it.</p>
          <p className="note">Physics_Textbook.pdf, page 212</p>
        </div>
      </section>
      <section className="row">
        {features.map(([t, d]) => (
          <article key={t} className="card"><h3 className="text-xl">{t}</h3><p>{d}</p></article>
        ))}
      </section>
    </main>
  );
}
