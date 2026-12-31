import { cx } from "@/components/ui";

type Kind =
  | "rice"
  | "bread"
  | "tuber"
  | "egg"
  | "chicken"
  | "meat"
  | "fish"
  | "tempe"
  | "nuts"
  | "veg"
  | "banana"
  | "fruit"
  | "milk"
  | "soup"
  | "noodle"
  | "fritter"
  | "drink"
  | "honey"
  | "avocado"
  | "mango"
  | "plate";

/** Dicocokkan dari nama dulu, baru kategori, supaya makanan buatan sendiri juga mendapat gambar. */
const BY_NAME: [RegExp, Kind][] = [
  [/gado|pecel|urap|salad|bayam|kangkung/i, "veg"],
  [/alpukat|avokad/i, "avocado"],
  [/mangga|pepaya|nanas/i, "mango"],
  [/kacang hijau|bubur|soto|\bsop\b|\bsup\b|bakso|asem|lodeh|oat|kolak/i, "soup"],
  [/\bmie?\b|bihun|kwetiau|spaghetti|pasta/i, "noodle"],
  [/telur|telor/i, "egg"],
  [/nasi|lontong|ketupat/i, "rice"],
  [/roti|biskuit|sandwich/i, "bread"],
  [/kentang rebus|\bubi\b|singkong|jagung/i, "tuber"],
  [/bakwan|perkedel|kerupuk|gorengan|risol|kue/i, "fritter"],
  [/\bayam\b|bebek/i, "chicken"],
  [/sate|daging|rendang|sapi|kambing/i, "meat"],
  [/ikan|lele|tongkol|sarden|kembung|udang/i, "fish"],
  [/tempe|tahu|keju/i, "tempe"],
  [/kacang/i, "nuts"],
  [/pisang/i, "banana"],
  [/\bteh\b|kopi|\bjus\b|\bes\b/i, "drink"],
  [/susu|yogurt/i, "milk"],
  [/madu/i, "honey"],
];
const BY_CATEGORY: Record<string, Kind> = {
  karbohidrat: "rice",
  protein_hewani: "chicken",
  protein_nabati: "tempe",
  sayur: "veg",
  buah: "fruit",
  susu: "milk",
  camilan: "fritter",
  minuman: "drink",
};
export const foodKind = (name: string, category?: string): Kind =>
  BY_NAME.find(([re]) => re.test(name))?.[1] ?? BY_CATEGORY[category ?? ""] ?? "plate";

const TINT: Record<Kind, string> = {
  rice: "#dcefe6",
  bread: "#fbe7c8",
  tuber: "#fbe0cf",
  egg: "#fdeec2",
  chicken: "#fbdcc4",
  meat: "#f7d5cc",
  fish: "#d5e8f4",
  tempe: "#f7e6c4",
  nuts: "#f3dfc6",
  veg: "#d9f0d0",
  banana: "#fdf1bf",
  fruit: "#fbdfc6",
  milk: "#e2ebfa",
  soup: "#fde3c6",
  noodle: "#fdeac0",
  fritter: "#fbe3bd",
  drink: "#f6dfd0",
  honey: "#fdeab8",
  avocado: "#dcefc6",
  mango: "#ffe2b8",
  plate: "#e4ecea",
};

const Bowl = ({ fill = "#0b6e4f" }: { fill?: string }) => (
  <>
    <path d="M7 24H41C41 34 35 40 29 41H19C13 40 7 34 7 24Z" fill={fill} />
    <path d="M7 24H41C41 26 40.7 28 40 30H8C7.3 28 7 26 7 24Z" fill="#fff" opacity=".18" />
  </>
);

const ART: Record<Kind, React.ReactNode> = {
  rice: (
    <>
      <path d="M10 25C11 14 18 9 24 9S37 14 38 25Z" fill="#fffdf4" />
      <path
        d="M16 19l3-1M22 14l3 .6M29 18l2.6-1.200M22 21l3-.8M33 22l1.6-1"
        stroke="#dcd6bd"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Bowl />
    </>
  ),
  soup: (
    <>
      <ellipse cx="24" cy="24" rx="17" ry="6" fill="#f0b04a" />
      <circle cx="18" cy="23" r="3" fill="#fffdf4" />
      <path
        d="M26 22q4-3 7 0M24 26q3 2 6 0"
        stroke="#3f9a56"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <Bowl fill="#c4532b" />
      <path
        className="steam"
        d="M19 14q-2-3 0-5t0-5M28 14q-2-3 0-5t0-5"
        stroke="#b9a48c"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  noodle: (
    <>
      <path d="M9 25C10 16 17 13 24 13s14 3 15 12Z" fill="#f5c451" />
      <path
        d="M13 23q4-6 8 0t8 0 7-1M16 18q4-4 8 0t8 0"
        stroke="#d2952a"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M30 20L40 5M34 21L43 8" stroke="#8a5a34" strokeWidth="2.2" strokeLinecap="round" />
      <Bowl fill="#c4532b" />
    </>
  ),
  egg: (
    <>
      <path
        d="M8 30C5 22 13 20 16 14S31 8 34 16 45 24 40 33 26 39 20 38 10 36 8 30Z"
        fill="#fffef8"
      />
      <circle cx="24.5" cy="25" r="7.5" fill="#f6b01e" />
      <path
        d="M20 23q2-3.5 5-3.5"
        stroke="#fff"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        opacity=".8"
      />
    </>
  ),
  chicken: (
    <>
      <path
        d="M27 32L37 41M37 41l4-1.500M37 41l-1 3.5"
        stroke="#fff6e2"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M8 18C9 9 20 5 28 11S37 28 30 33 7 30 8 18Z" fill="#c8702c" />
      <path
        d="M12 18c1-5 6-8 11-6"
        stroke="#f0a65c"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  meat: (
    <>
      <path d="M5 43L43 5" stroke="#d6a869" strokeWidth="2.6" strokeLinecap="round" />
      {[13, 22, 31].map((n) => (
        <rect
          key={n}
          x={n - 5.5}
          y={41.5 - n}
          width="13"
          height="11"
          rx="4"
          transform={`rotate(45 ${n + 1} ${47 - n})`}
          fill="#93431f"
        />
      ))}
      <path
        d="M13 29l4-4M22 20l4-4M31 11l3-3"
        stroke="#d88a55"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </>
  ),
  fish: (
    <>
      <path d="M4 24C10 12 26 11 34 23l9-8c-1 6-1 12 0 18l-9-8C26 37 10 36 4 24Z" fill="#4d8fb0" />
      <path d="M4 24C10 36 26 37 34 25c-10 3-22 4-30-1Z" fill="#d7edf5" />
      <circle cx="12" cy="22" r="1.8" fill="#10242e" />
      <path
        d="M18 17q3 6 0 13"
        stroke="#2f6d8c"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  tempe: (
    <>
      <path d="M6 20L27 12l15 7-21 9Z" fill="#f2d79b" />
      <path d="M6 20l15 8v10L6 30Z" fill="#c99548" />
      <path d="M21 28l21-9v10L21 38Z" fill="#dcae62" />
      <g fill="#fff4d6">
        <ellipse cx="17" cy="20" rx="2.6" ry="1.4" />
        <ellipse cx="25" cy="17" rx="2.6" ry="1.4" />
        <ellipse cx="31" cy="20" rx="2.6" ry="1.4" />
        <ellipse cx="23" cy="23.5" rx="2.6" ry="1.4" />
      </g>
    </>
  ),
  nuts: (
    <>
      <path d="M12 34C5 28 10 19 17 20S25 11 32 12s10 11 3 15-10 1-13 6-7 4-10 1Z" fill="#cf9650" />
      <path
        d="M14 30c-2-3 1-6 4-6M28 17c3-1 6 1 6 4"
        stroke="#8f5f2a"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  veg: (
    <>
      <path
        d="M24 42C20 34 22 22 24 10"
        stroke="#e9f7dd"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M23 26C10 28 5 18 8 9c10 0 16 7 15 17Z" fill="#4fae52" />
      <path d="M24 30c12 2 18-7 16-17-10-1-17 7-16 17Z" fill="#2f8f4a" />
      <path
        d="M12 13c4 3 8 7 10 12M37 16c-5 3-9 8-12 13"
        stroke="#d7f0c4"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  banana: (
    <>
      <path d="M11 8c0 16 10 28 27 27 3 0 5-3 3-5C28 29 19 20 17 8c-1-3-6-3-6 0Z" fill="#f7cf3b" />
      <path
        d="M14 10c2 13 11 22 25 23"
        stroke="#d9a51c"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M11 8c0-3 0-4 2-5l3 1c0 2 0 3 1 4Z" fill="#6f5020" />
    </>
  ),
  fruit: (
    <>
      <circle cx="24" cy="27" r="15" fill="#f08a2c" />
      <path
        d="M14 23c1-4 4-7 8-8"
        stroke="#ffc98a"
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M24 12c1-6 7-9 13-7-1 6-7 9-13 7Z" fill="#3f9a56" />
      <path d="M24 13V9" stroke="#6b4a2e" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  milk: (
    <>
      <path
        d="M13 9H35L32 42H16Z"
        fill="#fff"
        stroke="#a9c1e8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M14.5 19H33.500L31.5 40H16.500Z" fill="#f4f8ff" />
      <path d="M14.5 19q5 3 9.5 0t9.5 0L33.2 23H14.800Z" fill="#cfe0fb" />
    </>
  ),
  drink: (
    <>
      <path d="M12 12H36L33 42H15Z" fill="#fff" opacity=".75" />
      <path d="M13 20H35L33 42H15Z" fill="#b5642f" />
      <rect
        x="18"
        y="23"
        width="7"
        height="7"
        rx="1.5"
        fill="#fff"
        opacity=".45"
        transform="rotate(12 21 26)"
      />
      <path d="M28 30L33 4" stroke="#0b6e4f" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M12 12H36L33 42H15Z"
        fill="none"
        stroke="#d9c4b4"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </>
  ),
  bread: (
    <>
      <path d="M8 20C4 10 14 8 24 8s20 2 16 12v18c0 2-1 3-3 3H11c-2 0-3-1-3-3Z" fill="#c98842" />
      <path d="M12 21c-4-7 4-9 12-9s16 2 12 9v14c0 1-.5 2-2 2H14c-1.5 0-2-1-2-2Z" fill="#fbe3b8" />
    </>
  ),
  tuber: (
    <>
      <path d="M6 30C5 20 15 9 28 9s17 10 11 19-31 14-33 2Z" fill="#b65a3c" />
      <path d="M29 12c8 1 11 7 7 13-3 4-9 6-14 5-4-8 0-16 7-18Z" fill="#f7b469" />
    </>
  ),
  fritter: (
    <>
      <path d="M7 27C5 17 13 10 21 12s10-3 16 3 7 18-1 22-26 4-29-10Z" fill="#e0962f" />
      <path
        d="M13 26l5-3M23 18l4 3M31 24l5-2M20 33l4-4M30 35l3-3"
        stroke="#3f8a45"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M17 18l3 1M27 28l3 2M14 32l2 1"
        stroke="#f0622d"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M12 21c2-4 6-6 10-5"
        stroke="#f6c26c"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  honey: (
    <>
      <path d="M12 18H36L38 38c0 3-2 4-4 4H14c-2 0-4-1-4-4Z" fill="#eea21f" />
      <rect x="11" y="10" width="26" height="8" rx="3" fill="#8a5a34" />
      <path d="M16 24v12" stroke="#ffd98a" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  avocado: (
    <>
      <path d="M24 5C31 5 33 14 37 21S40 43 24 43 7 29 11 21 17 5 24 5Z" fill="#3f7d3a" />
      <path d="M24 10C29 10 30 17 33 23S35 39 24 39 12 28 15 23 19 10 24 10Z" fill="#e4ee9e" />
      <circle cx="24" cy="29" r="7" fill="#8a5a34" />
      <path
        d="M21 26q1.5-2 4-2"
        stroke="#c49363"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  mango: (
    <>
      <path d="M12 14C20 5 38 10 40 24S28 42 17 38 5 22 12 14Z" fill="#f5a02a" />
      <path d="M12 14c-6 8-4 20 5 24 5 2 10 1 14-1C16 36 9 26 12 14Z" fill="#e8702a" />
      <path
        d="M22 14c5-1 10 2 12 7"
        stroke="#ffd48a"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M14 13c-1-5 3-8 9-8-1 5-4 8-9 8Z" fill="#3f9a56" />
    </>
  ),
  plate: (
    <>
      <ellipse cx="24" cy="27" rx="19" ry="12" fill="#c4d2cd" />
      <ellipse cx="24" cy="24.5" rx="19" ry="12" fill="#fff" />
      <ellipse cx="24" cy="24.5" rx="12" ry="7" fill="#e8efec" />
    </>
  ),
};

/** Gambar kecil di samping nama makanan. Hanya pendamping, jadi disembunyikan dari pembaca layar. */
export function FoodIcon({
  name,
  category,
  className = "size-12",
}: {
  name: string;
  category?: string;
  className?: string;
}) {
  const kind = foodKind(name, category);
  return (
    <span
      aria-hidden
      className={cx("food-icon grid shrink-0 place-items-center rounded-2xl", className)}
      style={{ "--tint": TINT[kind] } as React.CSSProperties}
    >
      <svg viewBox="0 0 48 48" className="w-[72%]">
        {ART[kind]}
      </svg>
    </span>
  );
}
