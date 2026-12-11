"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/", "Ask"], ["/files", "Files"], ["/summary", "Summary"],
  ["/flashcards", "Cards"], ["/quiz", "Quiz"], ["/assignment", "Assignment"],
  ["/progress", "Progress"], ["/history", "History"], ["/login", "Account"]];

export default function Nav() {
  const path = usePathname();
  return (
    <header>
      <Link href="/" className="brand">Syllabus<mark>GPT</mark></Link>
      <p className="tagline">Ask your own notes.</p>
      <nav>
        {links.map(([href, name]) => (
          <Link key={href} href={href} className={path === href ? "active" : ""}>{name}</Link>
        ))}
      </nav>
    </header>
  );
}