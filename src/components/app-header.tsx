"use client";

import { signOut, useSession } from "next-auth/react";
import { ArrowLeft, ArrowUpRight, CircleHelp } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export function AppHeader({ subtitle, backLink = "/" }: { subtitle?: string; backLink?: string }) {
  const { data: session } = useSession();

  return (
    <header className="app-header">
      <div className="app-header-left">
        <Logo className="app-brand" />
        {subtitle && <span className="app-header-subtitle">{subtitle}</span>}
      </div>
      <div className="app-header-actions">
        <Link href={backLink} className="app-back-link"><ArrowLeft size={15} /> <span>Back</span></Link>
        <a className="help-link" href="mailto:hello@naie.app" aria-label="Get help"><CircleHelp size={17} /></a>
        {session ? (
          <div className="user-profile">
            <span>{session.user?.name || session.user?.email || "User"}</span>
            <button className="button-outline" onClick={() => signOut({ callbackUrl: "/" })}>
              Sign out
            </button>
          </div>
        ) : (
          <Link className="button button-dark" href="/sign-in">Sign in</Link>
        )}
      </div>
    </header>
  );
}

export function AppFooter() {
  return <footer className="app-footer"><Logo /><span>A little more you, every visit.</span><Link href="/">Discover salons <ArrowUpRight size={13} /></Link></footer>;
}
