import { useState, useEffect } from 'react';
import { metasApi, corridasApi } from '../services/api';
import type { Meta, Corrida } from '../types';
import { fmtBRL, fmtBRLShort } from '../utils/format';
import { periodRange, toISOWithOffset } from '../utils/date';
import { GoalRing } from '../components/charts/GoalRing';
import { Icon } from '../components/ui/Icon';

function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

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

export function MetasPage() {
  const [meta, setMeta] = useState<Meta>({ metaDiaria: 0, diasTrabalhoSemana: 5, metaSemanal: 0, metaMensal: 0 });
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [diaria, setDiaria] = useState(0);
  const [dias, setDias] = useState(5);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const today = new Date();

  useEffect(() => {
    async function load() {
      try {
        const [mesRes, mRes] = await Promise.all([
          corridasApi.listAll({ inicio: toISOWithOffset(periodRange(today, 'mes')[0]) }),
          metasApi.get().catch(() => null),
        ]);
        setCorridas(Array.isArray(mesRes.data) ? mesRes.data : []);
        if (mRes?.data) {
          setMeta(mRes.data);
          setDiaria(mRes.data.metaDiaria);
          setDias(mRes.data.diasTrabalhoSemana);
        }
      } catch (e) {
        console.error(e);
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const semanal = diaria * dias;
  const mensal = diaria * Math.round(dias * 4.33);

  const [s, e] = periodRange(today, 'mes');
  const series = dailySeries(corridas, [s, e]);
  const curTotal = corridas.reduce((acc, c) => {
    const t = new Date(c.data);
    if (t >= s && t < e) return acc + c.valor;
    return acc;
  }, 0);
  const daysHit = series.filter((d) => d.value >= diaria && d.value > 0).length;
  const workingDays = series.filter((d) => d.n > 0).length;

  async function handleSave() {
    if (diaria <= 0) { setError('Informe uma meta diária válida.'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await metasApi.save({
        metaDiaria: diaria,
        diasTrabalhoSemana: dias,
        metaSemanal: semanal,
        metaMensal: mensal,
      });
      setMeta(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError('Erro ao salvar metas.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Metas</h1>
          <p>Defina e acompanhe seus objetivos</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Icon name="check" size={15} />
            {saving ? 'Salvando…' : 'Salvar metas'}
          </button>
        </div>
      </header>

      {error && <div className="alert alert-error" style={{ marginBottom: 18 }}>{error}</div>}
      {saved && <div className="alert alert-success" style={{ marginBottom: 18 }}>Metas salvas com sucesso!</div>}

      <div className="grid-1-1">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Definir metas</h3>
              <p className="card-sub">A meta semanal e mensal são calculadas a partir da meta diária</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Meta diária</label>
              <div className="hint">Quanto você quer ganhar de bruto por dia trabalhado</div>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 10, padding: '0 12px', background: '#FFF', maxWidth: 220, marginTop: 8 }}>
                <span style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 14, marginRight: 6 }}>R$</span>
                <input
                  type="number"
                  value={diaria || ''}
                  onChange={(e) => setDiaria(parseFloat(e.target.value) || 0)}
                  style={{ border: 'none', outline: 'none', flex: 1, padding: '10px 0', fontSize: 16, fontWeight: 700, background: 'transparent' }}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Dias trabalhados por semana</label>
              <div className="hint">Quantos dias por semana você roda</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                {[3, 4, 5, 6, 7].map((n) => (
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
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ padding: 14, background: 'var(--bg-2)', borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Meta semanal</div>
                <div className="num" style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{fmtBRL(semanal)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{fmtBRLShort(diaria)} × {dias} dias</div>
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
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Este mês</span>
          </div>
          <GoalRing value={curTotal} target={mensal || meta.metaMensal} label="da meta mensal" />
          <div className="goal-meta">
            <strong className="num">{fmtBRL(curTotal)}</strong> de <span className="num">{fmtBRL(mensal || meta.metaMensal)}</span>
            <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-3)' }}>
              {curTotal >= (mensal || meta.metaMensal)
                ? `Superou em ${fmtBRL(curTotal - (mensal || meta.metaMensal))}`
                : `Faltam ${fmtBRL((mensal || meta.metaMensal) - curTotal)}`}
            </div>
          </div>
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Dias com meta batida</span>
              <span className="num" style={{ fontSize: 15, fontWeight: 800 }}>
                {daysHit}<span style={{ color: 'var(--text-3)', fontWeight: 600 }}> / {workingDays}</span>
              </span>
            </div>
            <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${workingDays ? (daysHit / workingDays) * 100 : 0}%`, height: '100%', background: '#1A6B3C', borderRadius: 3 }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8 }}>No mês atual · {workingDays} dias trabalhados</div>
          </div>
        </div>
      </div>
    </>
  );
}
