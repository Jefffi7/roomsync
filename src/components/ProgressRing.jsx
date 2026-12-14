export function ProgressRing({ percentage, size = 64, strokeWidth = 7 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const color = percentage >= 75 ? '#ffb21e' : percentage >= 45 ? '#ff8a3d' : '#ff4a2b';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }} aria-label={`Cleanliness ${percentage}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="#110e0d" stroke="rgba(239,228,210,0.12)" strokeWidth={1} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(239,228,210,0.08)" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 400ms ease' }}
        />
      </svg>
      <span className="absolute text-sm font-extrabold font-mono">{percentage}%</span>
    </div>
  );
}
