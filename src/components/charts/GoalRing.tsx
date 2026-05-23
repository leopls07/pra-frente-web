interface GoalRingProps {
  value: number;
  target: number;
  label?: string;
}

export function GoalRing({ value, target, label = 'meta' }: GoalRingProps) {
  const size = 160;
  const strokeW = 14;
  const r = (size - strokeW) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const dash = c * pct;
  const reached = value >= target;
  const color = reached ? '#1A6B3C' : '#E4AF00';

  return (
    <div className="goal-ring">
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E5E7EB" strokeWidth={strokeW} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={color}
          strokeWidth={strokeW}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 600ms ease, stroke 200ms ease' }}
        />
      </svg>
      <div className="goal-pct">
        <div className="v" style={{ color }}>{Math.round(pct * 100)}%</div>
        <div className="l">{label}</div>
      </div>
    </div>
  );
}
