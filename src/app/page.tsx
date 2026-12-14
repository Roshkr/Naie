"use client";

import { useSession } from "next-auth/react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, MapPin, Search, Scissors, Sparkles } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { useEffect, useState } from "react";

type Salon = {
  id: string;
  name: string;
  slug: string;
  description: string;
  address: string;
  city: string;
  services: { id: string; name: string; pricePaise: number; durationMinutes: number }[];
};

const cacheKey = "naie:salons:v1";

export default function HomePage() {
  const { status } = useSession();
  const isSignedIn = status === "authenticated";
  const [salons, setSalons] = useState<Salon[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const cacheTimer = window.setTimeout(() => {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) setSalons(JSON.parse(cached) as Salon[]);
      } catch {
        // Local cache is best-effort; online discovery remains available.
      }
    }, 0);
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/salons${query ? `?q=${encodeURIComponent(query)}` : ""}`);
        if (!response.ok) throw new Error("Unable to load salons");
        const data = (await response.json()) as { salons: Salon[] };
        if (active) {
          setSalons(data.salons);
          setOffline(false);
          if (!query) localStorage.setItem(cacheKey, JSON.stringify(data.salons));
        }
      } catch {
        if (active) setOffline(!navigator.onLine);
      } finally {
        if (active) setLoading(false);
      }
    }, 140);
    const online = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", online);
    window.addEventListener("offline", off);
    return () => {
      active = false;
      window.clearTimeout(cacheTimer);
      window.clearTimeout(timer);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", off);
    };
  }, [query]);

  const bookUrl = (salonId: string) => {
    const bookingUrl = `/app/book?salonId=${encodeURIComponent(salonId)}`;
    return isSignedIn ? bookingUrl : `/sign-in?redirect_url=${encodeURIComponent(bookingUrl)}`;
  };

  return (
    <main>
      <header className="topbar">
        <Logo className="brand" />
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#discover">Discover</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="top-actions">
          {isSignedIn ? (
            <>
              <Link className="quiet-link" href="/app">My Naie <ArrowUpRight size={14} /></Link>
              <button className="button-outline" onClick={() => {}}>Profile</button>
            </>
          ) : (
            <>
              <Link className="quiet-link" href="/sign-in">Sign in</Link>
              <Link className="button button-dark top-cta" href="/sign-up">Get started <ArrowRight size={15} /></Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={14} /> YOUR LITTLE SALON BOOK</span>
          <h1>Good hair days<br />start <em>here.</em></h1>
          <p>Find a salon that feels like you. Pick your person, choose your time, and make a little time for yourself.</p>
          <div className="hero-actions">
            <a className="button button-dark" href="#discover">Find your salon <ArrowRight size={16} /></a>
            <Link className="text-link" href="/sign-up?redirect_url=%2Fapp%2Fsetup">I run a salon <ArrowUpRight size={15} /></Link>
          </div>
          <div className="hero-note"><span className="avatar-stack"><i>✦</i><i>♡</i><i>✿</i></span><span>A little more you, every visit.</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a salon chair and flower">
          <div className="hero-art-note note-one">a moment<br />for yourself <ArrowDownRight size={15} /></div>
          <div className="sun-disc" />
          <div className="flower flower-a">✿</div>
          <div className="flower flower-b">✽</div>
          <div className="hero-chair"><div className="chair-head" /><div className="chair-back" /><div className="chair-seat" /><div className="chair-post" /><div className="chair-foot" /><div className="chair-leg left" /><div className="chair-leg right" /></div>
          <div className="hero-art-note note-two"><span>01 — 04</span><br />Your next<br />good thing.</div>
          <div className="art-line" />
        </div>
      </section>

      <section className="search-panel" id="discover">
        <div className="search-intro">
          <span className="eyebrow">THE GOOD STUFF, NEAR YOU</span>
          <h2>Find your kind of salon.</h2>
        </div>
        <label className="search-field">
          <MapPin size={18} />
          <span className="sr-only">Search salon or city</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Salon name or city" />
          <button type="button" aria-label="Search salons"><Search size={18} /></button>
        </label>
      </section>

      <section className="discover-section">
        <div className="section-heading">
          <div><p className="eyebrow">THE NEIGHBOURHOOD EDIT</p><h2>Lovely places, lovely people.</h2></div>
          <span className="section-count">{salons.length.toString().padStart(2, "0")} salons</span>
        </div>
        {loading && salons.length === 0 ? (
          <div className="empty-state"><div className="loader" />Finding your neighbourhood salons…</div>
        ) : salons.length === 0 ? (
          <div className="empty-state salon-empty">
            <span className="empty-flower">✿</span>
            <h3>{query ? "No salons just yet." : "Your city, your next ritual."}</h3>
            <p>{query ? "Try another salon name or city." : "New neighbourhood favourites are finding their way to Naie. Check back soon."}</p>
          </div>
        ) : (
          <div className="salon-grid">
            {salons.map((salon, index) => (
              <article className="salon-card" key={salon.id}>
                <div className={`salon-art salon-art-${index % 4}`}>
                  <span className="salon-art-index">N° {String(index + 1).padStart(2, "0")}</span>
                  <span className="salon-art-icon"><Scissors size={20} /></span>
                  <span className="salon-art-flower">{["✿", "✽", "❋", "✾"][index % 4]}</span>
                  <span className="salon-art-caption">made for<br />your moment</span>
                </div>
                <div className="salon-card-content">
                  <div className="salon-title-row"><div><h3>{salon.name}</h3><span><MapPin size={13} /> {salon.city}</span></div><span className="salon-arrow"><ArrowUpRight size={17} /></span></div>
                  <p className="salon-description">{salon.description || salon.address || "A local salon, ready to welcome you."}</p>
                  <div className="salon-card-bottom">
                    <span>{salon.services.length ? `${salon.services.length} services` : "Services coming soon"}</span>
                    <Link className="button button-outline" href={bookUrl(salon.id)} aria-disabled={!salon.services.length || offline}>
                      {offline ? "Offline" : "Find a time"} <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {offline && <p className="cached-note">Showing your last saved salon list. Booking requires an internet connection.</p>}
      </section>

      <section className="ritual-banner" id="how-it-works">
        <div className="ritual-left"><span className="eyebrow">IT’S YOUR TIME</span><h2>A good appointment<br />is a little <em>ritual.</em></h2></div>
        <div className="ritual-steps">
          <div><span>01</span><div><h3>Find your people</h3><p>Explore independent salons and what they do best.</p></div></div>
          <div><span>02</span><div><h3>Pick your moment</h3><p>See live availability and book a time that fits.</p></div></div>
          <div><span>03</span><div><h3>Show up as you</h3><p>We’ll keep your appointment details close by.</p></div></div>
        </div>
      </section>

      <footer className="footer">
        <Logo className="brand" />
        <p>A little more you, every visit.</p>
        <div><Link href="/sign-up?redirect_url=%2Fapp%2Fsetup">For salon owners <ArrowUpRight size={13} /></Link><span>© {new Date().getFullYear()} Naie</span></div>
      </footer>
    </main>
  );
}
