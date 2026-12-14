"use client";

import Image from "next/image";
import Link from "next/link";

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-4 ${className}`}>
      <Image src="/logo.svg" alt="Naie" width={28} height={28} />
      <span className="font-serif text-2xl font-semibold tracking-tight">naie<span style={{ color: "#6d4a84" }}>.</span></span>
    </Link>
  );
}
