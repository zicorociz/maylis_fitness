import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { DayArc } from "@/components/art/day-arc";
import { Button, Card, cx, Loaded, PageHeader } from "@/components/ui";
import { notify, remindersOn, setRemindersOn } from "@/hooks/use-reminder-loop";
import { must, useReminders, useWrite } from "@/lib/api";
import { weekday, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/dates";
import { useJourney } from "@/lib/journey";
import { PROGRAM_DAYS } from "@/lib/program";
import { buildCalendar, REMINDERS, type ReminderRow } from "@/lib/reminders";
import { supabase } from "@/lib/supabase";

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="grid min-h-11 w-14 shrink-0 place-items-center"
    >
      <span
        className={cx(
          "flex h-7 w-12 items-center rounded-full p-0.5 shadow-[inset_0_1px_3px_rgb(0_0_0/0.18)] transition-colors duration-300",
          checked ? "bg-brand" : "bg-muted/45",
        )}
      >
        <span
          className={cx(
            "size-6 rounded-full bg-white shadow transition-transform duration-300 ease-(--ease-land)",
            checked && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}

export default function RemindersPage() {
  const j = useJourney();
  const navigate = useNavigate();
  const reminders = useReminders();
  const [on, setOn] = useState(remindersOn);
  const save = useWrite(async (r: ReminderRow) => must(supabase.from("reminders").upsert(r)), {
    touches: ["reminders"],
  });

  const [now] = useState(() => new Date().getHours() * 60 + new Date().getMinutes());
  const items = (reminders.data ?? [])
    .filter((r) => r.enabled && r.days.includes(weekday(j.today)))
    .flatMap((r) =>
      r.times.map((t) => ({
        time: t.slice(0, 5),
        label: REMINDERS.find((x) => x.kind === r.kind)!.label,
      })),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  const clock = `${String(Math.floor(now / 60)).padStart(2, "0")}:${String(now % 60).padStart(2, "0")}`;
  const next = items.find((i) => i.time > clock);

  async function toggleDevice(next: boolean) {
    setRemindersOn(next);
    setOn(next);
    if (!next) return;
    if ("Notification" in window && Notification.permission === "default")
      await Notification.requestPermission();
    if ("Notification" in window && Notification.permission === "granted")
      void notify("Pengingat aktif", "Notifikasi akan muncul seperti ini.");
    else toast("Izin notifikasi tidak diberikan. Pengingat tampil di dalam aplikasi saja.");
  }

  function download(rows: ReminderRow[]) {
    const left = Math.max(28, PROGRAM_DAYS - j.day + 1);
    const url = URL.createObjectURL(
      new Blob([buildCalendar(rows, j.today, left, new Date())], { type: "text/calendar" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "pengingat-mybody.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div>
      <PageHeader
        title="Pengingat"
        subtitle={next ? `Berikutnya: ${next.label.toLowerCase()} pukul ${next.time}` : undefined}
        tone="langit"
        back={() => void navigate("/profile")}
      />
      <DayArc
        now={now}
        items={items}
        className="relative z-10 mx-auto mb-5 max-w-xl rounded-[32px] shadow-e2"
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Aktif di perangkat ini</h2>
              <p className="text-sm text-muted">
                Muncul selama aplikasi terbuka, termasuk di tab latar belakang.
              </p>
            </div>
            <Switch
              checked={on}
              onChange={(v) => void toggleDevice(v)}
              label="Aktifkan pengingat di perangkat ini"
            />
          </div>
          <div className="mt-4 border-t pt-4">
            <h3 className="font-bold">Tetap berbunyi saat aplikasi ditutup</h3>
            <p className="mt-1 mb-3 text-sm text-muted">
              Tambahkan jadwal yang aktif ke kalender ponsel. Unduh ulang jika jadwalnya berubah.
            </p>
            <Button
              size="sm"
              variant="soft"
              disabled={!reminders.data?.some((r) => r.enabled)}
              onClick={() => download(reminders.data!)}
            >
              <CalendarPlus className="size-4" aria-hidden /> Unduh kalender (.ics)
            </Button>
          </div>
          <p className="mt-4 text-[13px] text-muted">
            Pengingat dilewati jika hal itu sudah Anda catat, dan dibatasi paling banyak 8 per hari.
          </p>
        </Card>
        <Loaded query={reminders}>
          {(rows) => (
            <Card title="Jadwal">
              <ul className="divide-y">
                {REMINDERS.map((info) => {
                  const r = rows.find((x) => x.kind === info.kind);
                  if (!r) return null;
                  return (
                    <li key={r.kind} className="py-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{info.label}</span>
                        <Switch
                          checked={r.enabled}
                          label={`Pengingat ${info.label.toLowerCase()}`}
                          onChange={(enabled) => save.mutate({ ...r, enabled })}
                        />
                      </div>
                      {r.enabled && (
                        <div className="space-y-3 pt-1 pb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {r.times.map((t, i) => (
                              <span
                                key={`${i}-${t}`}
                                className="flex items-center rounded-2xl border"
                              >
                                <input
                                  type="time"
                                  aria-label={`Jam ${info.label.toLowerCase()} ${i + 1}`}
                                  defaultValue={t.slice(0, 5)}
                                  onBlur={(e) => {
                                    const v = e.target.value;
                                    if (v && v !== t.slice(0, 5))
                                      save.mutate({
                                        ...r,
                                        times: [
                                          ...new Set(
                                            r.times.map((x, k) => (k === i ? v : x.slice(0, 5))),
                                          ),
                                        ].sort(),
                                      });
                                  }}
                                  className="min-h-11 rounded-xl bg-transparent px-3"
                                />
                                {r.times.length > 1 && (
                                  <button
                                    type="button"
                                    aria-label={`Hapus jam ${t.slice(0, 5)}`}
                                    className="min-h-11 px-3 text-muted"
                                    onClick={() =>
                                      save.mutate({
                                        ...r,
                                        times: r.times.filter((_, k) => k !== i),
                                      })
                                    }
                                  >
                                    ×
                                  </button>
                                )}
                              </span>
                            ))}
                            {r.kind === "water" && r.times.length < 4 && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const next = ["12:00", "16:00", "08:00", "18:00", "20:00"].find(
                                    (t) => !r.times.some((x) => x.startsWith(t)),
                                  )!;
                                  save.mutate({ ...r, times: [...r.times, next].sort() });
                                }}
                              >
                                + Jam
                              </Button>
                            )}
                          </div>
                          <div
                            className="grid grid-cols-7 gap-1"
                            role="group"
                            aria-label={`Hari ${info.label.toLowerCase()}`}
                          >
                            {WEEKDAYS_SHORT.map((d, i) => {
                              const active = r.days.includes(i + 1);
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  aria-pressed={active}
                                  aria-label={WEEKDAYS[i]}
                                  disabled={active && r.days.length === 1}
                                  onClick={() =>
                                    save.mutate({
                                      ...r,
                                      days: active
                                        ? r.days.filter((x) => x !== i + 1)
                                        : [...r.days, i + 1].sort(),
                                    })
                                  }
                                  className={cx(
                                    "press min-h-11 rounded-xl text-[13px] font-semibold",
                                    active
                                      ? "bg-brand-soft text-brand-ink"
                                      : "bg-sunken text-muted",
                                  )}
                                >
                                  {d}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </Loaded>
      </div>
    </div>
  );
}
