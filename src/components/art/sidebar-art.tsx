import { Ambient } from "@/components/motion";

/** Rumpun padi di dasar menu samping. Hiasan saja. */
export const Sidebar = () => (
  <Ambient className="pointer-events-none absolute inset-x-0 bottom-0 h-56">
    <svg viewBox="0 0 232 224" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
      <path d="M0 176C50 152 120 190 232 156V224H0Z" fill="var(--h-1)" />
      {[
        [48, 180, 1, 0],
        [92, 192, 1.25, -2.2],
        [146, 186, 1.1, -3.7],
        [190, 178, 0.86, -1.3],
      ].map(([x, y, s, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className="stalk" style={{ animationDelay: `${delay}s` }}>
            <path
              d="M0 0C-2-34 2-62 6-84"
              stroke="#3f9a56"
              strokeWidth="3.4"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M0-8C-8-34-24-46-40-46-26-34-12-22 0-8ZM1-26C10-48 26-58 42-56 28-46 14-38 1-26ZM3-48C-2-64-12-74-24-76-16-66-6-56 3-48Z"
              fill="#58ad52"
            />
            <g fill="var(--padi)">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <ellipse
                  key={n}
                  cx={7 + n * 4}
                  cy={-87 + n * n * 1.3}
                  rx="2.9"
                  ry="5.4"
                  transform={`rotate(${20 + n * 14} ${7 + n * 4} ${-87 + n * n * 1.3})`}
                />
              ))}
            </g>
          </g>
        </g>
      ))}
      <path d="M0 200C70 178 150 212 232 186V224H0Z" fill="var(--h-3)" />
    </svg>
  </Ambient>
);
