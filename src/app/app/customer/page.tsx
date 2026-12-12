"use client";

import { CalendarDays, Clock3, MapPin, Scissors } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppFooter, AppHeader } from "@/components/app-header";
import { NotificationToggle } from "@/components/notification-toggle";
import { formatDateTime, formatRupees, todayLocalDate, tomorrowLocalDate } from "@/lib/format";

type Booking = {
  id: string;
  salonId: string;
  salonName: string;
  salonCity: string;
  serviceName: string;
  pricePaise: number;
  durationMinutes: number;
  startsAt: string;
  status: "confirmed" | "cancelled" | "completed";
};
const cacheKey = "naie:my-bookings:v1";

export default function CustomerPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [date, setDate] = useState(tomorrowLocalDate());
  const [time, setTime] = useState("10:00");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/bookings");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setBookings(data.bookings as Booking[]);
      localStorage.setItem(cacheKey, JSON.stringify(data.bookings));
      setOffline(false);
    } catch {
      setOffline(true);
      try {
        setBookings(JSON.parse(localStorage.getItem(cacheKey) || "[]") as Booking[]);
      } catch {
        setBookings([]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function updateBooking(id: string, action: "cancel" | "reschedule") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(action === "cancel" ? { id, action } : { id, action, date, time }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage(action === "cancel" ? "Your appointment has been cancelled." : "Your new time is confirmed.");
      setEditing(null);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this appointment.");
    } finally {
      setBusy(false);
    }
  }

  const upcoming = bookings.filter((booking) => booking.status === "confirmed" && new Date(booking.startsAt) >= new Date());
  const history = bookings.filter((booking) => !upcoming.includes(booking)).sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));

  return (
    <div className="app-shell">
      <AppHeader subtitle="Your little book" />
      <main className="dashboard-main">
        <div className="dashboard-welcome">
          <div><p className="eyebrow">YOUR LITTLE SALON BOOK</p><h1>Your time, <em>your way.</em></h1><p>All your lovely appointments, in one place.</p></div>
          <Link className="button button-dark" href="/">Find a salon <Scissors size={15} /></Link>
        </div>
        <div className="dashboard-banner">
          <div className="dashboard-banner-icon">✿</div>
          <div><strong>Good things are worth making time for.</strong><p>Explore somewhere new, or come back to a favourite.</p></div>
          <Link href="/" className="banner-link">Discover salons <span>→</span></Link>
        </div>
        {message && <div className="inline-message" role="status">{message}</div>}
        <section className="booking-section">
          <div className="section-heading dashboard-section-heading"><div><p className="eyebrow">UP NEXT</p><h2>Your upcoming appointments</h2></div><span className="section-count">{upcoming.length} {upcoming.length === 1 ? "appointment" : "appointments"}</span></div>
          {loading && !bookings.length ? <div className="empty-state"><div className="loader" />Finding your appointments…</div> : upcoming.length ? (
            <div className="booking-list">{upcoming.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div className="booking-date-tile"><CalendarDays size={18} /><strong>{new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(booking.startsAt))}</strong><span>{new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "Asia/Kolkata" }).format(new Date(booking.startsAt))}</span></div>
                <div className="booking-card-main"><p className="eyebrow">{booking.salonCity}</p><h3>{booking.salonName}</h3><div className="booking-meta"><span><Scissors size={13} /> {booking.serviceName}</span><span><Clock3 size={13} /> {formatDateTime(booking.startsAt)}</span><span><MapPin size={13} /> {booking.salonCity}</span></div>
                  {editing === booking.id && <div className="reschedule-fields"><label>New date<input type="date" min={todayLocalDate()} value={date} onChange={(event) => setDate(event.target.value)} /></label><label>New time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div>}
                </div>
                <div className="booking-card-side"><strong>{formatRupees(booking.pricePaise)}</strong><span className="status-pill status-confirmed">Confirmed</span>
                  {!offline && <div className="booking-actions">{editing === booking.id ? <><button type="button" className="mini-action accent" disabled={busy} onClick={() => updateBooking(booking.id, "reschedule")}>Save time</button><button type="button" className="mini-action" onClick={() => setEditing(null)}>Keep</button></> : <><button type="button" className="mini-action" onClick={() => { setEditing(booking.id); setDate(tomorrowLocalDate()); }}>Change time</button><button type="button" className="mini-action danger" disabled={busy} onClick={() => updateBooking(booking.id, "cancel")}>Cancel</button></>}</div>}
                </div>
              </article>
            ))}</div>
          ) : <div className="empty-state booking-empty"><span className="empty-flower">✿</span><h3>Nothing on the calendar just yet.</h3><p>Your next good hair day is only a little way away.</p><Link className="button button-dark" href="/">Find your salon</Link></div>}
        </section>
        <section className="booking-section history-section">
          <div className="section-heading dashboard-section-heading"><div><p className="eyebrow">A LITTLE LOOK BACK</p><h2>Your appointment history</h2></div></div>
          {history.length ? <div className="history-list">{history.map((booking) => <article className="history-row" key={booking.id}><span className="history-date">{formatDateTime(booking.startsAt)}</span><div><strong>{booking.serviceName}</strong><span>{booking.salonName} · {booking.salonCity}</span></div><span className={`status-pill status-${booking.status}`}>{booking.status}</span><strong className="history-price">{formatRupees(booking.pricePaise)}</strong></article>)}</div> : <div className="history-placeholder">Your past appointments will find a home here.</div>}
        </section>
        {offline && <p className="readonly-note">Offline view — saved appointment details only. Changes need an internet connection.</p>}
        <section className="notification-card"><div className="notification-card-icon">⌁</div><div><h3>A gentle reminder?</h3><p>Let Naie send you a note when an appointment changes.</p></div><NotificationToggle /></section>
      </main>
      <AppFooter />
    </div>
  );
}
