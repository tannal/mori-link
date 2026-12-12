import { useId } from "react";
export function Mori({ hero = false }: { hero?: boolean }) {
  const icon = <img alt="" className="mascot" src="/favicon.svg" />;
  if (!hero) return icon;
  return (
    <div className="heroArt" aria-hidden>
      <svg viewBox="0 0 160 110">
        <path
          fill="#b194ff"
          d="M129 11Q130 23 140 24Q130 25 129 37Q127 25 118 24Q127 23 129 11Z"
        />
        <path
          fill="#ffbd56"
          d="M23 45Q24 54 32 55Q24 56 23 65Q21 56 14 55Q21 54 23 45Z"
        />
        <circle fill="#ccbaff" cx="136" cy="71" r="3" />
        <circle fill="#b99dff" cx="40" cy="24" r="2.5" />
      </svg>
      {icon}
    </div>
  );
}
const palettes = [
  ["#a3cefa", "#fff1c2", "#96ae9b", "#609286", "#1d5e57"],
  ["#ec9293", "#ffdf9e", "#dc8f6d", "#c46754", "#813655"],
  ["#535292", "#fbbdd9", "#8d7eb6", "#535292", "#312c61"],
  ["#6cc4e7", "#e2fafa", "#72b4cd", "#3680ab", "#234678"],
  ["#fcc0ca", "#ffe6c2", "#efab9d", "#ce7992", "#944873"],
  ["#7da5bb", "#ffffd6", "#85b48d", "#427c66", "#214755"],
  ["#395182", "#87bbdb", "#7498b4", "#496080", "#152945"],
  ["#98b5fc", "#ffe6fe", "#ae90cc", "#8365b0", "#514186"],
];
export function Avatar({ art }: { art: number }) {
  const gid = useId().replace(/:/g, "");
  const [a, b, c, d, e] = palettes[art] || palettes[0];
  return (
    <svg className="avatar" aria-hidden viewBox="0 0 100 100">
      <defs>
        <linearGradient id={gid} x2="0" y2="1">
          <stop stopColor={a} />
          <stop offset=".65" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gid})`} />
      <circle
        cx={art % 2 ? 64 : 41}
        cy={art % 2 ? 41 : 32}
        r={art % 2 ? 17 : 12}
        fill="#fff9d7"
      />
      <path d="M0 63L31 42 40 49 65 28 100 61V100H0" fill={c} />
      <path d="M48 43L65 28 79 41 66 36 61 41 61 37" fill="#fff" opacity=".8" />
      <path d="M0 49Q25 49 59 66L100 51V100H0Z" fill={d} />
      <path d="M0 68H100V100H0Z" fill={b} opacity=".65" />
      <path
        d="M0 64L48 79 22 82 57 100H0M100 58L62 71 92 75 53 92 47 100H100"
        fill={e}
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          transform={`translate(${(i * 11 + art * 32) % 94},${75 + (i % 3) * 6}) scale(${0.4 + (i % 3) * 0.26})`}
          d="M0 0l9-20H5L11-38 16-20H13L22 0Z"
          fill={e}
        />
      ))}
      <path
        d="M22 27q5 0 7 4q3-5 8-6m2-7q3 0 5 3q2-4 5-4"
        stroke={e}
        strokeWidth="2.3"
        fill="none"
      />
    </svg>
  );
}
export function Whale() {
  return (
    <svg viewBox="0 0 32 26" width="22" height="19" aria-hidden>
      <path
        fill="#4979ed"
        d="M30 4q-1 5-5 6c0 9-5 13-13 12C6 21 2 16 2 10q3-5 8-4c5 1 7 6 11 7q2 0 2-3q-4-2-4-6 4 0 6 3 1-4 6-5z"
      />
      <path d="M4 10q1 8 11 9C10 17 10 9 4 10" fill="white" />
      <circle cx="11" cy="10" r="1.3" fill="white" />
    </svg>
  );
}
