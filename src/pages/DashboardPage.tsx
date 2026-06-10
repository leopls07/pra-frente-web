import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { corridasApi, abastecimentosApi, metasApi } from '../services/api';
import type { Corrida, Abastecimento, Meta, PeriodId } from '../types';
import { fmtBRL, fmtBRLShort, capitalize } from '../utils/format';
import {
  periodRange, prevRange, fmtDateLong, fmtRange,
  labelGoalSpan, shortGoalLabel, toISOWithOffset,
  DOW_LABELS, DOW_SHORT, parseDateLocal, dateToDayStr, startOfDay,
} from '../utils/date';
import { Kpi } from '../components/ui/Kpi';
import { DeltaBadge, deltaPct } from '../components/ui/DeltaBadge';
import { Insight } from '../components/ui/Insight';
import { Pill } from '../components/ui/Pill';
import { Icon } from '../components/ui/Icon';
import { AreaLineChart } from '../components/charts/AreaLineChart';
import { BarChartWeekday } from '../components/charts/BarChartWeekday';
import { DonutChart } from '../components/charts/DonutChart';
import { GoalRing } from '../components/charts/GoalRing';
import { HeatmapChart } from '../components/charts/HeatmapChart';
import { StackedRatio } from '../components/charts/StackedRatio';

const CHART_COLORS = {
  primary: '#E4AF00',
  gain: '#1A6B3C',
  cost: '#C0392B',
  pix: '#0F766E',
  dinheiro: '#1A6B3C',
  cartao: '#6D4FB0',
};

const PERIODS: { id: PeriodId; label: string; short: string }[] = [
  { id: 'hoje', label: 'Hoje', short: 'Hoje' },
  { id: 'semana', label: 'Esta semana', short: 'Semana' },
  { id: 'semana_passada', label: 'Semana passada', short: 'Sem. passada' },
  { id: 'mes', label: 'Este mês', short: 'Mês' },
  { id: 'mes_passado', label: 'Mês passado', short: 'Mês passado' },
  { id: '90d', label: 'Últimos 90 dias', short: '90 dias' },
  { id: 'all', label: 'Todo período', short: 'Tudo' },
];

function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

function aggregate(items: Corrida[] | Abastecimento[], range: [Date, Date]) {
  let total = 0; let n = 0; const inRange: typeof items = [];
  const [s, e] = range;
  for (const it of items) {
    const t = new Date(it.data);
    if (t >= s && t < e) { total += it.valor; n++; (inRange as typeof items).push(it as never); }
  }
  return { total, n, items: inRange };
}

function dailySeries(items: Corrida[], range: [Date, Date]) {
  const [s, e] = range;
  const days = Math.round((e.getTime() - s.getTime()) / 86400000);
  const arr = Array.from({ length: days }, (_, i) => ({ date: addDays(s, i), value: 0, n: 0 }));
  for (const it of items) {
    const t = new Date(it.data);
    if (t >= s && t < e) {
      const i = Math.floor((t.getTime() - s.getTime()) / 86400000);
      if (arr[i]) { arr[i].value += it.valor; arr[i].n++; }
    }
  }
  return arr;
}

function fuelDailySeries(items: Abastecimento[], range: [Date, Date]) {
  const [s, e] = range;
  const days = Math.round((e.getTime() - s.getTime()) / 86400000);
  const arr = Array.from({ length: days }, (_, i) => ({ date: addDays(s, i), value: 0 }));
  for (const it of items) {
    const t = new Date(it.data);
    if (t >= s && t < e) {
      const i = Math.floor((t.getTime() - s.getTime()) / 86400000);
      if (arr[i]) arr[i].value += it.valor;
    }
  }
  return arr;
}

export function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<PeriodId>('hoje');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [customRange, setCustomRange] = useState<[Date, Date] | null>(null);
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [abastecimentos, setAbastecimentos] = useState<Abastecimento[]>([]);
  const [meta, setMeta] = useState<Meta>({ metaDiaria: 0, diasTrabalhoSemana: 5, metaSemanal: 0, metaMensal: 0 });
  const [loading, setLoading] = useState(true);
  const allDataLoadedRef = useRef(false);

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => dateToDayStr(today), [today]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const ninetyDaysAgo = addDays(today, -90);
        const inicio = toISOWithOffset(ninetyDaysAgo);
        const [cRes, aRes, mRes] = await Promise.all([
          corridasApi.listAll({ inicio }),
          abastecimentosApi.listAll({ inicio }),
          metasApi.get().catch(() => null),
        ]);
        setCorridas(Array.isArray(cRes.data) ? cRes.data : []);
        setAbastecimentos(Array.isArray(aRes.data) ? aRes.data : []);
        if (mRes?.data) setMeta(mRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [today]);

  // Re-fetch all data when user selects 'all' or a custom range earlier than 90 days
  useEffect(() => {
    const ninetyDaysAgo = addDays(today, -90);
    const needsFullFetch =
      period === 'all' ||
      (period === 'custom' && customRange && customRange[0] < ninetyDaysAgo);
    if (!needsFullFetch || allDataLoadedRef.current) return;

    let cancelled = false;
    setLoading(true);
    Promise.all([
      corridasApi.listAll(),
      abastecimentosApi.listAll(),
    ]).then(([cRes, aRes]) => {
      if (cancelled) return;
      setCorridas(Array.isArray(cRes.data) ? cRes.data : []);
      setAbastecimentos(Array.isArray(aRes.data) ? aRes.data : []);
      allDataLoadedRef.current = true;
    }).catch(console.error).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [period, customRange, today]);

  // Auto-apply custom range when both dates are valid
  useEffect(() => {
    if (!customStart || !customEnd || customEnd < customStart) return;
    const s = startOfDay(parseDateLocal(customStart));
    const e = addDays(startOfDay(parseDateLocal(customEnd)), 1);
    setCustomRange([s, e]);
  }, [customStart, customEnd]);

  const [s, e] = useMemo((): [Date, Date] => {
    if (period === 'custom' && customRange) return customRange;
    return periodRange(today, period);
  }, [today, period, customRange]);

  const [ps, pe] = useMemo((): [Date, Date] => {
    if (period === 'all') return [s, e]; // no meaningful prev; deltas show 0
    if (period === 'custom' && customRange) {
      const duration = customRange[1].getTime() - customRange[0].getTime();
      return [new Date(customRange[0].getTime() - duration), customRange[0]];
    }
    return prevRange(today, period);
  }, [today, period, s, e, customRange]);

  const cur = useMemo(() => aggregate(corridas, [s, e]), [corridas, s, e]);
  const curFuel = useMemo(() => aggregate(abastecimentos, [s, e]), [abastecimentos, s, e]);
  const prev = useMemo(() => aggregate(corridas, [ps, pe]), [corridas, ps, pe]);
  const prevFuel = useMemo(() => aggregate(abastecimentos, [ps, pe]), [abastecimentos, ps, pe]);

  const lucro = cur.total - curFuel.total;
  const lucroPrev = prev.total - prevFuel.total;
  const fuelPct = cur.total > 0 ? curFuel.total / cur.total : 0;
  const mediaCorrida = cur.n > 0 ? cur.total / cur.n : 0;
  const mediaPrev = prev.n > 0 ? prev.total / prev.n : 0;

  const series = useMemo(() => dailySeries(corridas as Corrida[], [s, e]), [corridas, s, e]);
  const seriesFuel = useMemo(() => fuelDailySeries(abastecimentos, [s, e]), [abastecimentos, s, e]);

  const labelFor = (d: { date: Date }) => {
    if (period === 'hoje') return `${d.date.getHours()}h`;
    return `${d.date.getDate()}/${d.date.getMonth() + 1}`;
  };

  const chartData = series.map((d, i) => ({
    label: labelFor(d),
    value: d.value,
    fuel: seriesFuel[i]?.value ?? 0,
  }));

  const byDow = useMemo(() => {
    const sums = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    const workedDays = [0, 0, 0, 0, 0, 0, 0];
    for (const d of series) {
      if (d.n > 0) workedDays[d.date.getDay()]++;
    }
    for (const c of cur.items as Corrida[]) {
      const dow = new Date(c.data).getDay();
      sums[dow] += c.valor;
      counts[dow]++;
    }
    return sums.map((sum, i) => ({
      label: DOW_SHORT[i],
      full: DOW_LABELS[i],
      value: workedDays[i] > 0 ? sum / workedDays[i] : 0,
      total: sum,
      count: counts[i],
    }));
  }, [cur.items, series]);

  const bestDow = useMemo(() => {
    return byDow.map((d, i) => ({ ...d, idx: i })).sort((a, b) => b.value - a.value)[0];
  }, [byDow]);

  const heat = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (const c of cur.items as Corrida[]) {
      const d = new Date(c.data);
      g[d.getDay()][d.getHours()] += c.valor;
    }
    return g;
  }, [cur.items]);

  const bestHourWindow = useMemo(() => {
    const totals = Array(24).fill(0);
    for (const c of cur.items as Corrida[]) totals[new Date(c.data).getHours()] += c.valor;
    let best = 0, bestStart = 0;
    for (let h = 0; h < 24; h++) {
      const sum = totals[h] + totals[(h + 1) % 24] + totals[(h + 2) % 24];
      if (sum > best) { best = sum; bestStart = h; }
    }
    return { start: bestStart, end: (bestStart + 3) % 24, total: best };
  }, [cur.items]);

  const byPag = useMemo(() => {
    const m = { pix: 0, dinheiro: 0, cartao: 0 };
    for (const c of cur.items as Corrida[]) m[c.formaPagamento] += c.valor;
    return [
      { label: 'Pix', value: m.pix, color: CHART_COLORS.pix, key: 'pix' },
      { label: 'Dinheiro', value: m.dinheiro, color: CHART_COLORS.dinheiro, key: 'dinheiro' },
      { label: 'Cartão', value: m.cartao, color: CHART_COLORS.cartao, key: 'cartao' },
    ];
  }, [cur.items]);

  const goalTarget = useMemo(() => {
    if (period === 'hoje') return meta.metaDiaria;
    if (period === 'semana' || period === 'semana_passada') return meta.metaSemanal;
    if (period === 'mes' || period === 'mes_passado') return meta.metaMensal;
    return meta.metaMensal * 3;
  }, [period, meta]);

  const daysHit = series.filter((d) => d.value >= meta.metaDiaria && d.n > 0).length;
  const workingDays = series.filter((d) => d.n > 0).length;

  const recent = useMemo(() => [...corridas].slice(0, 7), [corridas]);

  const bestVal = Math.max(...cur.items.map((c) => (c as Corrida).valor), 0);

  // Projection
  const now = today.getTime();
  const elapsed = Math.max(1, Math.min(e.getTime() - s.getTime(), now - s.getTime()));
  const projected = (cur.total / elapsed) * (e.getTime() - s.getTime());
  const pctElapsed = (elapsed / (e.getTime() - s.getTime())) * 100;

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--text-2)' }}>
        Carregando dashboard…
      </div>
    );
  }

  const currentLabel = period === 'custom'
    ? (customRange ? fmtRange(customRange[0], customRange[1]) : 'Período personalizado')
    : (PERIODS.find((p) => p.id === period)?.label ?? 'Período');

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Olá, {user?.name.split(' ')[0]} 👋</h1>
          <p>Aqui está como você está indo · {fmtDateLong(today)}</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-primary" onClick={() => navigate('/corridas')}>
            <Icon name="plus" size={15} />Nova corrida
          </button>
        </div>
      </header>

      {/* Period filter */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div className="period-bar" style={{ flexWrap: 'wrap' }}>
            {PERIODS.map((p) => (
              <button key={p.id} className={period === p.id ? 'active' : ''} onClick={() => setPeriod(p.id)}>
                {p.short}
              </button>
            ))}
            <button
              className={period === 'custom' ? 'active' : ''}
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}
              onClick={() => {
                if (!customStart) {
                  setCustomStart(dateToDayStr(addDays(today, -30)));
                  setCustomEnd(todayStr);
                }
                setPeriod('custom');
              }}
            >
              <Icon name="calendar" size={13} />
              Personalizado
            </button>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="calendar" size={14} />
            {period === 'all' ? 'Todo período' : fmtRange(s, e)}
            {period !== 'all' && (
              <span style={{ color: 'var(--text-3)' }}>·  vs.  {fmtRange(ps, pe)}</span>
            )}
          </div>
        </div>

        {period === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, padding: '10px 14px', background: 'var(--bg-2)', borderRadius: 10, flexWrap: 'wrap' }}>
            <Icon name="calendar" size={14} color="var(--text-2)" />
            <input
              type="date"
              value={customStart}
              max={customEnd || todayStr}
              onChange={(e) => setCustomStart(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, outline: 'none', background: 'var(--card)', color: 'var(--text)' }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
            <span style={{ color: 'var(--text-3)', fontSize: 13 }}>→</span>
            <input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              max={todayStr}
              onChange={(e) => setCustomEnd(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, outline: 'none', background: 'var(--card)', color: 'var(--text)' }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
            {customRange && (
              <span style={{ fontSize: 12, color: 'var(--text-2)' }}>
                {Math.round((customRange[1].getTime() - customRange[0].getTime()) / 86400000)} dias
              </span>
            )}
          </div>
        )}
      </div>

      {/* KPI row */}
      <div className="kpi-grid">
        <Kpi
          label="Ganho bruto"
          value={fmtBRL(cur.total)}
          icon="wallet"
          tone="primary"
          footer={<><DeltaBadge now={cur.total} prev={prev.total} /><span>vs. {fmtBRLShort(prev.total)}</span></>}
        />
        <Kpi
          label="Lucro líquido"
          value={fmtBRL(lucro)}
          icon="trend"
          tone="gain"
          valueColor="gain"
          footer={<><DeltaBadge now={lucro} prev={lucroPrev} /><span>{cur.n} corridas</span></>}
        />
        <Kpi
          label="Combustível"
          value={fmtBRL(curFuel.total)}
          icon="fuel"
          tone="cost"
          valueColor="cost"
          footer={<><DeltaBadge now={curFuel.total} prev={prevFuel.total} inverse /><span>{(fuelPct * 100).toFixed(1)}% do bruto</span></>}
        />
        <Kpi
          label="Média por corrida"
          value={fmtBRL(mediaCorrida)}
          icon="route"
          footer={<><DeltaBadge now={mediaCorrida} prev={mediaPrev} /><span>melhor: {fmtBRLShort(bestVal)}</span></>}
        />
      </div>

      {/* Earnings chart + Goal */}
      <div className="grid-3-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Ganhos · {currentLabel}</h3>
              <p className="card-sub">Bruto diário, com combustível sobreposto</p>
            </div>
            <div className="legend">
              <span className="legend-item"><span className="legend-dot" style={{ background: CHART_COLORS.primary }} />Bruto</span>
              <span className="legend-item"><span className="legend-dot" style={{ background: CHART_COLORS.gain }} />Combustível</span>
            </div>
          </div>
          <AreaLineChart data={chartData} height={260} color={CHART_COLORS.primary} color2={CHART_COLORS.gain} />
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Meta {labelGoalSpan(period)}</h3>
            <span
              className="pill"
              style={{
                background: cur.total >= goalTarget ? 'var(--gain-bg)' : 'var(--primary-bg)',
                color: cur.total >= goalTarget ? 'var(--gain)' : '#A37D00',
              }}
            >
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
                <span className="num" style={{ fontSize: 15, fontWeight: 800 }}>
                  {daysHit}<span style={{ color: 'var(--text-3)', fontWeight: 600 }}> / {workingDays}</span>
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${workingDays ? (daysHit / workingDays) * 100 : 0}%`, height: '100%', background: CHART_COLORS.gain, borderRadius: 3, transition: 'width 400ms ease' }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Heatmap + Bar chart */}
      <div className="grid-3-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Quando você ganha mais</h3>
              <p className="card-sub">Heatmap de ganhos por dia da semana × hora</p>
            </div>
            {bestHourWindow.total > 0 && (
              <span className="pill" style={{ background: 'var(--gain-bg)', color: 'var(--gain)' }}>
                <Icon name="spark" size={11} /> {String(bestHourWindow.start).padStart(2, '0')}–{String(bestHourWindow.end).padStart(2, '0')}h
              </span>
            )}
          </div>
          <HeatmapChart grid={heat} />
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Média por dia da semana</h3>
              {bestDow && <p className="card-sub">Melhor dia: {bestDow.full.toLowerCase()}</p>}
            </div>
          </div>
          <BarChartWeekday data={byDow} highlightIdx={bestDow?.idx ?? null} color={CHART_COLORS.primary} />
        </div>
      </div>

      {/* Insights + Payments + Money flow */}
      <div className="grid-3">
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Insights</h3>
            <Icon name="spark" size={16} color="var(--text-3)" />
          </div>
          <div>
            {bestDow && (
              <Insight
                icon="spark" tone="primary"
                title={`Seu melhor dia é ${bestDow.full.toLowerCase()}`}
                text={<>Em média <strong>{fmtBRL(bestDow.value)}</strong> de bruto.</>}
              />
            )}
            {bestHourWindow.total > 0 && (
              <Insight
                icon="clock" tone="gain"
                title={`Pico entre ${String(bestHourWindow.start).padStart(2, '0')}h e ${String(bestHourWindow.end).padStart(2, '0')}h`}
                text={<>A janela de 3 horas concentrou <strong>{fmtBRL(bestHourWindow.total)}</strong> no período.</>}
              />
            )}
            <Insight
              icon={fuelPct > 0.25 ? 'trendDown' : 'check'}
              tone={fuelPct > 0.25 ? 'cost' : 'gain'}
              title={`Combustível: ${(fuelPct * 100).toFixed(1)}% do bruto`}
              text={fuelPct > 0.25
                ? <>Está acima do saudável (ideal ≤ 25%).</>
                : <>Dentro do saudável (≤ 25%). Continue assim.</>
              }
            />
            <Insight
              icon="trend"
              tone={deltaPct(lucro, lucroPrev) >= 0 ? 'gain' : 'cost'}
              title={`Lucro ${deltaPct(lucro, lucroPrev) >= 0 ? 'subiu' : 'caiu'} ${Math.abs(deltaPct(lucro, lucroPrev) * 100).toFixed(0)}% vs. período anterior`}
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
            <DonutChart data={byPag} size={160} />
            <div className="donut-legend">
              {byPag.map((p) => {
                const total = byPag.reduce((s, d) => s + d.value, 0);
                const pct = total ? (p.value / total) * 100 : 0;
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
          {byPag.some((p) => p.value > 0) && (
            <div style={{ marginTop: 14, padding: '12px 14px', background: 'var(--bg-2)', borderRadius: 10, fontSize: 12.5, color: 'var(--text-2)' }}>
              <strong style={{ color: 'var(--text)' }}>{byPag.slice().sort((a, b) => b.value - a.value)[0].label}</strong>{' '}
              é o pagamento dominante neste período.
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Onde vai o dinheiro</h3>
            <span className="num" style={{ fontSize: 12, color: 'var(--text-2)' }}>{fmtBRL(cur.total)}</span>
          </div>
          <StackedRatio
            items={[
              { label: 'Lucro líquido', value: Math.max(0, lucro), color: CHART_COLORS.gain },
              { label: 'Combustível', value: curFuel.total, color: CHART_COLORS.cost },
            ]}
            total={cur.total}
          />
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Projeção</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-2)' }}>Ritmo projetado</span>
              <strong className="num">{fmtBRL(projected)}</strong>
            </div>
            <div style={{ height: 4, background: 'var(--border)', borderRadius: 3 }}>
              <div style={{ width: `${Math.min(100, pctElapsed)}%`, height: '100%', background: CHART_COLORS.primary, borderRadius: 3 }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{pctElapsed.toFixed(0)}% do período decorrido</div>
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
          <button className="btn btn-ghost" style={{ color: 'var(--primary)' }} onClick={() => navigate('/corridas')}>
            Ver todas <Icon name="arrowUp" size={12} />
          </button>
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
                <tr key={c._id}>
                  <td className="num">{String(d.getDate()).padStart(2, '0')}/{String(d.getMonth() + 1).padStart(2, '0')}</td>
                  <td>{DOW_LABELS[d.getDay()]}</td>
                  <td className="num">{String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')}</td>
                  <td><Pill variant={c.formaPagamento}>{capitalize(c.formaPagamento)}</Pill></td>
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
        Pra Frente · dashboard web
      </footer>
    </>
  );
}
