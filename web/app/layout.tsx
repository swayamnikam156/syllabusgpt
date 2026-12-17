import "./globals.css";
import { Inter, Manrope } from "next/font/google";
import Nav from "./nav";
import Shell from "./shell";

const sans = Inter({ subsets: ["latin"], variable: "--sans" });
const head = Manrope({ subsets: ["latin"], variable: "--head" });

export const metadata = {
  metadataBase: new URL("https://syllabusgpt-drab.vercel.app"),
  title: "SyllabusGPT: AI exam tutor that answers from your own notes",
  description: "Upload your syllabus, textbooks and notes. SyllabusGPT answers only from them and shows the file and page for every answer. Quizzes, flashcards and revision plans included.",
  applicationName: "SyllabusGPT",
  verification: { google: "r8T-3jnJeSKuRVL1PCR1EKgWjUnjJAfTk0hrS2vJ-Mo" },
  alternates: { canonical: "/" },
  openGraph: {
    title: "SyllabusGPT",
    description: "Stop asking the internet. Ask your own notes.",
    siteName: "SyllabusGPT",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${head.variable}`}>
      <body><Nav /><Shell>{children}</Shell></body>
    </html>
  );
}


