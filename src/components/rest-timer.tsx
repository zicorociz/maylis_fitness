import { Timer, X } from "lucide-react";
import { useEffect, useState } from "react";
import { IconButton } from "./ui";

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
    osc.onended = () => void ctx.close();
  } catch {
    /* audio tidak tersedia: tampilan tetap menunjukkan istirahat selesai */
  }
  navigator.vibrate?.(300);
}

/** Dihitung dari waktu selesai, jadi tetap akurat walau layar sempat terkunci. */
export function RestTimer({
  endsAt,
  onClose,
  onExtend,
}: {
  endsAt: number;
  onClose: () => void;
  onExtend: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const finished = left === 0;
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!finished) return;
    beep();
    const timer = setTimeout(onClose, 6_000);
    return () => clearTimeout(timer);
    // onClose sengaja tidak dilacak: bunyi hanya sekali saat waktu habis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);
  return (
    <div
      role="timer"
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-bg shadow-xl lg:bottom-6 lg:left-64"
    >
      <Timer className="size-5" aria-hidden />
      <p className="flex-1 font-bold tabular-nums">
        {finished
          ? "Istirahat selesai"
          : `Istirahat ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
      </p>
      {!finished && (
        <button type="button" onClick={onExtend} className="min-h-11 px-3 text-sm font-semibold">
          +15 dtk
        </button>
      )}
      <IconButton label="Tutup timer" onClick={onClose} className="text-bg! hover:bg-transparent!">
        <X className="size-5" />
      </IconButton>
    </div>
  );
}
