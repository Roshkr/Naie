"use client";

import { Activity, Building2, ShieldCheck, Users, WalletCards } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppFooter, AppHeader } from "@/components/app-header";

type Tenant = { id: string; name: string; slug: string; city: string; status: "active" | "suspended"; planCode: string; ownerName: string | null; ownerEmail: string | null; memberCount: number };
type User = { id: string; displayName: string; email: string | null; phone: string | null; isSuperAdmin: boolean; createdAt: string; salonName: string | null; salonId: string | null; salonRole: string | null };
type Plan = { code: string; name: string; description: string; maxStaff: number };
type Audit = { id: string; action: string; targetType: string; targetId: string | null; salonId: string | null; metadata: Record<string, unknown>; createdAt: string; actorName: string | null };
type Tab = "tenants" | "users" | "plans" | "activity";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("tenants");
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const [tenantResponse, userResponse, auditResponse] = await Promise.all([
        fetch("/api/admin/tenants"), fetch("/api/admin/users"), fetch("/api/admin/audit"),
      ]);
      const [tenantData, userData, auditData] = await Promise.all([
        tenantResponse.json(), userResponse.json(), auditResponse.json(),
      ]);
      if (!tenantResponse.ok) throw new Error(tenantData.error || "Could not load tenant data.");
      if (!userResponse.ok) throw new Error(userData.error || "Could not load user data.");
      if (!auditResponse.ok) throw new Error(auditData.error || "Could not load audit data.");
      setTenants(tenantData.tenants);
      setPlans(tenantData.plans);
      setUsers(userData.users);
      setAudit(auditData.auditLogs);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load the admin workspace.");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function mutate(url: string, method: string, body: unknown) {
    setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your changes.");
      setMessage("Saved. The audit trail has been updated.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your changes.");
    }
  }

  async function updatePlan(event: FormEvent<HTMLFormElement>, code: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await mutate("/api/admin/plans", "PATCH", {
      code,
      name: form.get("name"),
      description: form.get("description"),
      maxStaff: Number(form.get("maxStaff")),
    });
  }

  const nav: { id: Tab; label: string; icon: typeof Building2 }[] = [
    { id: "tenants", label: "Salons", icon: Building2 },
    { id: "users", label: "People", icon: Users },
    { id: "plans", label: "Plans", icon: WalletCards },
    { id: "activity", label: "Audit trail", icon: Activity },
  ];

  return (
    <div className="app-shell admin-shell">
      <AppHeader subtitle="Naie control room" backLink="/" />
      <main className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-identity"><div className="admin-avatar"><ShieldCheck size={19} /></div><div><span className="eyebrow">NAIE PLATFORM</span><strong>Control room</strong></div></div>
          <div className="admin-nav">{nav.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={16} />{label}<span>{id === "tenants" ? tenants.length : id === "users" ? users.length : id === "activity" ? audit.length : ""}</span></button>)}</div>
          <div className="admin-sidebar-note"><span>✦</span><strong>Small, thoughtful growth.</strong><p>Keep every salon and every account feeling at home.</p></div>
        </aside>
        <section className="admin-content">
          <div className="admin-heading"><div><p className="eyebrow">PLATFORM OVERSIGHT</p><h1>{tab === "tenants" ? "The salon directory." : tab === "users" ? "The people behind Naie." : tab === "plans" ? "A little room to grow." : "A careful record."}</h1><p>{tab === "tenants" ? "Review tenant status and operational plan assignments." : tab === "users" ? "Manage platform access and review salon memberships." : tab === "plans" ? "Adjust staff limits and plan descriptions. No billing is connected." : "Recent administrative and salon activity, held for accountability."}</p></div><div className="admin-heading-mark">✿</div></div>
          {message && <div className="inline-message" role="status">{message}</div>}
          {tab === "tenants" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Salon</th><th>Owner</th><th>Plan</th><th>Members</th><th>Status</th><th>Actions</th></tr></thead><tbody>{tenants.map((tenant) => <tr key={tenant.id}><td><strong>{tenant.name}</strong><small>{tenant.city} · /{tenant.slug}</small></td><td>{tenant.ownerName || "—"}<small>{tenant.ownerEmail}</small></td><td><select value={tenant.planCode} aria-label={`Plan for ${tenant.name}`} onChange={(event) => void mutate("/api/admin/tenants", "PATCH", { salonId: tenant.id, planCode: event.target.value })}>{plans.map((plan) => <option value={plan.code} key={plan.code}>{plan.name}</option>)}</select></td><td>{tenant.memberCount}</td><td><span className={`status-pill status-${tenant.status}`}>{tenant.status}</span></td><td><button className={`mini-action ${tenant.status === "active" ? "danger" : "accent"}`} onClick={() => void mutate("/api/admin/tenants", "PATCH", { salonId: tenant.id, status: tenant.status === "active" ? "suspended" : "active" })}>{tenant.status === "active" ? "Suspend" : "Reactivate"}</button></td></tr>)}</tbody></table>{!tenants.length && <div className="empty-state">No salons have joined yet.</div>}</div>}
          {tab === "users" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Account</th><th>Salon access</th><th>Joined</th><th>Platform role</th></tr></thead><tbody>{users.map((account) => <tr key={`${account.id}-${account.salonId || "customer"}`}><td><strong>{account.displayName}</strong><small>{account.email || account.phone || "No contact info"}</small></td><td>{account.salonName || "Customer"}<small>{account.salonRole || "multi-salon customer"}</small></td><td>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(account.createdAt))}</td><td><button className={`role-toggle ${account.isSuperAdmin ? "on" : ""}`} onClick={() => void mutate("/api/admin/users", "PATCH", { userId: account.id, isSuperAdmin: !account.isSuperAdmin })}>{account.isSuperAdmin ? "Super admin" : "Customer / salon user"}</button></td></tr>)}</tbody></table>{!users.length && <div className="empty-state">No accounts have signed in yet.</div>}</div>}
          {tab === "plans" && <div className="admin-plan-grid">{plans.map((plan) => <form className="admin-plan-card" key={plan.code} onSubmit={(event) => void updatePlan(event, plan.code)}><span className="eyebrow">{plan.code.toUpperCase()}</span><label>Plan name<input name="name" defaultValue={plan.name} maxLength={60} required /></label><label>Short description<textarea name="description" rows={3} defaultValue={plan.description} maxLength={240} /></label><label>Maximum team members<input name="maxStaff" type="number" min={1} max={500} defaultValue={plan.maxStaff} required /></label><button className="button button-dark">Save plan</button></form>)}</div>}
          {tab === "activity" && <div className="audit-list">{audit.map((entry) => <article className="audit-row" key={entry.id}><span className="audit-dot" /><div><strong>{entry.action.replaceAll(".", " ")}</strong><span>{entry.actorName || "System"} · {entry.targetType}{entry.targetId ? ` · ${entry.targetId.slice(0, 8)}` : ""}</span></div><time>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.createdAt))}</time></article>)}{!audit.length && <div className="empty-state">A record of careful stewardship will appear here.</div>}</div>}
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
