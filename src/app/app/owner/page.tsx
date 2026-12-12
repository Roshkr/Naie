"use client";

import { CalendarDays, Check, Clock3, Plus, Scissors, Users, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppFooter, AppHeader } from "@/components/app-header";
import { formatDateTime, formatRupees, tomorrowLocalDate } from "@/lib/format";

type Service = { id: string; name: string; description: string; durationMinutes: number; pricePaise: number; isActive: boolean };
type TeamMember = { id: string; displayName: string; email: string | null; role: string };
type ScheduleDay = { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean };
type Booking = { id: string; customerName: string; salonName: string; serviceName: string; pricePaise: number; startsAt: string; status: string };
const dayLabels = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const defaultSchedule = dayLabels.map((_, dayOfWeek) => ({
  dayOfWeek, opensAt: "09:00", closesAt: "18:00", isClosed: dayOfWeek === 0,
}));

export default function OwnerPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<TeamMember[]>([]);
  const [schedule, setSchedule] = useState<ScheduleDay[]>(defaultSchedule);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<"today" | "services" | "team" | "hours">("today");
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(tomorrowLocalDate());
  const [rescheduleTime, setRescheduleTime] = useState("10:00");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const [serviceResponse, staffResponse, scheduleResponse, bookingResponse] = await Promise.all([
        fetch("/api/owner/services"), fetch("/api/owner/staff"), fetch("/api/owner/schedule"), fetch("/api/bookings?scope=salon"),
      ]);
      const data = await Promise.all([serviceResponse.json(), staffResponse.json(), scheduleResponse.json(), bookingResponse.json()]);
      const bad = data.find((item, index) => ![serviceResponse, staffResponse, scheduleResponse, bookingResponse][index].ok);
      if (bad) throw new Error(bad.error || "Could not load your salon.");
      setServices(data[0].services);
      setStaff(data[1].staff);
      if (data[2].schedule.length) setSchedule(data[2].schedule);
      setBookings(data[3].bookings);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load your salon.");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function post(url: string, body: unknown, method = "POST") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your changes.");
      setMessage("All saved. Looking good.");
      await load();
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your changes.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const saved = await post("/api/owner/services", {
      name: form.get("name"),
      description: form.get("description"),
      durationMinutes: Number(form.get("durationMinutes")),
      priceRupees: Number(form.get("priceRupees")),
    });
    if (saved) formElement.reset();
  }

  async function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const saved = await post("/api/owner/staff", { email: form.get("email") });
    if (saved) formElement.reset();
  }

  async function editService(event: FormEvent<HTMLFormElement>, serviceId: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = await post("/api/owner/services", {
      id: serviceId,
      name: form.get("name"),
      description: form.get("description"),
      durationMinutes: Number(form.get("durationMinutes")),
      priceRupees: Number(form.get("priceRupees")),
    }, "PATCH");
    if (saved) setEditingServiceId(null);
  }

  async function removeStaff(userId: string) {
    if (!window.confirm("Remove this person from your salon team? They will still keep their Naie account.")) return;
    await post("/api/owner/staff", { userId }, "DELETE");
  }

  const todayBookings = bookings.filter((booking) => booking.status === "confirmed" && new Date(booking.startsAt).toDateString() === new Date().toDateString()).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  const nextBookings = bookings.filter((booking) => booking.status === "confirmed" && new Date(booking.startsAt) >= new Date() && !todayBookings.includes(booking)).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)).slice(0, 6);

  return (
    <div className="app-shell owner-shell">
      <AppHeader subtitle="Your salon space" backLink="/" />
      <main className="dashboard-main owner-main">
        <div className="dashboard-welcome owner-welcome"><div><p className="eyebrow">YOUR SALON SPACE</p><h1>A lovely day <em>starts here.</em></h1><p>Take a breath, get the little things in order.</p><a className="owner-customer-link" href="/app/customer">My customer book →</a></div><div className="owner-welcome-mark">✿</div></div>
        <div className="owner-stats">
          <div><span>Appointments today</span><strong>{todayBookings.length.toString().padStart(2, "0")}</strong><small>ready for you</small></div>
          <div><span>Services on your menu</span><strong>{services.filter((service) => service.isActive).length.toString().padStart(2, "0")}</strong><small>little ways to feel good</small></div>
          <div><span>Your lovely team</span><strong>{staff.length.toString().padStart(2, "0")}</strong><small>people making it happen</small></div>
        </div>
        <nav className="owner-tabs" aria-label="Salon management">
          <button className={tab === "today" ? "active" : ""} onClick={() => setTab("today")}><CalendarDays size={15} /> Today’s book</button>
          <button className={tab === "services" ? "active" : ""} onClick={() => setTab("services")}><Scissors size={15} /> Services</button>
          <button className={tab === "team" ? "active" : ""} onClick={() => setTab("team")}><Users size={15} /> Team</button>
          <button className={tab === "hours" ? "active" : ""} onClick={() => setTab("hours")}><Clock3 size={15} /> Opening hours</button>
        </nav>
        {message && <div className="inline-message" role="status">{message}</div>}

        {tab === "today" && <section className="owner-tab-panel">
          <div className="section-heading dashboard-section-heading"><div><p className="eyebrow">THE SALON BOOK</p><h2>Today, with a little room to breathe.</h2></div><span className="section-count">{todayBookings.length} appointments today</span></div>
          {todayBookings.length ? <div className="owner-booking-list">{todayBookings.map((booking) => <article className="owner-booking-row" key={booking.id}><div className="owner-time">{new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(booking.startsAt))}</div><div className="owner-booking-details"><strong>{booking.customerName}</strong><span>{booking.serviceName}</span></div><span className="owner-booking-price">{formatRupees(booking.pricePaise)}</span><span className="status-pill status-confirmed">Confirmed</span></article>)}</div> : <div className="empty-state owner-empty"><span className="empty-flower">✿</span><h3>A little space in your day.</h3><p>New confirmed appointments will show up here.</p></div>}
          <div className="upcoming-strip"><div><span className="eyebrow">COMING UP</span><h3>Your next appointments</h3></div>{nextBookings.length ? <div className="upcoming-mini-list">{nextBookings.map((booking) => <div key={booking.id}><span>{formatDateTime(booking.startsAt)}</span><strong>{booking.customerName}</strong><small>{booking.serviceName}</small><div className="upcoming-actions">{editingBookingId === booking.id ? <><label><span className="sr-only">New appointment date</span><input type="date" min={tomorrowLocalDate()} value={rescheduleDate} onChange={(event) => setRescheduleDate(event.target.value)} /></label><label><span className="sr-only">New appointment time</span><input type="time" value={rescheduleTime} onChange={(event) => setRescheduleTime(event.target.value)} /></label><button className="mini-action accent" onClick={() => void post("/api/bookings", { id: booking.id, action: "reschedule", date: rescheduleDate, time: rescheduleTime }, "PATCH")}>Save</button><button className="mini-action" onClick={() => setEditingBookingId(null)}>Keep</button></> : <><button className="mini-action" onClick={() => { setEditingBookingId(booking.id); setRescheduleDate(tomorrowLocalDate()); }}>Change time</button><button className="mini-action danger" onClick={() => void post("/api/bookings", { id: booking.id, action: "cancel" }, "PATCH")}>Cancel</button></>}</div></div>)}</div> : <p>A little room in the week ahead.</p>}</div>
        </section>}

        {tab === "services" && <section className="owner-tab-panel owner-management-grid">
          <div><div className="section-heading dashboard-section-heading"><div><p className="eyebrow">YOUR MENU</p><h2>The little things you do best.</h2></div></div>
            <div className="management-list">{services.length ? services.map((service) => <div key={service.id}><article className={`management-row ${!service.isActive ? "inactive" : ""}`}><div className="management-icon"><Scissors size={16} /></div><div><strong>{service.name}</strong><span>{service.durationMinutes} min · {formatRupees(service.pricePaise)}</span></div><button className="mini-action" onClick={() => setEditingServiceId(editingServiceId === service.id ? null : service.id)}>Edit</button><button className="mini-action" onClick={() => void post("/api/owner/services", { id: service.id, isActive: !service.isActive }, "PATCH")}>{service.isActive ? "Pause" : "Make active"}</button></article>{editingServiceId === service.id && <form className="inline-edit-form" onSubmit={(event) => void editService(event, service.id)}><label>Service name<input name="name" defaultValue={service.name} required maxLength={80} /></label><label>Description<input name="description" defaultValue={service.description} maxLength={240} /></label><div className="two-fields"><label>Minutes<input name="durationMinutes" type="number" min="10" max="480" step="5" defaultValue={service.durationMinutes} required /></label><label>Price (₹)<input name="priceRupees" type="number" min="0" max="100000" defaultValue={service.pricePaise / 100} required /></label></div><button className="button button-dark" disabled={busy}>Save service</button></form>}</div>) : <div className="empty-inline">Your menu is waiting for its first service.</div>}</div>
          </div>
          <form className="panel-form compact-form" onSubmit={addService}><span className="eyebrow">ADD A SERVICE</span><h3>Make room for another little ritual.</h3><label>Service name<input name="name" required maxLength={80} placeholder="e.g. Signature cut" /></label><label>What’s included <span className="optional">optional</span><input name="description" maxLength={240} placeholder="A short note for customers" /></label><div className="two-fields"><label>Time (minutes)<input name="durationMinutes" type="number" min="10" max="480" step="5" defaultValue="45" required /></label><label>Price (₹)<input name="priceRupees" type="number" min="0" max="100000" defaultValue="500" required /></label></div><button className="button button-dark form-submit" disabled={busy}>Add to your menu <Plus size={15} /></button></form>
        </section>}

        {tab === "team" && <section className="owner-tab-panel owner-management-grid">
          <div><div className="section-heading dashboard-section-heading"><div><p className="eyebrow">YOUR PEOPLE</p><h2>Good things are better together.</h2></div></div>
            <div className="management-list">{staff.map((member) => <article key={member.id} className="management-row"><div className="staff-avatar">{member.displayName.slice(0, 1).toUpperCase()}</div><div><strong>{member.displayName}{member.role === "owner" ? " · You" : ""}</strong><span>{member.email || "Naie team member"}</span></div><span className="role-label">{member.role}</span>{member.role === "staff" && <button className="mini-action danger" onClick={() => void removeStaff(member.id)}>Remove</button>}</article>)}</div>
          </div>
          <form className="panel-form compact-form" onSubmit={addStaff}><span className="eyebrow">GROW YOUR TEAM</span><h3>Invite a familiar face.</h3><p>Ask them to create a Naie account first, then add their sign-in email here.</p><label>Team member email<input name="email" type="email" maxLength={254} required placeholder="hello@example.com" /></label><button className="button button-dark form-submit" disabled={busy}>Add team member <Plus size={15} /></button><small>Team members can manage this salon’s appointments and hours.</small></form>
        </section>}

        {tab === "hours" && <section className="owner-tab-panel hours-panel">
          <div className="section-heading dashboard-section-heading"><div><p className="eyebrow">MAKE A LITTLE ROOM</p><h2>When are you open?</h2><p>Customers can book only during these hours.</p></div></div>
          <form onSubmit={async (event) => { event.preventDefault(); await post("/api/owner/schedule", schedule, "PUT"); }} className="schedule-form">
            {schedule.map((day) => <div className="schedule-row" key={day.dayOfWeek}><strong>{dayLabels[day.dayOfWeek]}</strong><label className="schedule-toggle"><input type="checkbox" checked={!day.isClosed} onChange={(event) => setSchedule((rows) => rows.map((row) => row.dayOfWeek === day.dayOfWeek ? { ...row, isClosed: !event.target.checked } : row))} /><span>{day.isClosed ? <X size={12} /> : <Check size={12} />}</span></label>{day.isClosed ? <span className="closed-label">Closed for a little rest</span> : <div className="schedule-times"><input aria-label={`${dayLabels[day.dayOfWeek]} opening time`} type="time" value={day.opensAt} onChange={(event) => setSchedule((rows) => rows.map((row) => row.dayOfWeek === day.dayOfWeek ? { ...row, opensAt: event.target.value } : row))} /><span>to</span><input aria-label={`${dayLabels[day.dayOfWeek]} closing time`} type="time" value={day.closesAt} onChange={(event) => setSchedule((rows) => rows.map((row) => row.dayOfWeek === day.dayOfWeek ? { ...row, closesAt: event.target.value } : row))} /></div>}</div>)}
            <button type="submit" className="button button-dark" disabled={busy}>Save opening hours <Check size={15} /></button>
          </form>
        </section>}
      </main>
      <AppFooter />
    </div>
  );
}
