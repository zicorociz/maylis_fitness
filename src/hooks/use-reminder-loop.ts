import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useReminders } from "@/lib/api";
import { useJourney } from "@/lib/journey";
import { dueReminders } from "@/lib/reminders";

const FIRED = "mybody_reminders_fired";
const DEVICE = "mybody_reminders_on";

/** Izin notifikasi berlaku per perangkat, jadi saklar utamanya juga disimpan di perangkat. */
export const remindersOn = () => {
  try {
    return localStorage.getItem(DEVICE) === "1";
  } catch {
    return false;
  }
};
export const setRemindersOn = (on: boolean) => {
  try {
    localStorage.setItem(DEVICE, on ? "1" : "0");
  } catch {
    /* penyimpanan diblokir */
  }
};

const readFired = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(FIRED) ?? "[]") as string[];
  } catch {
    return [];
  }
};

export async function notify(title: string, body: string) {
  if (
    "Notification" in window &&
    Notification.permission === "granted" &&
    "serviceWorker" in navigator
  ) {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      await registration.showNotification(title, {
        body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: title,
      });
      return;
    }
  }
  toast(title, { description: body, duration: 10_000 });
}

/** Memeriksa pengingat setiap 30 detik selama aplikasi terbuka, termasuk di tab latar belakang. */
export function useReminderLoop() {
  const reminders = useReminders();
  const journey = useJourney();
  const latest = useRef({ rows: reminders.data, journey });
  useEffect(() => {
    latest.current = { rows: reminders.data, journey };
  });

  useEffect(() => {
    const tick = () => {
      const { rows, journey: j } = latest.current;
      if (!rows || !remindersOn()) return;
      const now = new Date();
      const fired = readFired().filter((id) => id.startsWith(j.today));
      const due = dueReminders(
        rows,
        j.today,
        now.getHours() * 60 + now.getMinutes(),
        {
          day: j.dayOf(j.today),
          waterTarget: j.profile.water_target_ml,
          weighedToday: j.weights.some((w) => w.log_date === j.today),
          restDay: j.planOf(j.today).slot === "rest",
        },
        fired,
      );
      if (!due.length) return;
      try {
        localStorage.setItem(FIRED, JSON.stringify([...fired, ...due.map((d) => d.id)]));
      } catch {
        return; // Tanpa catatan "sudah tampil", pengingat bisa berulang terus.
      }
      for (const d of due) void notify(d.label, d.text);
    };
    const first = setTimeout(tick, 2_000);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
}
