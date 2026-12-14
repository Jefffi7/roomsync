export function ProgressRing({
  percentage,
  size = 64,
  strokeWidth = 6,
  moodTone = 'overwhelmed',
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const strokeColor =
    moodTone === 'peaceful'
      ? '#5E8367'
      : moodTone === 'improving'
        ? '#D4A843'
        : '#B57B64';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Room care progress: ${percentage}%`}
    >
      <svg width={size} height={size} className="-rotate-90 transform">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E9E0CE"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 400ms ease' }}
        />
      </svg>
      <span className="absolute text-sm font-bold tracking-tight text-[#2A2724]">
        {percentage}%
      </span>
    </div>
  );
}
