import "./globals.css";
import Link from "next/link";

export const metadata = { title: "SyllabusGPT" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const link = "border-2 border-black rounded-lg px-4 py-2 font-bold";
  return (
    <html lang="en">
      <body style={{ background: "#f6efdf", color: "#23201a", colorScheme: "light" }}>
        <nav className="mx-auto max-w-2xl px-6 pt-6 flex flex-wrap gap-3">
          <Link className={link} href="/login">Log in</Link> <Link className={link} href="/">Ask</Link>
          <Link className={link} href="/files">Files</Link> <Link className={link} href="/flashcards">Cards</Link> <Link className={link} href="/assignment">Assignment</Link> <Link className={link} href="/history">History</Link> <Link className={link} href="/summary">Summary</Link> <Link className={link} href="/quiz">Quiz</Link>
          <Link className={link} href="/progress">Progress</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}





