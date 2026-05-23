import { useState, useEffect, useRef } from 'react';
import { fmtBRL, fmtBRLShort } from '../../utils/format';

const COLORS = {
  primary: '#E4AF00',
  gain: '#1A6B3C',
  text2: '#6B7280',
  text3: '#9CA3AF',
  border: '#E5E7EB',
};

function niceCeil(v: number): number {
  if (v <= 0) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / pow;
  let nice: number;
  if (f <= 1) nice = 1;
  else if (f <= 2) nice = 2;
  else if (f <= 2.5) nice = 2.5;
  else if (f <= 5) nice = 5;
  else nice = 10;
  return nice * pow;
}

interface DataPoint {
  label: string;
  value: number;
  fuel?: number;
}

interface AreaLineChartProps {
  data: DataPoint[];
  height?: number;
  color?: string;
  color2?: string;
}

export function AreaLineChart({ data, height = 260, color = COLORS.primary, color2 = COLORS.gain }: AreaLineChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(800);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setW(Math.max(320, Math.floor(e.contentRect.width)));
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const padL = 44, padR = 14, padT = 14, padB = 28;
  const innerW = w - padL - padR;
  const innerH = height - padT - padB;

  const values = data.map((d) => d.value);
  const values2 = data.map((d) => d.fuel ?? 0);
  const maxAll = Math.max(...values, ...values2, 1);
  const niceMax = niceCeil(maxAll * 1.15);

  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const y = (v: number) => padT + innerH - (v / niceMax) * innerH;

  const linePath = values.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ');
  const areaPath = `${linePath} L ${x(values.length - 1)} ${padT + innerH} L ${x(0)} ${padT + innerH} Z`;
  const line2Path = values2.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ');

  const ySteps = 4;
  const ticks = Array.from({ length: ySteps + 1 }, (_, i) => (niceMax * i) / ySteps);

  const onMove = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const idx = Math.max(0, Math.min(data.length - 1, Math.round(((mx - padL) / innerW) * (data.length - 1))));
    setHover(idx);
  };

  return (
    <div ref={ref} className="chart-wrap" onMouseLeave={() => setHover(null)} onMouseMove={onMove} style={{ height }}>
      <svg width={w} height={height}>
        <defs>
          <linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={COLORS.border} strokeWidth="1" strokeDasharray={i === 0 ? '' : '2 3'} />
            <text x={padL - 8} y={y(t) + 4} fill={COLORS.text3} fontSize="10" textAnchor="end">{fmtBRLShort(t)}</text>
          </g>
        ))}
        <path d={areaPath} fill="url(#areaGrad)" />
        <path d={line2Path} stroke={color2} strokeWidth="2" fill="none" strokeDasharray="4 3" strokeLinecap="round" />
        <path d={linePath} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 4.5 : 0} fill={color} stroke="#fff" strokeWidth="2" />
        ))}
        {data.map((d, i) => {
          const step = Math.max(1, Math.floor(data.length / 8));
          if (i % step !== 0 && i !== data.length - 1) return null;
          return (
            <text key={i} x={x(i)} y={height - 8} fill={COLORS.text3} fontSize="10.5" textAnchor="middle">{d.label}</text>
          );
        })}
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke={COLORS.text2} strokeWidth="1" strokeDasharray="2 2" />
        )}
      </svg>
      {hover !== null && data[hover] && (
        <div
          className="chart-tip on"
          style={{ left: x(hover), top: y(values[hover]) }}
        >
          <span className="tip-l">{data[hover].label}</span>
          <span className="tip-v">{fmtBRL(values[hover])}</span>
          {(data[hover].fuel ?? 0) > 0 && (
            <div style={{ marginTop: 2, fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
              custo: <span style={{ color: '#fff' }}>{fmtBRL(data[hover].fuel ?? 0)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
