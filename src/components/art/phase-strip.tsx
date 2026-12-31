import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";
import { Rice } from "./terrace-scene";

const SKY = ["pagi", "siang", "sore"] as const;
const ROW = Array.from({ length: 29 }, (_, i) => i);

/** Petak sawah untuk satu fase: bibit saat pagi, hijau saat siang, menguning saat sore. */
export function PhaseStrip({ phase, className }: { phase: number; className?: string }) {
  const stage = phase - 1;
  return (
    <Ambient className={cx("scene relative overflow-hidden", className)}>
      <div data-sky={SKY[stage]} className="scene absolute inset-0">
        <div className="sky-a absolute inset-0" />
        <div className="sky-b absolute inset-0" />
        <div
          className="orb absolute"
          style={{ right: `${70 - stage * 28}%`, top: ["26%", "6%", "18%"][stage] }}
        />
        <svg
          viewBox="0 0 960 130"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M0 74C90 52 170 78 260 58S420 40 480 56 660 80 740 60 880 44 960 58V130H0Z"
            className="peak-near"
          />
          {[0, 1].map((k) => (
            <g key={k} style={{ "--k": k * 3, "--rows": 5 } as React.CSSProperties}>
              <path
                className="terrace-wall"
                d={`M0 ${82 + k * 26}C160 ${68 + k * 26} 320 ${94 + k * 24} 480 ${80 + k * 26}S800 ${92 + k * 25} 960 ${74 + k * 26}V130H0Z`}
              />
              <path
                className="terrace-top"
                d={`M0 ${88 + k * 28}C160 ${74 + k * 28} 320 ${100 + k * 26} 480 ${86 + k * 28}S800 ${98 + k * 27} 960 ${80 + k * 28}V130H0Z`}
              />
              <g className="stalk-row" style={{ animationDelay: `${-k * 2}s` }}>
                {ROW.map((i) => (
                  <Rice
                    key={i}
                    stage={stage}
                    tuft={{
                      x: 12 + i * 33 + k * 14,
                      y: 101 + k * 25 - Math.sin(i / 2.4 + 0.6) * 5,
                      size: 19 + k * 8,
                      at: 0,
                      lean: ((i * 37) % 13) - 6,
                    }}
                  />
                ))}
              </g>
            </g>
          ))}
        </svg>
      </div>
    </Ambient>
  );
}
