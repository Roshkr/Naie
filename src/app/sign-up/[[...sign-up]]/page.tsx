import { SignUp } from "@clerk/nextjs";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <main className="auth-page">
      <Link className="brand" href="/">naie<span className="brand-dot">.</span></Link>
      <p className="eyebrow">A FRESH START</p>
      <h1>Make a little time for you.</h1>
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
    </main>
  );
}
