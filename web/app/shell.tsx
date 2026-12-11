"use client";
import { CSSProperties } from "react";
import { usePathname } from "next/navigation";

type Page = { icon: string; title: string; line: string; color: string; steps?: string[] };

const pages: Record<string, Page> = {
  "/ask": { icon: "💬", title: "Ask your notes", line: "Every answer comes with its source.", color: "#4f46e5" },
  "/quiz": { icon: "🎯", title: "Quiz arena", line: "Test yourself and get marked.", color: "#be185d",
    steps: ["Choose a subject and type a topic.", "Answer in your own words.", "Mark it and compare with the model answer."] },
  "/flashcards": { icon: "🃏", title: "Flashcards", line: "Think first, then tap to check.", color: "#7c3aed",
    steps: ["Type a topic and make cards.", "Say the answer aloud.", "Tap the card to check."] },
  "/summary": { icon: "📝", title: "Quick revision", line: "Turn a file into short points.", color: "#0f766e",
    steps: ["Choose a file.", "Press Summarise.", "Check key points against the pages."] },
  "/assignment": { icon: "🧩", title: "Assignment coach", line: "Hints to help you write it yourself.", color: "#c2410c",
    steps: ["Paste one question.", "Get hints and write your draft.", "Paste the draft to find missing points."] },
  "/files": { icon: "📚", title: "Your library", line: "Everything you have uploaded.", color: "#1d4ed8",
    steps: ["Upload files from Workspace.", "See them listed here.", "Delete files you no longer need."] },
  "/history": { icon: "🕘", title: "History", line: "Look back at your questions.", color: "#475569",
    steps: ["Search for a word.", "Open a question.", "Read the answer again."] },
  "/progress": { icon: "📈", title: "Your progress", line: "Spot weak topics and plan ahead.", color: "#047857",
    steps: ["Take quizzes.", "Set your exam date.", "Revise your weakest topics first."] },
  "/login": { icon: "👤", title: "Your account", line: "Log in, log out or manage your data.", color: "#6d28d9",
    steps: ["Log in with your email.", "Study with your own files.", "Log out on shared computers."] },
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const page = pages[usePathname()];
  const top = <div className="topbar"><strong>SyllabusGPT</strong><span>Ask your own notes.</span></div>;
  if (!page) return <>{top}{children}</>;
  return (
    <div key={page.title} style={{ "--accent": page.color } as CSSProperties}>
      {top}
      <div className="banner"><i aria-hidden="true">{page.icon}</i><p><b>{page.title}</b>{page.line}</p></div>
      <div className={page.steps ? "feature" : "feature full"}>
        {children}
        {page.steps && (
          <aside className="tips">
            <h2>How it works</h2>
            <ol>{page.steps.map((s, i) => <li key={s}><b>{i + 1}</b>{s}</li>)}</ol>
          </aside>
        )}
      </div>
    </div>
  );
}
