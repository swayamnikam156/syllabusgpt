"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/", "Home"], ["/ask", "Workspace"], ["/progress", "Progress"], ["/quiz", "Quiz"],
  ["/flashcards", "Cards"], ["/summary", "Summary"], ["/assignment", "Assignment"],
  ["/files", "Files"], ["/history", "History"], ["/login", "Account"]];

export default function Nav() {
  const path = usePathname();
  return (
    <header>
      <Link href="/" className="brand">SyllabusGPT</Link>
      <nav>
        {links.map(([href, name]) => (
          <Link key={href} href={href} className={path === href ? "active" : ""}>{name}</Link>
        ))}
      </nav>
    </header>
  );
}
