/* app.jsx — Pra Frente Web Dashboard, main app */

const { useMemo, useState, useEffect, useRef } = React;
const Icon = window.PFIcon;
const { AreaLine, BarChart, Heatmap, Donut, GoalRing, StackedRatio, COLORS, fmtBRL, fmtBRLShort } = window.PFCharts;

const DOW_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DOW_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const PERIODS = [
  { id: 'hoje',          label: 'Hoje',           short: 'Hoje' },
  { id: 'semana',        label: 'Esta semana',    short: 'Semana' },
  { id: 'semana_passada',label: 'Semana passada', short: 'Sem. passada' },
  { id: 'mes',           label: 'Este mês',       short: 'Mês' },
  { id: 'mes_passado',   label: 'Mês passado',    short: 'Mês passado' },
  { id: '90d',           label: 'Últimos 90 dias',short: '90 dias' },
];

function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function startOfWeek(d) { const x = startOfDay(d); const dow = x.getDay(); x.setDate(x.getDate() - dow); return x; } // Sun-start
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function sameDay(a, b) { return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate(); }

function periodRange(today, id) {
  const t = startOfDay(today);
  switch (id) {
    case 'hoje': return [t, addDays(t, 1)];
    case 'semana': return [startOfWeek(t), addDays(startOfWeek(t), 7)];
    case 'semana_passada': return [addDays(startOfWeek(t), -7), startOfWeek(t)];
    case 'mes': return [startOfMonth(t), addMonths(startOfMonth(t), 1)];
    case 'mes_passado': return [addMonths(startOfMonth(t), -1), startOfMonth(t)];
    case '90d': return [addDays(t, -89), addDays(t, 1)];
    default: return [t, addDays(t, 1)];
  }
}
function prevRange(today, id) {
  switch (id) {
    case 'hoje': { const [s, e] = periodRange(today, 'hoje'); return [addDays(s, -1), s]; }
    case 'semana': return periodRange(today, 'semana_passada');
    case 'semana_passada': { const [s] = periodRange(today, 'semana_passada'); return [addDays(s, -7), s]; }
    case 'mes': return periodRange(today, 'mes_passado');
    case 'mes_passado': { const [s] = periodRange(today, 'mes_passado'); return [addMonths(s, -1), s]; }
    case '90d': { const [s, e] = periodRange(today, '90d'); return [addDays(s, -90), s]; }
    default: { const [s, e] = periodRange(today, 'hoje'); return [addDays(s, -1), s]; }
  }
}

function aggregate(items, [s, e], valueOf = (x) => x.valor) {
  let total = 0; let n = 0;
  const inRange = [];
  for (const it of items) {
    const t = new Date(it.data);
    if (t >= s && t < e) { total += valueOf(it); n++; inRange.push(it); }
  }
  return { total, n, items: inRange };
}

function dailySeries(items, [s, e]) {
  const days = Math.round((e - s) / 86400000);
  const arr = Array.from({ length: days }, (_, i) => ({ date: addDays(s, i), value: 0, n: 0 }));
  for (const it of items) {
    const t = new Date(it.data);
    if (t >= s && t < e) {
      const i = Math.floor((t - s) / 86400000);
      if (arr[i]) { arr[i].value += it.valor; arr[i].n++; }
    }
  }
  return arr;
}

function deltaPct(now, prev) {
  if (!prev || prev === 0) return now > 0 ? 1 : 0;
  return (now - prev) / prev;
}

function DeltaBadge({ now, prev, inverse = false }) {
  const d = deltaPct(now, prev);
  const up = d > 0.005;
  const down = d < -0.005;
  const flat = !up && !down;
  // For "cost" metrics, up is bad (inverse=true)
  const goodUp = inverse ? down : up;
  const cls = flat ? 'flat' : (goodUp ? 'up' : 'down');
  return (
    <span className={`delta ${cls}`}>
      <Icon name={up ? 'arrowUp' : (down ? 'arrowDown' : 'check')} size={11} />
      {Math.abs(d * 100).toFixed(0)}%
    </span>
  );
}

/* ===================== App ===================== */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "density": "comfortable",
  "showPercentDelta": true,
  "weekStart": "domingo",
  "highlightBest": true
}/*EDITMODE-END*/;

function App() {
  const data = window.PF_DATA;
  const [period, setPeriod] = useState('mes');
  const [section, setSection] = useState('dashboard');
  const [tweaks, setTweak] = window.useTweaks ? window.useTweaks(TWEAK_DEFAULTS) : [TWEAK_DEFAULTS, () => {}];

  const today = data.today;
  const [s, e] = useMemo(() => periodRange(today, period), [today, period]);
  const [ps, pe] = useMemo(() => prevRange(today, period), [today, period]);

  const cur = useMemo(() => aggregate(data.corridas, [s, e]), [data.corridas, s, e]);
  const curFuel = useMemo(() => aggregate(data.abastecimentos, [s, e]), [data.abastecimentos, s, e]);
  const prev = useMemo(() => aggregate(data.corridas, [ps, pe]), [data.corridas, ps, pe]);
  const prevFuel = useMemo(() => aggregate(data.abastecimentos, [ps, pe]), [data.abastecimentos, ps, pe]);

  const lucro = cur.total - curFuel.total;
  const lucroPrev = prev.total - prevFuel.total;
  const fuelPct = cur.total > 0 ? (curFuel.total / cur.total) : 0;
  const mediaCorrida = cur.n > 0 ? cur.total / cur.n : 0;
  const mediaPrev = prev.n > 0 ? prev.total / prev.n : 0;

  // Daily series for area chart
  const series = useMemo(() => dailySeries(data.corridas, [s, e]), [data.corridas, s, e]);
  const seriesFuel = useMemo(() => dailySeries(data.abastecimentos, [s, e]), [data.abastecimentos, s, e]);

  // Day of week breakdown (avg per occurrence of that DOW within period)
  const byDow = useMemo(() => {
    const sums = [0,0,0,0,0,0,0]; const counts = [0,0,0,0,0,0,0]; const days = [0,0,0,0,0,0,0];
    // Count number of days of each weekday in period
    for (let i = 0; i < series.length; i++) days[series[i].date.getDay()]++;
    for (const c of cur.items) { sums[c.dow] += c.valor; counts[c.dow]++; }
    return sums.map((sum, i) => ({
      label: DOW_SHORT[i],
      full: DOW_LABELS[i],
      value: days[i] > 0 ? sum / days[i] : 0,
      total: sum,
      count: counts[i],
      days: days[i],
    }));
  }, [cur.items, series]);

  // Best day of week
  const bestDow = useMemo(() => {
    const ranked = byDow.map((d, i) => ({ ...d, idx: i })).sort((a, b) => b.value - a.value);
    return ranked[0];
  }, [byDow]);

  // Hour x weekday heatmap (sum of ganhos)
  const heat = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (const c of cur.items) g[c.dow][c.hour] += c.valor;
    return g;
  }, [cur.items]);

  // Best hour window (rolling 3h)
  const bestHourWindow = useMemo(() => {
    const totals = Array(24).fill(0);
    for (const c of cur.items) totals[c.hour] += c.valor;
    let best = 0, bestStart = 0;
    for (let h = 0; h < 24; h++) {
      const sum = totals[h] + totals[(h+1)%24] + totals[(h+2)%24];
      if (sum > best) { best = sum; bestStart = h; }
    }
    return { start: bestStart, end: (bestStart + 3) % 24, total: best };
  }, [cur.items]);

  // Payment breakdown
  const byPag = useMemo(() => {
    const m = { pix: 0, dinheiro: 0, cartao: 0 };
    for (const c of cur.items) m[c.formaPagamento] += c.valor;
    return [
      { label: 'Pix', value: m.pix, color: COLORS.pix, key: 'pix' },
      { label: 'Dinheiro', value: m.dinheiro, color: COLORS.dinheiro, key: 'dinheiro' },
      { label: 'Cartão', value: m.cartao, color: COLORS.cartao, key: 'cartao' },
    ];
  }, [cur.items]);

  // Goal progress for the period
  const goalTarget = useMemo(() => {
    if (period === 'hoje') return data.meta.metaDiaria;
    if (period === 'semana' || period === 'semana_passada') return data.meta.metaSemanal;
    if (period === 'mes' || period === 'mes_passado') return data.meta.metaMensal;
    return data.meta.metaMensal * 3;
  }, [period, data.meta]);

  const labelFor = (d) => {
    if (period === 'hoje') return `${d.date.getHours()}h`;
    return `${d.date.getDate()}/${d.date.getMonth() + 1}`;
  };

  // Recent corridas (top 7)
  const recent = data.corridas.slice(0, 7);

  // Daily insight: number of days that hit goal
  const daysHit = series.filter(d => d.value >= data.meta.metaDiaria).length;
  const workingDays = series.filter(d => d.n > 0).length;

  const currentLabel = PERIODS.find(p => p.id === period).label;

  return (
    <div className="app">
      <Sidebar section={section} setSection={setSection} user={data.user} />
      <main className="main">
        {section !== 'dashboard' && (
          <SectionView
            section={section}
            data={data}
            period={period}
            setPeriod={setPeriod}
            today={today}
            tweaks={tweaks}
            setTweak={setTweak}
            renderTweaks={() => renderTweaksPanel(tweaks, setTweak)}
          />
        )}
        {section === 'dashboard' && (<>
        <header className="page-head">
          <div className="greet">
            <h1>Olá, {data.user.name.split(' ')[0]} 👋</h1>
            <p>Aqui está como sua semana está indo · {fmtDateLong(today)}</p>
          </div>
          <div className="head-actions">
            <button className="btn btn-ghost"><Icon name="bell" size={16} />Avisos</button>
            <button className="btn"><Icon name="download" size={15} />Exportar</button>
            <button className="btn btn-primary"><Icon name="plus" size={15} />Nova corrida</button>
          </div>
        </header>

        {/* Period filter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div className="period-bar">
            {PERIODS.map(p => (
              <button key={p.id} className={period === p.id ? 'active' : ''} onClick={() => setPeriod(p.id)}>
                {p.short}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="calendar" size={14} />
            {fmtRange(s, e)}
            <span style={{ color: 'var(--text-3)' }}>·  vs.  {fmtRange(ps, pe)}</span>
          </div>
        </div>

        {/* KPI row */}
        <div className="kpi-grid">
          <Kpi
            label="Ganho bruto"
            value={fmtBRL(cur.total)}
            icon="wallet" tone="primary"
            footer={<>
              <DeltaBadge now={cur.total} prev={prev.total} />
              <span>vs. {fmtBRLShort(prev.total)}</span>
            </>}
          />
          <Kpi
            label="Lucro líquido"
            value={fmtBRL(lucro)} tone="gain"
            icon="trend"
            valueColor="gain"
            footer={<>
              <DeltaBadge now={lucro} prev={lucroPrev} />
              <span>{cur.n} corridas</span>
            </>}
          />
          <Kpi
            label="Combustível"
            value={fmtBRL(curFuel.total)} tone="cost"
            icon="fuel"
            valueColor="cost"
            footer={<>
              <DeltaBadge now={curFuel.total} prev={prevFuel.total} inverse />
              <span>{(fuelPct*100).toFixed(1)}% do bruto</span>
            </>}
          />
          <Kpi
            label="Média por corrida"
            value={fmtBRL(mediaCorrida)}
            icon="route"
            footer={<>
              <DeltaBadge now={mediaCorrida} prev={mediaPrev} />
              <span>melhor: {fmtBRLShort(Math.max(...cur.items.map(c=>c.valor), 0))}</span>
            </>}
          />
        </div>

        {/* Earnings + meta */}
        <div className="grid-3-2">
          <div className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">Ganhos · {currentLabel}</h3>
                <p className="card-sub">Bruto diário, com gasto de combustível sobreposto</p>
              </div>
              <div className="legend">
                <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.primary }} />Bruto</span>
                <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.gain }} />Combustível</span>
              </div>
            </div>
            <AreaLine
              data={series.map((d, i) => ({ ...d, label: labelFor(d), value: d.value, fuel: seriesFuel[i]?.value || 0 }))}
              valueAccessor={(d) => d.value}
              secondAccessor={(d) => d.fuel}
              labelAccessor={(d) => d.label}
              height={260}
              color={COLORS.primary}
              color2={COLORS.gain}
            />
          </div>
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Meta {labelGoalSpan(period)}</h3>
              <span className="pill" style={{ background: cur.total >= goalTarget ? 'var(--gain-bg)' : 'var(--primary-bg)', color: cur.total >= goalTarget ? 'var(--gain)' : '#A37D00' }}>
                {cur.total >= goalTarget ? 'Atingida' : 'Em andamento'}
              </span>
            </div>
            <GoalRing value={cur.total} target={goalTarget} label={shortGoalLabel(period)} />
            <div className="goal-meta">
              <strong className="num">{fmtBRL(cur.total)}</strong> de <span className="num">{fmtBRL(goalTarget)}</span>
              <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-3)' }}>
                {cur.total >= goalTarget
                  ? `Superou em ${fmtBRL(cur.total - goalTarget)}`
                  : `Faltam ${fmtBRL(goalTarget - cur.total)}`}
              </div>
            </div>
            {period !== 'hoje' && (
              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Dias com meta batida</span>
                  <span className="num" style={{ fontSize: 15, fontWeight: 800 }}>{daysHit}<span style={{ color: 'var(--text-3)', fontWeight: 600 }}> / {workingDays}</span></span>
                </div>
                <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${workingDays ? (daysHit/workingDays)*100 : 0}%`, height: '100%', background: COLORS.gain, borderRadius: 3, transition: 'width 400ms ease' }} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Best day + best hours heatmap */}
        <div className="grid-3-2">
          <div className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">Quando você ganha mais</h3>
                <p className="card-sub">Heatmap de ganhos por dia da semana × hora</p>
              </div>
              <span className="pill" style={{ background: 'var(--gain-bg)', color: 'var(--gain)' }}>
                <Icon name="spark" size={11} /> {String(bestHourWindow.start).padStart(2,'0')}–{String(bestHourWindow.end).padStart(2,'0')}h
              </span>
            </div>
            <Heatmap grid={heat} />
          </div>
          <div className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">Média por dia da semana</h3>
                <p className="card-sub">Quanto você ganha em média num {bestDow.full.toLowerCase()}</p>
              </div>
            </div>
            <BarChart data={byDow} highlightIdx={tweaks.highlightBest ? bestDow.idx : null} color={COLORS.primary} />
          </div>
        </div>

        {/* Insights + payments + cost ratio */}
        <div className="grid-3">
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Insights</h3>
              <Icon name="spark" size={16} color="var(--text-3)" />
            </div>
            <div>
              <Insight
                icon="spark" tone="primary"
                title={`Seu melhor dia é ${bestDow.full.toLowerCase()}`}
                text={<>Em média <strong>{fmtBRL(bestDow.value)}</strong> de bruto — <strong>{((bestDow.value / (byDow.reduce((s,d)=>s+d.value,0)/7) - 1)*100).toFixed(0)}%</strong> acima da média semanal.</>}
              />
              <Insight
                icon="clock" tone="gain"
                title={`Pico entre ${String(bestHourWindow.start).padStart(2,'0')}h e ${String(bestHourWindow.end).padStart(2,'0')}h`}
                text={<>A janela de 3 horas concentrou <strong>{fmtBRL(bestHourWindow.total)}</strong> no período. Vale a pena estar na rua.</>}
              />
              <Insight
                icon={fuelPct > 0.25 ? 'trendDown' : 'check'}
                tone={fuelPct > 0.25 ? 'cost' : 'gain'}
                title={`Combustível: ${(fuelPct*100).toFixed(1)}% do bruto`}
                text={fuelPct > 0.25
                  ? <>Está acima do saudável (ideal ≤ 25%). Considere rotas mais curtas ou abastecer no posto X.</>
                  : <>Dentro do saudável (≤ 25%). Continue assim.</>
                }
              />
              <Insight
                icon="trend"
                tone={deltaPct(lucro, lucroPrev) >= 0 ? 'gain' : 'cost'}
                title={`Lucro ${deltaPct(lucro, lucroPrev) >= 0 ? 'subiu' : 'caiu'} ${Math.abs(deltaPct(lucro, lucroPrev)*100).toFixed(0)}% vs. período anterior`}
                text={<>De <strong className="num">{fmtBRL(lucroPrev)}</strong> para <strong className="num">{fmtBRL(lucro)}</strong>.</>}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Formas de pagamento</h3>
              <Icon name="card" size={16} color="var(--text-3)" />
            </div>
            <div className="donut-row">
              <Donut data={byPag} size={160} />
              <div className="donut-legend">
                {byPag.map((p) => {
                  const total = byPag.reduce((s,d)=>s+d.value,0);
                  const pct = total ? (p.value/total)*100 : 0;
                  return (
                    <div key={p.key} className="donut-leg-row">
                      <span className="swatch" style={{ background: p.color }} />
                      <span className="donut-leg-label">{p.label}</span>
                      <span className="donut-leg-value num">{fmtBRLShort(p.value)}</span>
                      <span className="donut-leg-pct num">{pct.toFixed(0)}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ marginTop: 14, padding: '12px 14px', background: 'var(--bg-2)', borderRadius: 10, fontSize: 12.5, color: 'var(--text-2)' }}>
              <strong style={{ color: 'var(--text)' }}>{byPag.slice().sort((a,b)=>b.value-a.value)[0].label}</strong> {' '}
              é o pagamento dominante neste período.
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Onde vai o dinheiro</h3>
              <span className="num" style={{ fontSize: 12, color: 'var(--text-2)' }}>{fmtBRL(cur.total)}</span>
            </div>
            <StackedRatio
              items={[
                { label: 'Lucro líquido', value: Math.max(0, lucro), color: COLORS.gain },
                { label: 'Combustível', value: curFuel.total, color: COLORS.cost },
              ]}
              total={cur.total}
            />
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Projeção</div>
              <Projection cur={cur.total} period={period} today={today} range={[s, e]} />
            </div>
          </div>
        </div>

        {/* Recent rides */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="card-head" style={{ padding: '18px 20px 12px' }}>
            <div>
              <h3 className="card-title">Corridas recentes</h3>
              <p className="card-sub">Últimos {recent.length} registros</p>
            </div>
            <button className="btn btn-ghost" style={{ color: 'var(--primary)' }}>Ver todas <Icon name="arrowUp" size={12} /></button>
          </div>
          <table className="trips">
            <thead>
              <tr>
                <th>Data</th>
                <th>Dia</th>
                <th>Horário</th>
                <th>Pagamento</th>
                <th style={{ textAlign: 'right' }}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((c) => {
                const d = new Date(c.data);
                return (
                  <tr key={c.id}>
                    <td className="num">{String(d.getDate()).padStart(2,'0')}/{String(d.getMonth()+1).padStart(2,'0')}</td>
                    <td>{DOW_LABELS[d.getDay()]}</td>
                    <td className="num">{String(d.getHours()).padStart(2,'0')}:{String(d.getMinutes()).padStart(2,'0')}</td>
                    <td><span className={`pill ${c.formaPagamento}`}>{capitalize(c.formaPagamento)}</span></td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{fmtBRL(c.valor)}</td>
                  </tr>
                );
              })}
              {recent.length === 0 && (
                <tr><td colSpan={5} className="empty-row">Sem corridas recentes</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <footer style={{ marginTop: 28, textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
          Pra Frente · dashboard web · dados demonstrativos
        </footer>
        </>)}
      </main>

      {window.TweaksPanel && (
        <window.TweaksPanel title="Tweaks">
          <window.TweakSection label="Visual">
            <window.TweakRadio label="Densidade" value={tweaks.density} options={[{value:'comfortable',label:'Confortável'},{value:'compact',label:'Compacto'}]} onChange={(v) => setTweak('density', v)} />
            <window.TweakToggle label="Destacar melhor dia" value={tweaks.highlightBest} onChange={(v) => setTweak('highlightBest', v)} />
            <window.TweakToggle label="Mostrar variação %" value={tweaks.showPercentDelta} onChange={(v) => setTweak('showPercentDelta', v)} />
          </window.TweakSection>
          <window.TweakSection label="Período">
            <window.TweakRadio label="Início da semana" value={tweaks.weekStart} options={[{value:'domingo',label:'Domingo'},{value:'segunda',label:'Segunda'}]} onChange={(v) => setTweak('weekStart', v)} />
          </window.TweakSection>
        </window.TweaksPanel>
      )}

      {/* Density override */}
      <style>{`
        ${tweaks.density === 'compact' ? `
          :root { --gap: 12px; }
          .card { padding: 14px; }
          .kpi { padding: 12px 14px; }
          .kpi-value { font-size: 22px; }
          .main { padding: 14px 20px 40px; }
        ` : ''}
      `}</style>
    </div>
  );
}

/* ---------- Subcomponents ---------- */

function Sidebar({ section, setSection, user }) {
  const items = [
    { id: 'dashboard', icon: 'home', label: 'Dashboard' },
    { id: 'corridas', icon: 'car', label: 'Corridas' },
    { id: 'abastecimento', icon: 'fuel', label: 'Abastecimento' },
    { id: 'relatorios', icon: 'stats', label: 'Relatórios' },
    { id: 'metas', icon: 'target', label: 'Metas' },
  ];
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="assets/logo_prafrente_preto.png" alt="Pra Frente" />
        <div className="brand-name">PRA<span>FRENTE</span></div>
      </div>
      <div className="nav-group-label">Painel</div>
      <nav className="nav">
        {items.map((it) => (
          <button
            key={it.id}
            className={`nav-item ${section === it.id ? 'active' : ''}`}
            onClick={() => setSection(it.id)}
          >
            <span className="nav-icon"><Icon name={it.icon} size={17} /></span>
            {it.label}
          </button>
        ))}
      </nav>
      <div className="nav-group-label">Conta</div>
      <nav className="nav">
        <button className="nav-item"><span className="nav-icon"><Icon name="settings" size={17} /></span>Configurações</button>
      </nav>
      <div className="user-card">
        <div className="user-avatar">{user.name.split(' ').map(p => p[0]).slice(0,2).join('')}</div>
        <div style={{ overflow: 'hidden' }}>
          <div className="user-name">{user.name}</div>
          <div className="user-mail" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div>
        </div>
      </div>
    </aside>
  );
}

function Kpi({ label, value, icon, tone = 'default', footer, valueColor }) {
  return (
    <div className="kpi">
      <div className="kpi-head">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-icon ${tone}`}><Icon name={icon} size={16} /></div>
      </div>
      <div className={`kpi-value num ${valueColor || ''}`}>{value}</div>
      <div className="kpi-foot">{footer}</div>
    </div>
  );
}

function Insight({ icon, tone, title, text }) {
  return (
    <div className="insight">
      <div className={`insight-icon ${tone}`}><Icon name={icon} size={16} /></div>
      <div>
        <div className="insight-title">{title}</div>
        <div className="insight-text">{text}</div>
      </div>
    </div>
  );
}

function Projection({ cur, period, today, range }) {
  // Project to end of period based on current pace
  const [s, e] = range;
  const now = today.getTime();
  const elapsed = Math.max(1, Math.min(e - s, now - s));
  const total = e - s;
  const projected = (cur / elapsed) * total;
  const pctElapsed = (elapsed / total) * 100;
  if (period === 'hoje') {
    const remaining = 24*3600*1000 - (now - s);
    if (remaining < 0) {
      return <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Dia encerrado · total <strong className="num" style={{ color: 'var(--text)' }}>{fmtBRL(cur)}</strong></div>;
    }
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
          <span style={{ color: 'var(--text-2)' }}>Ritmo até fim do dia</span>
          <strong className="num">{fmtBRL(projected)}</strong>
        </div>
        <div style={{ height: 4, background: 'var(--border)', borderRadius: 3 }}>
          <div style={{ width: `${pctElapsed}%`, height: '100%', background: COLORS.primary, borderRadius: 3 }} />
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{pctElapsed.toFixed(0)}% do dia decorrido</div>
      </div>
    );
  }
  if (period === 'semana_passada' || period === 'mes_passado') {
    return <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Período encerrado · total <strong className="num" style={{ color: 'var(--text)' }}>{fmtBRL(cur)}</strong></div>;
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
        <span style={{ color: 'var(--text-2)' }}>Ritmo projetado</span>
        <strong className="num">{fmtBRL(projected)}</strong>
      </div>
      <div style={{ height: 4, background: 'var(--border)', borderRadius: 3 }}>
        <div style={{ width: `${pctElapsed}%`, height: '100%', background: COLORS.primary, borderRadius: 3 }} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{pctElapsed.toFixed(0)}% do período decorrido</div>
    </div>
  );
}

/* ---------- Helpers ---------- */
function fmtDateLong(d) {
  return `${DOW_LABELS[d.getDay()]}, ${d.getDate()} de ${['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][d.getMonth()]}`;
}
function fmtRange(s, e) {
  const last = new Date(e.getTime() - 1);
  if (sameDay(s, last)) return `${s.getDate()} de ${MONTH_SHORT[s.getMonth()]}`;
  if (s.getMonth() === last.getMonth() && s.getFullYear() === last.getFullYear()) {
    return `${s.getDate()}–${last.getDate()} ${MONTH_SHORT[s.getMonth()]}`;
  }
  return `${s.getDate()} ${MONTH_SHORT[s.getMonth()]} – ${last.getDate()} ${MONTH_SHORT[last.getMonth()]}`;
}
function labelGoalSpan(period) {
  if (period === 'hoje') return 'do dia';
  if (period === 'semana' || period === 'semana_passada') return 'da semana';
  if (period === 'mes' || period === 'mes_passado') return 'do mês';
  return 'do período';
}
function shortGoalLabel(period) {
  if (period === 'hoje') return 'da meta diária';
  if (period === 'semana' || period === 'semana_passada') return 'da meta semanal';
  if (period === 'mes' || period === 'mes_passado') return 'da meta mensal';
  return 'da meta';
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* ===================== Other sections ===================== */

function renderTweaksPanel(tweaks, setTweak) {
  if (!window.TweaksPanel) return null;
  return (
    <window.TweaksPanel title="Tweaks">
      <window.TweakSection label="Visual">
        <window.TweakRadio label="Densidade" value={tweaks.density} options={[{value:'comfortable',label:'Confortável'},{value:'compact',label:'Compacto'}]} onChange={(v) => setTweak('density', v)} />
        <window.TweakToggle label="Destacar melhor dia" value={tweaks.highlightBest} onChange={(v) => setTweak('highlightBest', v)} />
      </window.TweakSection>
    </window.TweaksPanel>
  );
}

function SectionView({ section, data, period, setPeriod, today }) {
  const titles = {
    corridas: { t: 'Corridas', s: 'Histórico completo de corridas' },
    abastecimento: { t: 'Abastecimento', s: 'Registros de combustível' },
    relatorios: { t: 'Relatórios', s: 'Relatórios detalhados por período' },
    metas: { t: 'Metas', s: 'Defina e acompanhe seus objetivos' },
  };
  const meta = titles[section] || { t: 'Em breve', s: '' };
  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>{meta.t}</h1>
          <p>{meta.s}</p>
        </div>
        <div className="head-actions">
          {section === 'corridas' && <button className="btn btn-primary"><Icon name="plus" size={15} />Nova corrida</button>}
          {section === 'abastecimento' && <button className="btn btn-primary"><Icon name="plus" size={15} />Novo abastecimento</button>}
          {section === 'metas' && <button className="btn btn-primary"><Icon name="check" size={15} />Salvar metas</button>}
          {section === 'relatorios' && <button className="btn"><Icon name="share" size={15} />Compartilhar</button>}
        </div>
      </header>
      {section === 'corridas' && <CorridasPage data={data} />}
      {section === 'abastecimento' && <AbastecimentoPage data={data} />}
      {section === 'metas' && <MetasPage data={data} today={today} />}
      {section === 'relatorios' && <RelatoriosPage data={data} today={today} period={period} setPeriod={setPeriod} />}
    </>
  );
}

/* --- Corridas page --- */
function CorridasPage({ data }) {
  const [filterPag, setFilterPag] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 20;

  const filtered = useMemo(() => {
    return data.corridas.filter(c => {
      if (filterPag !== 'all' && c.formaPagamento !== filterPag) return false;
      if (search) {
        const d = new Date(c.data);
        const str = `${d.getDate()}/${d.getMonth()+1} ${DOW_LABELS[d.getDay()]} ${c.valor}`;
        if (!str.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [data.corridas, filterPag, search]);

  const total = filtered.reduce((s, c) => s + c.valor, 0);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const items = filtered.slice((page-1)*perPage, page*perPage);

  return (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <Kpi label="Corridas filtradas" value={String(filtered.length)} icon="list" tone="primary" footer={<span>de {data.corridas.length} no total</span>} />
        <Kpi label="Soma" value={fmtBRL(total)} valueColor="gain" icon="wallet" tone="gain" footer={<span>período completo (90d)</span>} />
        <Kpi label="Média" value={fmtBRL(filtered.length ? total/filtered.length : 0)} icon="route" footer={<span>por corrida</span>} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
          <div className="period-bar">
            {[
              {id:'all',label:'Todas'},{id:'pix',label:'Pix'},{id:'dinheiro',label:'Dinheiro'},{id:'cartao',label:'Cartão'},
            ].map(o => (
              <button key={o.id} className={filterPag===o.id?'active':''} onClick={() => { setFilterPag(o.id); setPage(1); }}>{o.label}</button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Buscar por data ou valor…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ flex: 1, minWidth: 200, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', background: '#FFF' }}
            onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
          />
        </div>
        <table className="trips">
          <thead>
            <tr>
              <th>Data</th>
              <th>Dia</th>
              <th>Horário</th>
              <th>Pagamento</th>
              <th style={{ textAlign: 'right' }}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {items.map(c => {
              const d = new Date(c.data);
              return (
                <tr key={c.id}>
                  <td className="num">{String(d.getDate()).padStart(2,'0')}/{String(d.getMonth()+1).padStart(2,'0')}</td>
                  <td>{DOW_LABELS[d.getDay()]}</td>
                  <td className="num">{String(d.getHours()).padStart(2,'0')}:{String(d.getMinutes()).padStart(2,'0')}</td>
                  <td><span className={`pill ${c.formaPagamento}`}>{capitalize(c.formaPagamento)}</span></td>
                  <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{fmtBRL(c.valor)}</td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr><td colSpan={5} className="empty-row">Nenhuma corrida encontrada</td></tr>
            )}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Página {page} de {totalPages} · {filtered.length} corridas</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" disabled={page<=1} onClick={() => setPage(p=>Math.max(1,p-1))} style={{ opacity: page<=1?0.4:1 }}>‹ Anterior</button>
              <button className="btn" disabled={page>=totalPages} onClick={() => setPage(p=>Math.min(totalPages,p+1))} style={{ opacity: page>=totalPages?0.4:1 }}>Próxima ›</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* --- Abastecimento page --- */
function AbastecimentoPage({ data }) {
  const items = data.abastecimentos;
  const total = items.reduce((s,a)=>s+a.valor,0);
  const gasolina = items.filter(a=>a.tipoCombustivel==='gasolina');
  const etanol = items.filter(a=>a.tipoCombustivel==='etanol');

  const last30 = useMemo(() => {
    // Group by month for the last 6 months
    const months = {};
    items.forEach(a => {
      const d = new Date(a.data);
      const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      months[k] = (months[k] || 0) + a.valor;
    });
    const sorted = Object.entries(months).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
    return sorted.map(([k,v]) => {
      const [y, m] = k.split('-');
      return { label: MONTH_SHORT[parseInt(m)-1], value: v };
    });
  }, [items]);

  return (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <Kpi label="Total abastecido" value={fmtBRL(total)} valueColor="cost" icon="fuel" tone="cost" footer={<span>{items.length} registros (90d)</span>} />
        <Kpi label="Gasolina" value={fmtBRL(gasolina.reduce((s,a)=>s+a.valor,0))} icon="fuel" footer={<span>{gasolina.length} abastecimentos</span>} />
        <Kpi label="Etanol" value={fmtBRL(etanol.reduce((s,a)=>s+a.valor,0))} icon="fuel" footer={<span>{etanol.length} abastecimentos</span>} />
      </div>

      <div className="grid-3-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Gasto mensal com combustível</h3>
              <p className="card-sub">Últimos meses</p>
            </div>
          </div>
          <BarChart data={last30} color={COLORS.cost} />
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Distribuição</h3>
          </div>
          <Donut
            data={[
              { label: 'Gasolina', value: gasolina.reduce((s,a)=>s+a.valor,0), color: COLORS.cost },
              { label: 'Etanol', value: etanol.reduce((s,a)=>s+a.valor,0), color: COLORS.primary },
            ]}
            size={160}
          />
          <div className="donut-legend" style={{ marginTop: 14 }}>
            <div className="donut-leg-row">
              <span className="swatch" style={{ background: COLORS.cost }} />
              <span className="donut-leg-label">Gasolina</span>
              <span className="donut-leg-value num">{fmtBRLShort(gasolina.reduce((s,a)=>s+a.valor,0))}</span>
            </div>
            <div className="donut-leg-row">
              <span className="swatch" style={{ background: COLORS.primary }} />
              <span className="donut-leg-label">Etanol</span>
              <span className="donut-leg-value num">{fmtBRLShort(etanol.reduce((s,a)=>s+a.valor,0))}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-head" style={{ padding: '18px 20px 12px' }}>
          <div>
            <h3 className="card-title">Histórico de abastecimentos</h3>
            <p className="card-sub">{items.length} registros</p>
          </div>
        </div>
        <table className="trips">
          <thead>
            <tr>
              <th>Data</th>
              <th>Dia</th>
              <th>Horário</th>
              <th>Tipo</th>
              <th style={{ textAlign: 'right' }}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {items.slice(0, 12).map(a => {
              const d = new Date(a.data);
              return (
                <tr key={a.id}>
                  <td className="num">{String(d.getDate()).padStart(2,'0')}/{String(d.getMonth()+1).padStart(2,'0')}</td>
                  <td>{DOW_LABELS[d.getDay()]}</td>
                  <td className="num">{String(d.getHours()).padStart(2,'0')}:{String(d.getMinutes()).padStart(2,'0')}</td>
                  <td><span className={`pill combust`}>{capitalize(a.tipoCombustivel)}</span></td>
                  <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--cost)' }}>{fmtBRL(a.valor)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* --- Metas page --- */
function MetasPage({ data, today }) {
  const [diaria, setDiaria] = useState(data.meta.metaDiaria);
  const [dias, setDias] = useState(data.meta.diasTrabalhoSemana);
  const semanal = diaria * dias;
  const mensal = diaria * Math.round(dias * 4.33);

  // Calculate current pace
  const [s, e] = periodRange(today, 'mes');
  const cur = aggregate(data.corridas, [s, e]);
  const series = dailySeries(data.corridas, [s, e]);
  const daysHit = series.filter(d => d.value >= diaria).length;
  const workingDays = series.filter(d => d.n > 0).length;

  return (
    <>
      <div className="grid-1-1">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Definir metas</h3>
              <p className="card-sub">A meta semanal e mensal são calculadas a partir da meta diária</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <FormRow label="Meta diária" hint="Quanto você quer ganhar de bruto por dia trabalhado">
              <CurrencyInput value={diaria} onChange={setDiaria} />
            </FormRow>

            <FormRow label="Dias trabalhados na semana" hint="Quantos dias por semana você roda">
              <div style={{ display: 'flex', gap: 6 }}>
                {[3,4,5,6,7].map(n => (
                  <button
                    key={n}
                    onClick={() => setDias(n)}
                    style={{
                      width: 42, height: 42, borderRadius: 10,
                      border: dias === n ? '2px solid var(--primary)' : '1px solid var(--border)',
                      background: dias === n ? 'var(--primary-bg)' : '#FFF',
                      fontWeight: 700, fontSize: 14,
                      color: dias === n ? 'var(--text)' : 'var(--text-2)',
                      cursor: 'pointer',
                    }}
                  >{n}</button>
                ))}
              </div>
            </FormRow>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 6 }}>
              <div style={{ padding: 14, background: 'var(--bg-2)', borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Meta semanal</div>
                <div className="num" style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{fmtBRL(semanal)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{fmtBRL(diaria)} × {dias} dias</div>
              </div>
              <div style={{ padding: 14, background: 'var(--bg-2)', borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Meta mensal</div>
                <div className="num" style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{fmtBRL(mensal)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>aprox. {Math.round(dias * 4.33)} dias</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Como você está indo</h3>
          </div>
          <GoalRing value={cur.total} target={mensal} label="da meta mensal" />
          <div className="goal-meta">
            <strong className="num">{fmtBRL(cur.total)}</strong> de <span className="num">{fmtBRL(mensal)}</span>
          </div>
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Dias com meta batida</span>
              <span className="num" style={{ fontSize: 15, fontWeight: 800 }}>{daysHit}<span style={{ color: 'var(--text-3)', fontWeight: 600 }}> / {workingDays}</span></span>
            </div>
            <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${workingDays ? (daysHit/workingDays)*100 : 0}%`, height: '100%', background: COLORS.gain, borderRadius: 3 }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8 }}>
              No mês atual · {workingDays} dias trabalhados
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function FormRow({ label, hint, children }) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--label)', display: 'block', marginBottom: 4 }}>{label}</label>
      {hint && <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>{hint}</div>}
      {children}
    </div>
  );
}
function CurrencyInput({ value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 10, padding: '0 12px', background: '#FFF', maxWidth: 220 }}>
      <span style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 14, marginRight: 6 }}>R$</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        style={{ border: 'none', outline: 'none', flex: 1, padding: '10px 0', fontSize: 16, fontWeight: 700, fontFamily: 'inherit' }}
      />
    </div>
  );
}

/* --- Relatorios page --- */
function RelatoriosPage({ data, today, period, setPeriod }) {
  const [selPeriod, setSelPeriod] = useState(period || 'mes');
  const [s, e] = periodRange(today, selPeriod);
  const [ps, pe] = prevRange(today, selPeriod);
  const cur = aggregate(data.corridas, [s, e]);
  const curFuel = aggregate(data.abastecimentos, [s, e]);
  const prev = aggregate(data.corridas, [ps, pe]);
  const prevFuel = aggregate(data.abastecimentos, [ps, pe]);
  const lucro = cur.total - curFuel.total;
  const series = dailySeries(data.corridas, [s, e]);
  const workingDays = series.filter(d => d.n > 0).length;
  const daysHit = series.filter(d => d.value >= data.meta.metaDiaria).length;

  const byPag = ['pix', 'dinheiro', 'cartao'].map(k => ({
    key: k,
    label: capitalize(k),
    value: cur.items.filter(c => c.formaPagamento === k).reduce((s,c) => s + c.valor, 0),
  }));

  const rows = [
    { l: 'Ganho bruto', v: fmtBRL(cur.total), color: COLORS.gain },
    { l: 'Abastecimentos', v: fmtBRL(curFuel.total), color: COLORS.cost },
    { l: 'Lucro líquido', v: fmtBRL(lucro), color: COLORS.gain, big: true },
    { l: 'Total de corridas', v: String(cur.n) },
    { l: 'Dias trabalhados', v: String(workingDays) },
    { l: 'Dias com meta batida', v: `${daysHit} de ${workingDays} dias`, color: daysHit > 0 ? COLORS.gain : undefined },
    { l: 'Média por corrida', v: fmtBRL(cur.n ? cur.total / cur.n : 0) },
    { l: 'Média por dia', v: fmtBRL(workingDays ? cur.total / workingDays : 0) },
    { l: 'Pix', v: fmtBRL(byPag[0].value) },
    { l: 'Dinheiro', v: fmtBRL(byPag[1].value) },
    { l: 'Cartão', v: fmtBRL(byPag[2].value) },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div className="period-bar">
          {PERIODS.map(p => (
            <button key={p.id} className={selPeriod === p.id ? 'active' : ''} onClick={() => setSelPeriod(p.id)}>
              {p.short}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="calendar" size={14} />
          {fmtRange(s, e)}
        </div>
      </div>

      <div className="grid-3-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Resumo · {PERIODS.find(p=>p.id===selPeriod).label}</h3>
              <p className="card-sub">Comparado com período anterior</p>
            </div>
          </div>
          <div>
            {rows.map((r, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '12px 14px',
                borderBottom: '1px solid var(--border)',
                background: r.big ? 'var(--gain-bg)' : 'transparent',
                borderRadius: r.big ? 8 : 0,
                margin: r.big ? '4px 0' : 0,
              }}>
                <span style={{ fontSize: 14, color: 'var(--text-2)', fontWeight: r.big ? 700 : 400 }}>{r.l}</span>
                <span className="num" style={{ fontSize: r.big ? 17 : 14, fontWeight: r.big ? 800 : 700, color: r.color || 'var(--text)' }}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-head"><h3 className="card-title">Vs. período anterior</h3></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <CompareRow label="Ganho bruto" cur={cur.total} prev={prev.total} />
              <CompareRow label="Lucro líquido" cur={lucro} prev={prev.total - prevFuel.total} />
              <CompareRow label="Combustível" cur={curFuel.total} prev={prevFuel.total} inverse />
              <CompareRow label="Corridas" cur={cur.n} prev={prev.n} isCount />
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3 className="card-title">Formas de pagamento</h3></div>
            <Donut data={byPag.map(p => ({ ...p, color: p.key === 'pix' ? COLORS.pix : p.key === 'dinheiro' ? COLORS.dinheiro : COLORS.cartao }))} size={140} />
            <div className="donut-legend" style={{ marginTop: 14 }}>
              {byPag.map((p) => {
                const total = byPag.reduce((s,d)=>s+d.value,0);
                const pct = total ? (p.value/total)*100 : 0;
                const color = p.key === 'pix' ? COLORS.pix : p.key === 'dinheiro' ? COLORS.dinheiro : COLORS.cartao;
                return (
                  <div key={p.key} className="donut-leg-row">
                    <span className="swatch" style={{ background: color }} />
                    <span className="donut-leg-label">{p.label}</span>
                    <span className="donut-leg-value num">{fmtBRLShort(p.value)}</span>
                    <span className="donut-leg-pct num">{pct.toFixed(0)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function CompareRow({ label, cur, prev, inverse, isCount }) {
  const d = deltaPct(cur, prev);
  const fmt = isCount ? (v) => String(Math.round(v)) : (v) => fmtBRL(v);
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <div>
        <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{label}</div>
        <div className="num" style={{ fontSize: 16, fontWeight: 800, marginTop: 2 }}>{fmt(cur)}</div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <DeltaBadge now={cur} prev={prev} inverse={inverse} />
        <div className="num" style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>antes {fmt(prev)}</div>
      </div>
    </div>
  );
}

window.PFApp = App;
