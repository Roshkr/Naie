import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="auth-page">
      <Link className="brand" href="/">naie<span className="brand-dot">.</span></Link>
      <p className="eyebrow">GOOD TO SEE YOU</p>
      <h1>Your next good hair day awaits.</h1>
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
    </main>
  );
}
