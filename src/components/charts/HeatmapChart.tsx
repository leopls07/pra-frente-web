import { fmtBRL } from '../../utils/format';

const DOW_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function mixColor(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 0xff, ag = (pa >> 8) & 0xff, ab = pa & 0xff;
  const br = (pb >> 16) & 0xff, bg = (pb >> 8) & 0xff, bb = pb & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

interface HeatmapChartProps {
  grid: number[][];
}

export function HeatmapChart({ grid }: HeatmapChartProps) {
  const max = Math.max(1, ...grid.flat());

  function cellColor(v: number): string {
    if (v <= 0) return '#F4F2EC';
    const t = Math.min(1, Math.pow(v / max, 0.6));
    return mixColor('#FFF8E1', '#1A6B3C', t);
  }

  return (
    <div>
      <div className="heatmap">
        {grid.map((row, dow) => (
          <div key={dow} style={{ display: 'contents' }}>
            <div className="heatmap-row-label">{DOW_LABELS[dow]}</div>
            {row.map((v, h) => (
              <div
                key={h}
                className="heatmap-cell"
                style={{ background: cellColor(v) }}
                title={`${DOW_LABELS[dow]} ${String(h).padStart(2, '0')}:00 — ${fmtBRL(v)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heatmap-col-labels">
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} className="heatmap-col-label">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 11, color: '#6B7280' }}>menos</span>
        <div style={{ display: 'flex', gap: 2 }}>
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
            <div key={t} style={{ width: 14, height: 12, borderRadius: 3, background: t === 0 ? '#F4F2EC' : mixColor('#FFF8E1', '#1A6B3C', t) }} />
          ))}
        </div>
        <span style={{ fontSize: 11, color: '#6B7280' }}>mais</span>
      </div>
    </div>
  );
}
