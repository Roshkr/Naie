"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function SignInPage() {
  const router = useRouter();

  return (
    <main className="auth-page">
      <Logo />
      <Link className="auth-back" href="/"><ArrowLeft size={14} /> Back to Naie</Link>
      <p className="eyebrow">GOOD TO SEE YOU</p>
      <h1>Your next good hair day awaits.</h1>
      <button className="button button-dark" onClick={() => router.push("/api/auth/signin/google")}>
        Continue with Google
      </button>
      <p className="text-link">New to Naie? <Link href="/sign-up">Create an account</Link></p>
    </main>
  );
}
