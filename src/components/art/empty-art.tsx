import { Ambient } from "@/components/motion";

export type EmptyKind = "plate" | "chart" | "mat" | "search" | "tape" | "rain" | "star";

const ART: Record<EmptyKind, React.ReactNode> = {
  plate: (
    <>
      <g className="float-a">
        <ellipse cx="80" cy="74" rx="44" ry="22" fill="#c6d4ce" />
        <ellipse cx="80" cy="69" rx="44" ry="22" fill="#fff" />
        <ellipse cx="80" cy="69" rx="29" ry="13" fill="#edf3f0" />
      </g>
      <g className="float-b" stroke="var(--padi)" strokeWidth="5" strokeLinecap="round">
        <path d="M134 46V88M128 32V44Q128 50 134 50T140 44V32" fill="none" strokeWidth="3.6" />
        <path d="M26 48V88" />
        <ellipse cx="26" cy="38" rx="7" ry="10" fill="var(--padi)" stroke="none" />
      </g>
    </>
  ),
  chart: (
    <>
      {[34, 64, 94, 124].map((x, i) => (
        <g
          key={x}
          className="sprout"
          style={{ transformOrigin: `${x}px 92px`, animationDelay: `${i * 0.35}s` }}
        >
          <path
            d={`M${x} 92V${74 - i * 15}`}
            stroke="#3f9a56"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d={`M${x} ${78 - i * 15}q-12-3-14-14 13 1 14 14Z`} fill="#58ad52" />
          <path d={`M${x} ${74 - i * 15}q12-4 13-16-13 3-13 16Z`} fill="#8fcf68" />
        </g>
      ))}
      <path
        d="M14 94C40 88 120 100 148 92"
        stroke="#8a6440"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  mat: (
    <>
      <path d="M44 84H146V92H44Z" fill="#c98d28" />
      <circle cx="44" cy="70" r="22" fill="var(--padi)" />
      <circle cx="44" cy="70" r="14" fill="none" stroke="#c98d28" strokeWidth="4" />
      <circle cx="44" cy="70" r="5" fill="#c98d28" />
      <g className="float-b">
        <path d="M92 74C92 62 100 60 106 64L122 70C130 72 132 76 131 80H92Z" fill="var(--brand)" />
        <path d="M91 78H132V83H91Z" fill="#fff" />
        <path d="M106 66l6 5M112 68l6 4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </>
  ),
  search: (
    <>
      <path d="M30 60H112L102 94H40Z" fill="#c98d48" />
      <path d="M36 70H106M39 80H103" stroke="#9a6630" strokeWidth="3" />
      <path d="M40 60C42 30 100 30 102 60" fill="none" stroke="#9a6630" strokeWidth="5" />
      <g className="float-a">
        <circle
          cx="112"
          cy="44"
          r="19"
          fill="#fff"
          fillOpacity=".7"
          stroke="var(--brand)"
          strokeWidth="6"
        />
        <path d="M126 58L140 73" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round" />
      </g>
    </>
  ),
  tape: (
    <>
      <g className="float-a">
        <circle cx="66" cy="62" r="30" fill="var(--padi)" />
        <circle cx="66" cy="62" r="13" fill="var(--card)" />
        <circle cx="66" cy="62" r="13" fill="none" stroke="#c98d28" strokeWidth="4" />
      </g>
      <path d="M66 92C98 94 118 80 146 88" stroke="var(--padi)" strokeWidth="12" fill="none" />
      <path
        d="M78 87v8M90 86v6M102 82v8M114 81v5M126 80v8M138 81v6"
        stroke="#6b4a10"
        strokeWidth="2.2"
      />
    </>
  ),
  rain: (
    <>
      <path
        className="float-a"
        d="M42 66C24 66 22 48 36 44 36 24 62 20 70 34 80 18 108 24 106 44 124 44 124 66 108 66Z"
        fill="#a9bfd0"
      />
      <g stroke="var(--c-water)" strokeWidth="4" strokeLinecap="round">
        {[48, 68, 88, 106].map((x, i) => (
          <path
            key={x}
            className="drop"
            style={{ animationDelay: `${i * 0.3}s` }}
            d={`M${x} 74l-4 12`}
          />
        ))}
      </g>
    </>
  ),
  star: (
    <>
      <path
        className="float-a"
        d="M80 18L92 46 122 48 99 68 106 98 80 82 54 98 61 68 38 48 68 46Z"
        fill="var(--padi)"
      />
      <path
        className="float-b"
        d="M132 26l4 9 10 1-8 7 2 10-8-5-9 5 3-10-8-7 10-1Z"
        fill="#f5d68c"
      />
    </>
  ),
};

export const EmptyArt = ({ kind }: { kind: EmptyKind }) => (
  <Ambient className="empty-art mb-1">
    <svg viewBox="0 0 160 108" className="h-28 w-auto overflow-visible">
      <ellipse cx="80" cy="97" rx="66" ry="8" fill="var(--brand)" opacity=".1" />
      {ART[kind]}
    </svg>
  </Ambient>
);
