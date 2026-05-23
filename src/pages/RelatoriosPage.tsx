import { useState, useEffect } from 'react';
import { relatoriosApi } from '../services/api';
import type { DetalhadoResponse, PeriodId } from '../types';
import { fmtBRL, fmtBRLShort } from '../utils/format';
import { periodRange, prevRange, fmtRange, toISOWithOffset } from '../utils/date';
import { DeltaBadge } from '../components/ui/DeltaBadge';
import { Icon } from '../components/ui/Icon';
import { DonutChart } from '../components/charts/DonutChart';

const PERIODS: { id: PeriodId; label: string; short: string }[] = [
  { id: 'hoje', label: 'Hoje', short: 'Hoje' },
  { id: 'semana', label: 'Esta semana', short: 'Semana' },
  { id: 'semana_passada', label: 'Semana passada', short: 'Sem. passada' },
  { id: 'mes', label: 'Este mês', short: 'Mês' },
  { id: 'mes_passado', label: 'Mês passado', short: 'Mês passado' },
  { id: '90d', label: 'Últimos 90 dias', short: '90 dias' },
];

const PAG_COLORS = { pix: '#0F766E', dinheiro: '#1A6B3C', cartao: '#6D4FB0' };

export function RelatoriosPage() {
  const [period, setPeriod] = useState<PeriodId>('mes');
  const [cur, setCur] = useState<DetalhadoResponse | null>(null);
  const [prev, setPrev] = useState<DetalhadoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const today = new Date();

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [s, e] = periodRange(today, period);
        const [ps, pe] = prevRange(today, period);
        const [curRes, prevRes] = await Promise.all([
          relatoriosApi.detalhado({ inicio: toISOWithOffset(s), fim: toISOWithOffset(e) }),
          relatoriosApi.detalhado({ inicio: toISOWithOffset(ps), fim: toISOWithOffset(pe) }),
        ]);
        setCur(curRes.data);
        setPrev(prevRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const [s, e] = periodRange(today, period);
  const [ps, pe] = prevRange(today, period);

  function handleShare() {
    if (!cur) return;
    const label = PERIODS.find((p) => p.id === period)!.label;
    const text = [
      `📊 Relatório — ${label}`,
      `Ganho bruto: ${fmtBRL(cur.ganho_bruto)}`,
      `Combustível: ${fmtBRL(cur.total_abastecimento)}`,
      `Lucro líquido: ${fmtBRL(cur.lucro_liquido)}`,
      `Corridas: ${cur.total_corridas}`,
      `Dias trabalhados: ${cur.dias_trabalhados}`,
      `Média por corrida: ${fmtBRL(cur.media_por_corrida)}`,
      `Média por dia: ${fmtBRL(cur.media_por_dia)}`,
    ].join('\n');
    navigator.clipboard.writeText(text).then(() => alert('Relatório copiado!'));
  }

  const pagData = cur ? [
    { label: 'Pix', value: cur.por_pagamento.pix, color: PAG_COLORS.pix },
    { label: 'Dinheiro', value: cur.por_pagamento.dinheiro, color: PAG_COLORS.dinheiro },
    { label: 'Cartão', value: cur.por_pagamento.cartao, color: PAG_COLORS.cartao },
  ] : [];

  const rows = cur ? [
    { l: 'Ganho bruto', v: fmtBRL(cur.ganho_bruto), color: 'var(--gain)' },
    { l: 'Abastecimentos', v: fmtBRL(cur.total_abastecimento), color: 'var(--cost)' },
    { l: 'Lucro líquido', v: fmtBRL(cur.lucro_liquido), color: 'var(--gain)', big: true },
    { l: 'Total de corridas', v: String(cur.total_corridas) },
    { l: 'Dias trabalhados', v: String(cur.dias_trabalhados) },
    cur.dias_meta_batida !== null
      ? { l: 'Dias com meta batida', v: `${cur.dias_meta_batida} de ${cur.dias_trabalhados} dias`, color: (cur.dias_meta_batida ?? 0) > 0 ? 'var(--gain)' : undefined }
      : null,
    { l: 'Média por corrida', v: fmtBRL(cur.media_por_corrida) },
    { l: 'Média por dia', v: fmtBRL(cur.media_por_dia) },
    { l: 'Pix', v: fmtBRL(cur.por_pagamento.pix) },
    { l: 'Dinheiro', v: fmtBRL(cur.por_pagamento.dinheiro) },
    { l: 'Cartão', v: fmtBRL(cur.por_pagamento.cartao) },
  ].filter(Boolean) as { l: string; v: string; color?: string; big?: boolean }[] : [];

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Relatórios</h1>
          <p>Relatórios detalhados por período</p>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={handleShare}>
            <Icon name="share" size={15} />Compartilhar
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div className="period-bar">
          {PERIODS.map((p) => (
            <button key={p.id} className={period === p.id ? 'active' : ''} onClick={() => setPeriod(p.id)}>
              {p.short}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="calendar" size={14} />
          {fmtRange(s, e)}
          <span style={{ color: 'var(--text-3)' }}>· vs. {fmtRange(ps, pe)}</span>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-2)' }}>Carregando relatório…</div>
      ) : (
        <div className="grid-3-2">
          <div className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">Resumo · {PERIODS.find((p) => p.id === period)!.label}</h3>
                <p className="card-sub">Comparado com período anterior</p>
              </div>
            </div>
            <div>
              {rows.map((r, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex', justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--border)',
                    background: r.big ? 'var(--gain-bg)' : 'transparent',
                    borderRadius: r.big ? 8 : 0,
                    margin: r.big ? '4px 0' : 0,
                  }}
                >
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
                <CompareRow label="Ganho bruto" cur={cur?.ganho_bruto ?? 0} prev={prev?.ganho_bruto ?? 0} fmt={fmtBRL} />
                <CompareRow label="Lucro líquido" cur={cur?.lucro_liquido ?? 0} prev={prev?.lucro_liquido ?? 0} fmt={fmtBRL} />
                <CompareRow label="Combustível" cur={cur?.total_abastecimento ?? 0} prev={prev?.total_abastecimento ?? 0} fmt={fmtBRL} inverse />
                <CompareRow label="Corridas" cur={cur?.total_corridas ?? 0} prev={prev?.total_corridas ?? 0} fmt={(v) => String(Math.round(v))} />
              </div>
            </div>

            <div className="card">
              <div className="card-head"><h3 className="card-title">Formas de pagamento</h3></div>
              <DonutChart data={pagData} size={140} />
              <div className="donut-legend" style={{ marginTop: 14 }}>
                {pagData.map((p) => {
                  const total = pagData.reduce((s, d) => s + d.value, 0);
                  const pct = total ? (p.value / total) * 100 : 0;
                  return (
                    <div key={p.label} className="donut-leg-row">
                      <span className="swatch" style={{ background: p.color }} />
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
      )}
    </>
  );
}

function CompareRow({ label, cur, prev, fmt, inverse }: { label: string; cur: number; prev: number; fmt: (v: number) => string; inverse?: boolean }) {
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
