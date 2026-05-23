/* charts.jsx — SVG chart components for Pra Frente dashboard */

const { useMemo, useState, useRef, useEffect } = React;

const COLORS = {
  primary: '#E4AF00',
  primarySoft: '#F0D070',
  primaryBg: '#FFF8E1',
  gain: '#1A6B3C',
  gainSoft: '#2E8B57',
  cost: '#C0392B',
  costSoft: '#E57373',
  text: '#1F1F1F',
  text2: '#6B7280',
  text3: '#9CA3AF',
  border: '#E5E7EB',
  pix: '#0F766E',
  dinheiro: '#1A6B3C',
  cartao: '#6D4FB0',
};

function fmtBRL(v) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function fmtBRLShort(v) {
  if (Math.abs(v) >= 1000) return 'R$ ' + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k';
  return 'R$ ' + Math.round(v);
}

/* ---------- Line + Area chart (earnings over time) ---------- */
function AreaLine({ data, height = 260, valueAccessor = (d) => d.value, labelAccessor = (d) => d.label, color = COLORS.primary, color2 = COLORS.gain, secondAccessor }) {
  const ref = useRef(null);
  const [w, setW] = useState(800);
  const [hover, setHover] = useState(null);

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

  const values = data.map(valueAccessor);
  const values2 = secondAccessor ? data.map(secondAccessor) : null;
  const maxAll = Math.max(...values, ...(values2 || [0]), 1);
  const niceMax = niceCeil(maxAll * 1.15);

  const x = (i) => padL + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const y = (v) => padT + innerH - (v / niceMax) * innerH;

  const linePath = values.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ');
  const areaPath = `${linePath} L ${x(values.length - 1)} ${padT + innerH} L ${x(0)} ${padT + innerH} Z`;
  const line2Path = values2 ? values2.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ') : '';

  const ySteps = 4;
  const ticks = Array.from({ length: ySteps + 1 }, (_, i) => (niceMax * i) / ySteps);

  const onMove = (e) => {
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
        {/* horizontal grid */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={COLORS.border} strokeWidth="1" strokeDasharray={i === 0 ? '' : '2 3'} />
            <text x={padL - 8} y={y(t) + 4} fill={COLORS.text3} fontSize="10" textAnchor="end">
              {fmtBRLShort(t)}
            </text>
          </g>
        ))}
        {/* area */}
        <path d={areaPath} fill="url(#areaGrad)" />
        {/* second line */}
        {line2Path && (
          <path d={line2Path} stroke={color2} strokeWidth="2" fill="none" strokeDasharray="4 3" strokeLinecap="round" />
        )}
        {/* main line */}
        <path d={linePath} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* dots */}
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 4.5 : 0} fill={color} stroke="#fff" strokeWidth="2" />
        ))}
        {/* x labels (sparse) */}
        {data.map((d, i) => {
          const step = Math.max(1, Math.floor(data.length / 8));
          if (i % step !== 0 && i !== data.length - 1) return null;
          return (
            <text key={i} x={x(i)} y={height - 8} fill={COLORS.text3} fontSize="10.5" textAnchor="middle">
              {labelAccessor(d)}
            </text>
          );
        })}
        {/* hover line */}
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke={COLORS.text2} strokeWidth="1" strokeDasharray="2 2" />
        )}
      </svg>
      {hover !== null && (
        <div
          className="chart-tip on"
          style={{ left: x(hover), top: y(values[hover]) }}
        >
          <span className="tip-l">{labelAccessor(data[hover])}</span>
          <span className="tip-v">{fmtBRL(values[hover])}</span>
          {values2 && (
            <div style={{ marginTop: 2, fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
              custo: <span style={{ color: '#fff' }}>{fmtBRL(values2[hover])}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function niceCeil(v) {
  if (v <= 0) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / pow;
  let nice;
  if (f <= 1) nice = 1;
  else if (f <= 2) nice = 2;
  else if (f <= 2.5) nice = 2.5;
  else if (f <= 5) nice = 5;
  else nice = 10;
  return nice * pow;
}

/* ---------- Bar chart (day of week) ---------- */
function BarChart({ data, height = 220, color = COLORS.primary, highlightIdx = null }) {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState(null);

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

  const ticks = 3;
  return (
    <div ref={ref} className="chart-wrap" style={{ height }}>
      <svg width={w} height={height} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const v = (niceMax * i) / ticks;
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
          const fill = isHi ? COLORS.gain : (isHover ? COLORS.text : color);
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={xx} y={yy} width={barW} height={h} fill={fill} rx="4">
                <title>{d.label}: {fmtBRL(d.value)}</title>
              </rect>
              <text x={xx + barW / 2} y={height - 8} fill={isHi ? COLORS.text : COLORS.text2} fontSize="11" fontWeight={isHi ? 700 : 500} textAnchor="middle">{d.label}</text>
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

/* ---------- Heatmap (hour x weekday) ---------- */
function Heatmap({ grid }) {
  // grid: 7 (dow) x 24 (hours) of values
  const max = Math.max(1, ...grid.flat());
  const dowLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  function cellColor(v) {
    if (v <= 0) return '#F4F2EC';
    const t = Math.min(1, Math.pow(v / max, 0.6));
    // interpolate from #FFF8E1 to #1A6B3C — but we want yellow→dark, do yellow→olive→dark
    // simple lerp in HSL space
    return mixColor('#FFF8E1', '#1A6B3C', t);
  }

  return (
    <div>
      <div className="heatmap">
        {grid.map((row, dow) => (
          <React.Fragment key={dow}>
            <div className="heatmap-row-label">{dowLabels[dow]}</div>
            {row.map((v, h) => (
              <div
                key={h}
                className="heatmap-cell"
                style={{ background: cellColor(v) }}
                title={`${dowLabels[dow]} ${String(h).padStart(2, '0')}:00 — ${fmtBRL(v)}`}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
      <div className="heatmap-col-labels">
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} className="heatmap-col-label">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 11, color: COLORS.text2 }}>menos</span>
        <div style={{ display: 'flex', gap: 2 }}>
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
            <div key={t} style={{ width: 14, height: 12, borderRadius: 3, background: t === 0 ? '#F4F2EC' : mixColor('#FFF8E1', '#1A6B3C', t) }} />
          ))}
        </div>
        <span style={{ fontSize: 11, color: COLORS.text2 }}>mais</span>
      </div>
    </div>
  );
}
function mixColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 0xff, ag = (pa >> 8) & 0xff, ab = pa & 0xff;
  const br = (pb >> 16) & 0xff, bg = (pb >> 8) & 0xff, bb = pb & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

/* ---------- Donut chart ---------- */
function Donut({ data, size = 150 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = size / 2 - 8;
  const cx = size / 2, cy = size / 2;
  const stroke = 22;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} stroke="#F4F2EC" strokeWidth={stroke} fill="none" />
      {data.map((d, i) => {
        const frac = total > 0 ? d.value / total : 0;
        const dash = 2 * Math.PI * r * frac;
        const gap = 2 * Math.PI * r - dash;
        const rot = (acc / total) * 360 - 90;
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
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fill={COLORS.text2}>Total</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="15" fontWeight="800" fill={COLORS.text}>
        {fmtBRLShort(total)}
      </text>
    </svg>
  );
}

/* ---------- Goal ring ---------- */
function GoalRing({ value, target, label = 'meta' }) {
  const size = 160;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const dash = c * pct;
  const reached = value >= target;
  const color = reached ? COLORS.gain : COLORS.primary;

  return (
    <div className="goal-ring">
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} stroke={COLORS.border} strokeWidth={stroke} fill="none" />
        <circle
          cx={size/2} cy={size/2} r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${size/2} ${size/2})`}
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

/* ---------- Stacked horizontal bar (cost ratio) ---------- */
function StackedRatio({ items, total }) {
  // items: [{ label, value, color }]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', height: 14, borderRadius: 8, overflow: 'hidden', background: '#F4F2EC' }}>
        {items.map((it, i) => {
          const w = total > 0 ? (it.value / total) * 100 : 0;
          return <div key={i} style={{ width: `${w}%`, background: it.color, transition: 'width 300ms ease' }} title={`${it.label}: ${fmtBRL(it.value)}`} />;
        })}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it, i) => {
          const pct = total > 0 ? (it.value / total) * 100 : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: it.color }} />
              <span style={{ flex: 1, color: '#374151' }}>{it.label}</span>
              <span className="num" style={{ fontWeight: 700 }}>{fmtBRL(it.value)}</span>
              <span className="num" style={{ color: '#9CA3AF', fontSize: 12, minWidth: 50, textAlign: 'right' }}>{pct.toFixed(1)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

window.PFCharts = { AreaLine, BarChart, Heatmap, Donut, GoalRing, StackedRatio, COLORS, fmtBRL, fmtBRLShort };
