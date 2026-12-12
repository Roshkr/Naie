"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Clock3, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { formatRupees, todayLocalDate, tomorrowLocalDate } from "@/lib/format";

type Service = { id: string; name: string; description?: string; durationMinutes: number; pricePaise: number };
type Salon = { id: string; name: string; slug: string; address: string; city: string; services: Service[] };

function BookingContent() {
  const search = useSearchParams();
  const router = useRouter();
  const salonId = search.get("salonId");
  const [salon, setSalon] = useState<Salon | null>(null);
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(tomorrowLocalDate());
  const [slots, setSlots] = useState<string[]>([]);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const selected = useMemo(() => salon?.services.find((service) => service.id === serviceId), [salon, serviceId]);

  useEffect(() => {
    let active = true;
    fetch("/api/salons").then((response) => response.json()).then((data: { salons: Salon[] }) => {
      if (!active) return;
      const found = data.salons.find((item) => item.id === salonId);
      setSalon(found || null);
      if (found?.services[0]) setServiceId(found.services[0].id);
    }).catch(() => setOffline(true));
    return () => { active = false; };
  }, [salonId]);

  useEffect(() => {
    if (!salon || !serviceId || !date || offline) return;
    let active = true;
    fetch(`/api/salons/${encodeURIComponent(salon.slug)}/availability?serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load appointment times.");
        if (active) setSlots(data.slots as string[]);
      }).catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load appointment times.");
      });
    return () => { active = false; };
  }, [salon, serviceId, date, offline]);

  async function confirm() {
    if (!salon || !serviceId || !date || !time || offline) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ salonId: salon.id, serviceId, date, time }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "That time couldn’t be booked.");
      router.push("/app/customer?booked=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not confirm your booking.");
    } finally {
      setBusy(false);
    }
  }

  if (offline) {
    return <main className="booking-layout"><div className="booking-error"><span className="eyebrow">OFFLINE FOR NOW</span><h1>Your next little ritual can wait.</h1><p>Reconnect to check live availability and confirm an appointment.</p><Link className="button button-dark" href="/">Back to discovery</Link></div></main>;
  }
  if (!salon) return <main className="booking-layout"><div className="empty-state"><div className="loader" />Loading salon details…</div></main>;

  return (
    <main className="booking-layout">
      <div className="booking-main">
        <Link className="back-inline" href="/"><ArrowLeft size={15} /> Discover salons</Link>
        <span className="eyebrow">YOUR LITTLE SALON BOOK</span>
        <h1>Make a little time<br />for <em>you.</em></h1>
        <p className="booking-intro">Pick a service, find a time that feels right, and we’ll take it from there.</p>
        <div className="booking-form">
          <div className="booking-step"><span>01</span><div className="booking-step-title"><h2>Choose your service</h2><p>What are you in the mood for?</p></div></div>
          <div className="service-options">
            {salon.services.map((service) => (
              <button type="button" className={`service-choice ${serviceId === service.id ? "selected" : ""}`} onClick={() => setServiceId(service.id)} key={service.id}>
                <span className="service-check" />
                <span className="service-choice-copy"><strong>{service.name}</strong><small>{service.durationMinutes} min{service.description ? ` · ${service.description}` : ""}</small></span>
                <strong className="service-price">{formatRupees(service.pricePaise)}</strong>
              </button>
            ))}
            {!salon.services.length && <div className="empty-inline">This salon hasn’t added any services yet.</div>}
          </div>
          <div className="booking-step"><span>02</span><div className="booking-step-title"><h2>Find a time</h2><p>Little moments, made for your day.</p></div></div>
          <label className="date-input"><CalendarDays size={17} /><span className="sr-only">Appointment date</span><input type="date" min={todayLocalDate()} value={date} onChange={(event) => setDate(event.target.value)} /></label>
          {slots.length ? <div className="slot-grid" aria-label="Available appointment times">
            {slots.map((slot) => <button type="button" className={`slot-button ${time === slot ? "selected" : ""}`} key={slot} onClick={() => setTime(slot)}><Clock3 size={14} />{slot}</button>)}
          </div> : <p className="no-slots">{selected ? "No times available for this date. Try another day." : "Choose a service to see available times."}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark confirm-button" type="button" onClick={confirm} disabled={!selected || !time || busy || !salon.services.length}>
            {busy ? "Saving your time…" : "Confirm appointment"} <ArrowRight size={15} />
          </button>
          <p className="secure-note"><ShieldCheck size={14} /> No payment needed to reserve. Pay at the salon.</p>
        </div>
      </div>
      <aside className="booking-summary">
        <div className="summary-art"><span>✿</span><div className="summary-chair"><i /><b /></div></div>
        <div className="summary-content">
          <p className="eyebrow">YOUR SALON</p><h2>{salon.name}</h2>
          <p className="summary-location"><MapPin size={14} /> {salon.address || salon.city}</p>
          <div className="summary-rule" />
          <div className="summary-row"><span>Service</span><b>{selected?.name || "Choose a service"}</b></div>
          <div className="summary-row"><span>Time</span><b>{time ? `${date} · ${time}` : "Choose a time"}</b></div>
          <div className="summary-row summary-total"><span>Total</span><b>{selected ? formatRupees(selected.pricePaise) : "—"}</b></div>
          <p className="summary-footnote">All prices in INR. Pay in person at your appointment.</p>
        </div>
      </aside>
    </main>
  );
}

export default function BookingPage() {
  return <div className="app-shell"><AppHeader subtitle="Book a little time for you" /><Suspense fallback={<div className="empty-state"><div className="loader" />Loading your booking…</div>}><BookingContent /></Suspense></div>;
}
