"use client";

import { useState, useEffect } from "react";
import { Bell, BellRing } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

const urlBase64ToUint8Array = (base64String: string) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const out = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) out[i] = rawData.charCodeAt(i);
  return out;
};

interface Props {
  accentColor?: string;
  accentRgb?: string;
}

export default function SubscribeButton({
  accentColor = "#FF4D2E",
  accentRgb = "255,77,46",
}: Props) {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg) reg.pushManager.getSubscription().then((sub) => setIsSubscribed(!!sub));
      });
    }
  }, []);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        alert("Push notifications aren't supported in this browser.");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("Allow notifications to get chapter alerts.");
        return;
      }

      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        alert("Service worker is not ready. Refresh and try again.");
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        alert("Notification key missing. Restart the server.");
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      const sub = subscription.toJSON();

      const { error } = await supabase.from("push_subscriptions").insert([
        { endpoint: sub.endpoint, auth_key: sub.keys?.auth, p256dh_key: sub.keys?.p256dh },
      ]);
      if (error && error.code !== "23505") console.error("DB error:", error);

      setIsSubscribed(true);
    } catch (err) {
      console.error("Subscription failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSubscribe}
      disabled={isSubscribed || loading}
      className="btn btn-ghost btn-sm"
      style={
        isSubscribed
          ? { borderColor: `rgba(${accentRgb},0.45)`, color: accentColor, background: `rgba(${accentRgb},0.1)` }
          : undefined
      }
    >
      {isSubscribed ? <BellRing size={13} /> : <Bell size={13} />}
      {isSubscribed ? "Alerts on" : loading ? "Setting up…" : "Get alerts"}
    </button>
  );
}
