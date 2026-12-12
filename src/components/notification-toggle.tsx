"use client";

import { useState } from "react";
import { Bell, BellOff } from "lucide-react";

export function NotificationToggle() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  async function enable() {
    if (!vapidKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setMessage("Push notifications aren’t configured on this app yet.");
      return;
    }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Allow notifications in your browser settings.");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeKey(vapidKey),
      });
      const response = await fetch("/api/push-subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(subscription),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not enable notifications.");
      setMessage("You’ll hear from us when an appointment changes.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not enable notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="notice-toggle">
      <button type="button" className="button button-outline" disabled={busy} onClick={enable}>
        {busy ? <span className="mini-loader" /> : <Bell size={15} />}
        {busy ? "One moment…" : "Turn on reminders"}
      </button>
      {message && <span role="status">{message}</span>}
      {!vapidKey && !message && <span><BellOff size={13} /> Push setup is optional.</span>}
    </div>
  );
}

function decodeKey(value: string) {
  const padded = value + "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}
