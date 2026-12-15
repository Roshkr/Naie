"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Logo } from "@/components/logo";

export default function AuthPage() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url");

  const isLocalUrl = (url: string | null) => {
    if (!url) return false;
    try {
      const parsed = new URL(url, window.location.origin);
      return parsed.origin === window.location.origin && parsed.pathname.startsWith("/");
    } catch {
      return url.startsWith("/") && !url.startsWith("//");
    }
  };

  const callbackUrl = redirectUrl && isLocalUrl(redirectUrl) ? redirectUrl : "/app";

  return (
    <main className="auth-page">
      <Logo />
      <Link className="auth-back" href="/"><ArrowLeft size={14} /> Back to Naie</Link>
      <p className="eyebrow">GOOD TO SEE YOU</p>
      <h1>Your next good hair day awaits.</h1>
      <button className="button button-dark" onClick={() => void signIn("google", { callbackUrl })}>
        Continue with Google
      </button>
    </main>
  );
}
