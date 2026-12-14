import { SignIn } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="auth-page">
      <Link className="brand" href="/">naie<span className="brand-dot">.</span></Link>
      <Link className="auth-back" href="/"><ArrowLeft size={14} /> Back to Naie</Link>
      <p className="eyebrow">GOOD TO SEE YOU</p>
      <h1>Your next good hair day awaits.</h1>
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
    </main>
  );
}
