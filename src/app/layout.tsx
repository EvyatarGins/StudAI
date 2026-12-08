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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;800&display=swap"
        />
      </head>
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
