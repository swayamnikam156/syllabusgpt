import "./globals.css";
import { Caveat, Fraunces, Work_Sans } from "next/font/google";
import Nav from "./nav";

const serif = Fraunces({ subsets: ["latin"], variable: "--serif" });
const sans = Work_Sans({ subsets: ["latin"], variable: "--sans" });
const hand = Caveat({ subsets: ["latin"], variable: "--hand" });

export const metadata = { title: "SyllabusGPT" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${hand.variable}`}>
      <body><Nav />{children}</body>
    </html>
  );
}
