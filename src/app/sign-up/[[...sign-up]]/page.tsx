"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function SignUpPage() {
  const router = useRouter();

  return (
    <main className="auth-page">
      <Logo />
      <Link className="auth-back" href="/"><ArrowLeft size={14} /> Back to Naie</Link>
      <p className="eyebrow">A FRESH START</p>
      <h1>Make a little time for you.</h1>
      <button className="button button-dark" onClick={() => router.push("/api/auth/signin/google")}>
        Continue with Google
      </button>
      <p className="text-link">Already have an account? <Link href="/sign-in">Sign in</Link></p>
    </main>
  );
}
