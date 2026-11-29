import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "StudAI",
  description: "Teacher-configured lessons with a guardrailed AI tutor",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">StudAI</Link>
          <span className="spacer" />
          <Link href="/teacher">Teacher</Link>
          <Link href="/student">Student</Link>
        </header>
        {children}
      </body>
    </html>
  );
}
