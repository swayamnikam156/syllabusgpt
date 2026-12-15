import "./globals.css";
import { Inter, Manrope } from "next/font/google";
import Nav from "./nav";
import Shell from "./shell";

const sans = Inter({ subsets: ["latin"], variable: "--sans" });
const head = Manrope({ subsets: ["latin"], variable: "--head" });

export const metadata = { title: "SyllabusGPT" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${head.variable}`}>
      <body><Nav /><Shell>{children}</Shell></body>
    </html>
  );
}
