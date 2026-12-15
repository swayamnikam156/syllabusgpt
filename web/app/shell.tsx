"use client";
import { usePathname } from "next/navigation";

const pages: Record<string, [string, string]> = {
  "/quiz": ["Quiz", "Pick a topic, answer in your own words, then get marked."],
  "/flashcards": ["Flashcards", "Think first, then tap the card to check."],
  "/summary": ["Summary", "Turn one of your files into short revision points."],
  "/assignment": ["Assignment helper", "Hints to help you write it yourself, and a check for your draft."],
  "/files": ["Files", "Everything you have uploaded."],
  "/history": ["History", "Search and read your earlier questions."],
  "/progress": ["Progress", "Spot weak topics and plan your revision."],
  "/login": ["Account", "Log in, log out or delete your data."],
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const page = pages[path];
  if (!page) return path === "/" ? <>{children}</> : <div className="main">{children}</div>;
  return (
    <div className="main">
      <h1 className="text-3xl pagehead-title" style={{ margin: 0, fontFamily: "var(--head)", fontWeight: 700 }}>{page[0]}</h1>
      <p className="sub pagehead">{page[1]}</p>
      {children}
    </div>
  );
}
