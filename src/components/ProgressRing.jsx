export function ProgressRing({ percentage, size = 64, strokeWidth = 7 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const color = percentage >= 75 ? '#3f8f4a' : percentage >= 45 ? '#e1a82c' : '#ff5b2e';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }} aria-label={`Cleanliness ${percentage}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="#fffdf7" stroke="#141414" strokeWidth={strokeWidth + 3} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#ece4d2" strokeWidth={strokeWidth} />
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
