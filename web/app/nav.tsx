"use client";
import Link from "next/link";
import { Fragment } from "react";
import { usePathname } from "next/navigation";

const groups = [
  { title: "Study", links: [["/", "🏠 Home"], ["/ask", "💬 Workspace"], ["/quiz", "🎯 Quiz"],
    ["/flashcards", "🃏 Flashcards"], ["/summary", "📝 Summary"], ["/assignment", "🧩 Assignment"]] },
  { title: "Library", links: [["/files", "📚 Files"], ["/history", "🕘 History"], ["/progress", "📈 Progress"]] },
  { title: "Settings", links: [["/login", "👤 Account"]] },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header>
      <Link href="/" className="brand">SyllabusGPT</Link>
      <nav>
        {groups.map((g) => (
          <Fragment key={g.title}>
            <span>{g.title}</span>
            {g.links.map(([href, name]) => (
              <Link key={href} href={href} className={path === href ? "active" : ""}>{name}</Link>
            ))}
          </Fragment>
        ))}
      </nav>
    </header>
  );
}
