import { useState, useEffect, useRef } from 'react';
import { fmtBRL, fmtBRLShort } from '../../utils/format';

const COLORS = { primary: '#E4AF00', gain: '#1A6B3C', text: '#1F1F1F', text2: '#6B7280', text3: '#9CA3AF', border: '#E5E7EB' };

function niceCeil(v: number): number {
  if (v <= 0) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / pow;
  if (f <= 1) return pow;
  if (f <= 2) return 2 * pow;
  if (f <= 2.5) return 2.5 * pow;
  if (f <= 5) return 5 * pow;
  return 10 * pow;
}

interface BarDataPoint { label: string; value: number; }

interface BarChartWeekdayProps {
  data: BarDataPoint[];
  height?: number;
  color?: string;
  highlightIdx?: number | null;
}

export function BarChartWeekday({ data, height = 220, color = COLORS.primary, highlightIdx = null }: BarChartWeekdayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setW(Math.max(280, Math.floor(e.contentRect.width)));
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const padL = 40, padR = 10, padT = 12, padB = 26;
  const innerW = w - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(...data.map((d) => d.value), 1);
  const niceMax = niceCeil(max * 1.1);
  const bw = innerW / data.length;
  const barW = Math.min(36, bw * 0.6);

  return (
    <div ref={ref} className="chart-wrap" style={{ height }}>
      <svg width={w} height={height} onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3].map((i) => {
          const v = (niceMax * i) / 3;
          const yy = padT + innerH - (v / niceMax) * innerH;
          return (
            <g key={i}>
              <line x1={padL} x2={w - padR} y1={yy} y2={yy} stroke={COLORS.border} strokeDasharray={i ? '2 3' : ''} />
              <text x={padL - 6} y={yy + 4} fill={COLORS.text3} fontSize="10" textAnchor="end">{fmtBRLShort(v)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.value / niceMax) * innerH;
          const xx = padL + i * bw + (bw - barW) / 2;
          const yy = padT + innerH - h;
          const isHi = highlightIdx === i;
          const isHover = hover === i;
          const fill = isHi ? COLORS.gain : isHover ? COLORS.text : color;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={xx} y={yy} width={barW} height={h} fill={fill} rx="4">
                <title>{d.label}: {fmtBRL(d.value)}</title>
              </rect>
              <text x={xx + barW / 2} y={height - 8} fill={isHi ? COLORS.text : COLORS.text2} fontSize="11" fontWeight={isHi ? '700' : '500'} textAnchor="middle">{d.label}</text>
              {(isHover || isHi) && (
                <text x={xx + barW / 2} y={yy - 6} fill={COLORS.text} fontSize="11" fontWeight="700" textAnchor="middle">
                  {fmtBRLShort(d.value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
