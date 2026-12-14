"use client";

import { UserButton } from "@clerk/nextjs";
import { ArrowLeft, ArrowUpRight, CircleHelp } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export function AppHeader({ subtitle, backLink = "/" }: { subtitle?: string; backLink?: string }) {
  return (
    <header className="app-header">
      <div className="app-header-left">
        <Logo className="app-brand" />
        {subtitle && <span className="app-header-subtitle">{subtitle}</span>}
      </div>
      <div className="app-header-actions">
        <Link href={backLink} className="app-back-link"><ArrowLeft size={15} /> <span>Back</span></Link>
        <a className="help-link" href="mailto:hello@naie.app" aria-label="Get help"><CircleHelp size={17} /></a>
        <UserButton />
      </div>
    </header>
  );
}

export function AppFooter() {
  return <footer className="app-footer"><Logo /><span>A little more you, every visit.</span><Link href="/">Discover salons <ArrowUpRight size={13} /></Link></footer>;
}
