import { Icon } from './Icon';

interface DeltaBadgeProps {
  now: number;
  prev: number;
  inverse?: boolean;
}

function deltaPct(now: number, prev: number): number {
  if (!prev || prev === 0) return now > 0 ? 1 : 0;
  return (now - prev) / prev;
}

export function DeltaBadge({ now, prev, inverse = false }: DeltaBadgeProps) {
  const d = deltaPct(now, prev);
  const up = d > 0.005;
  const down = d < -0.005;
  const flat = !up && !down;
  const goodUp = inverse ? down : up;
  const cls = flat ? 'flat' : goodUp ? 'up' : 'down';
  return (
    <span className={`delta ${cls}`}>
      <Icon name={up ? 'arrowUp' : down ? 'arrowDown' : 'check'} size={11} />
      {Math.abs(d * 100).toFixed(0)}%
    </span>
  );
}

export { deltaPct };
