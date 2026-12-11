"use client";
import { CSSProperties } from "react";
import { usePathname } from "next/navigation";

const pages: Record<string, [string, string, string, string]> = {
  "/ask": ["💬", "Ask your notes", "Every answer comes with its source.", "#4f46e5"],
  "/quiz": ["🎯", "Quiz arena", "Test yourself and get marked.", "#be185d"],
  "/flashcards": ["🃏", "Flashcards", "Think first, then tap to check.", "#7c3aed"],
  "/summary": ["📝", "Quick revision", "Turn a file into short points.", "#0f766e"],
  "/assignment": ["🧩", "Assignment coach", "Hints to help you write it yourself.", "#c2410c"],
  "/files": ["📚", "Your library", "Everything you have uploaded.", "#1d4ed8"],
  "/history": ["🕘", "History", "Look back at your questions.", "#475569"],
  "/progress": ["📈", "Your progress", "Spot weak topics and plan ahead.", "#047857"],
  "/login": ["👤", "Your account", "Log in, log out or manage your data.", "#6d28d9"],
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const page = pages[usePathname()];
  if (!page) return <>{children}</>;
  const [icon, title, line, color] = page;
  return (
    <div key={title} style={{ "--accent": color } as CSSProperties}>
      <div className="banner"><i aria-hidden="true">{icon}</i><p><b>{title}</b>{line}</p></div>
      {children}
    </div>
  );
}
