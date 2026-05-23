import { fmtBRL, fmtBRLShort } from '../../utils/format';

interface DonutSlice { label: string; value: number; color: string; }

interface DonutChartProps { data: DonutSlice[]; size?: number; }

export function DonutChart({ data, size = 150 }: DonutChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = size / 2 - 8;
  const cx = size / 2, cy = size / 2;
  const stroke = 22;
  let acc = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }}>
      <circle cx={cx} cy={cy} r={r} stroke="#F4F2EC" strokeWidth={stroke} fill="none" />
      {data.map((d, i) => {
        const frac = total > 0 ? d.value / total : 0;
        const dash = 2 * Math.PI * r * frac;
        const gap = 2 * Math.PI * r - dash;
        const rot = (acc / (total || 1)) * 360 - 90;
        acc += d.value;
        return (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            stroke={d.color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${dash} ${gap}`}
            strokeLinecap="butt"
            transform={`rotate(${rot} ${cx} ${cy})`}
          >
            <title>{d.label}: {fmtBRL(d.value)}</title>
          </circle>
        );
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fill="#6B7280">Total</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="15" fontWeight="800" fill="#1F1F1F">
        {fmtBRLShort(total)}
      </text>
    </svg>
  );
}
