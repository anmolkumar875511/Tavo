export function RouteArt() {
  return (
    <svg viewBox="0 0 400 520" className="h-full w-full" fill="none" aria-hidden="true">
      <path
        d="M70 450 C 110 330, 310 380, 270 240 S 130 150, 330 70"
        stroke="rgb(var(--accent))"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 11"
      />
      {[
        [70, 450],
        [270, 240],
        [330, 70],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="16" fill="rgb(var(--accent) / 0.12)" />
          <circle cx={cx} cy={cy} r="7" fill="rgb(var(--surface))" stroke="rgb(var(--accent))" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}
