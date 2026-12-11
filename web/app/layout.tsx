import "./globals.css";
import { Inter } from "next/font/google";
import Nav from "./nav";
import Shell from "./shell";

const sans = Inter({ subsets: ["latin"], variable: "--sans" });

export const metadata = { title: "SyllabusGPT" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body><Nav /><Shell>{children}</Shell></body>
    </html>
  );
}
