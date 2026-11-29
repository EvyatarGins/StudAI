import Link from "next/link";

export default function Home() {
  return (
    <main className="container stack">
      <div>
        <h1>StudAI</h1>
        <p className="muted">
          One in-class lesson: the teacher&apos;s presentation drives the flow, an AI tutor helps on the side
          within the limits the teacher sets, and the teacher sees how every student thought it through.
        </p>
      </div>
      <div className="grid2">
        <Link href="/teacher" className="card stack" style={{ color: "inherit" }}>
          <h2>I&apos;m a teacher</h2>
          <p className="muted">Upload a presentation, review the generated lesson, set guardrails, see feedback.</p>
        </Link>
        <Link href="/student" className="card stack" style={{ color: "inherit" }}>
          <h2>I&apos;m a student</h2>
          <p className="muted">Join your class lesson with the code on the board.</p>
        </Link>
      </div>
    </main>
  );
}
