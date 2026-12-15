"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  ["Study", [["/ask", "Workspace"], ["/quiz", "Quiz"], ["/flashcards", "Flashcards"], ["/summary", "Summary"], ["/assignment", "Assignment"]]],
  ["Library", [["/files", "Files"], ["/history", "History"], ["/progress", "Progress"]]],
  ["Settings", [["/login", "Account"]]],
] as const;

export default function Nav() {
  const path = usePathname();
  if (path === "/") {
    return (
      <header className="top">
        <Link href="/" className="brand">SyllabusGPT</Link>
        <div>
          <a href="#how">How it works</a><a href="#features">Features</a>
          <Link href="/login" style={{ background: "#0F172A", color: "#F3F7FB", padding: "12px 20px", borderRadius: 8, fontWeight: 600 }}>Log in</Link>
        </div>
      </header>
    );
  }
  return (
    <header className="side">
      <Link href="/" className="brand">SyllabusGPT</Link>
      <nav>
        {groups.map(([title, links]) => (
          <div key={title} style={{ display: "contents" }}>
            <h6>{title}</h6>
            {links.map(([href, name]) => <Link key={href} href={href} className={path === href ? "on" : ""}>{name}</Link>)}
          </div>
        ))}
      </nav>
    </header>
  );
}
