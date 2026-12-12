"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowRight, Scissors, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AppHeader } from "@/components/app-header";

export default function SalonSetupPage() {
  const { user } = useUser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/salons/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          city: form.get("city"),
          address: form.get("address"),
          description: form.get("description"),
          phone: form.get("phone"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not set up your salon.");
      router.push("/app/owner");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell setup-shell">
      <AppHeader subtitle="Salon setup" />
      <main className="setup-main">
        <div className="setup-aside">
          <div className="setup-icon"><Scissors size={21} /></div>
          <p className="eyebrow"><Sparkles size={14} /> GOOD THINGS START HERE</p>
          <h1>Your salon,<br />your <em>little corner.</em></h1>
          <p>Let’s get your place on the map. You can add services, team members and opening hours next.</p>
          <div className="setup-aside-note"><span>01</span> You’re one small step away from a simpler salon day.</div>
        </div>
        <form className="panel-form setup-form" onSubmit={submit}>
          <div className="form-heading"><span className="eyebrow">SALON DETAILS</span><h2>Tell us a little about your place.</h2><p>We’ll use this to help local customers find you.</p></div>
          <label>Salon name<input name="name" required minLength={2} maxLength={100} placeholder="e.g. The Sunday Studio" /></label>
          <label>City<input name="city" required minLength={2} maxLength={80} placeholder="e.g. Bengaluru" /></label>
          <label>Address <span className="optional">optional</span><input name="address" maxLength={240} placeholder="Neighbourhood or street address" /></label>
          <label>A little about your salon <span className="optional">optional</span><textarea name="description" rows={3} maxLength={500} placeholder="What makes your place special?" /></label>
          <label>Salon phone <span className="optional">optional</span><input name="phone" type="tel" maxLength={30} placeholder="+91" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark form-submit" type="submit" disabled={busy}>{busy ? "Setting up…" : "Create your salon"} <ArrowRight size={15} /></button>
          <p className="form-fineprint">By continuing, you agree to keep your salon details up to date.</p>
          <p className="signed-in-note">Setting up as {user?.primaryEmailAddress?.emailAddress || "your Naie account"}</p>
        </form>
      </main>
      <div className="app-page-bottom"><Link href="/">← Back to discovery</Link><span>naie<span className="brand-dot">.</span></span></div>
    </div>
  );
}
