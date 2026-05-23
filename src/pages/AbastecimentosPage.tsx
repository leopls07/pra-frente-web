import { useState, useEffect, useMemo } from 'react';
import { abastecimentosApi } from '../services/api';
import type { Abastecimento } from '../types';
import { fmtBRL, fmtBRLShort, capitalize } from '../utils/format';
import { DOW_LABELS, MONTH_SHORT, toISOWithOffset } from '../utils/date';
import { Kpi } from '../components/ui/Kpi';
import { Icon } from '../components/ui/Icon';
import { Modal } from '../components/ui/Modal';
import { BarChartWeekday } from '../components/charts/BarChartWeekday';
import { DonutChart } from '../components/charts/DonutChart';

function localDatetimeStr(d?: Date): string {
  const now = d || new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

interface AbastForm {
  valor: string;
  tipoCombustivel: 'gasolina' | 'etanol';
  data: string;
}

const defaultForm: AbastForm = {
  valor: '',
  tipoCombustivel: 'gasolina',
  data: localDatetimeStr(),
};

export function AbastecimentosPage() {
  const [items, setItems] = useState<Abastecimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<null | 'create' | 'edit'>(null);
  const [editTarget, setEditTarget] = useState<Abastecimento | null>(null);
  const [form, setForm] = useState<AbastForm>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await abastecimentosApi.listAll();
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const total = items.reduce((s, a) => s + a.valor, 0);
  const gasolina = items.filter((a) => a.tipoCombustivel === 'gasolina');
  const etanol = items.filter((a) => a.tipoCombustivel === 'etanol');

  const monthlyData = useMemo(() => {
    const months: Record<string, number> = {};
    items.forEach((a) => {
      const d = new Date(a.data);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months[k] = (months[k] || 0) + a.valor;
    });
    return Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).slice(-6).map(([k, v]) => {
      const [, m] = k.split('-');
      return { label: MONTH_SHORT[parseInt(m) - 1], value: v };
    });
  }, [items]);

  function openCreate() {
    setForm({ ...defaultForm, data: localDatetimeStr() });
    setEditTarget(null);
    setError('');
    setModal('create');
  }

  function openEdit(a: Abastecimento) {
    const d = new Date(a.data);
    setForm({ valor: String(a.valor), tipoCombustivel: a.tipoCombustivel, data: localDatetimeStr(d) });
    setEditTarget(a);
    setError('');
    setModal('edit');
  }

  async function handleSave() {
    const valor = parseFloat(form.valor);
    if (!valor || valor <= 0) { setError('Informe um valor válido.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = { valor, tipoCombustivel: form.tipoCombustivel, data: toISOWithOffset(new Date(form.data)) };
      if (modal === 'edit' && editTarget) {
        const res = await abastecimentosApi.update(editTarget._id, payload);
        setItems((prev) => prev.map((a) => a._id === editTarget._id ? res.data : a));
      } else {
        const res = await abastecimentosApi.create(payload);
        setItems((prev) => [res.data, ...prev]);
      }
      setModal(null);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Erro ao salvar abastecimento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(a: Abastecimento) {
    if (!confirm(`Excluir abastecimento de ${fmtBRL(a.valor)}?`)) return;
    try {
      await abastecimentosApi.delete(a._id);
      setItems((prev) => prev.filter((x) => x._id !== a._id));
    } catch {
      alert('Erro ao excluir abastecimento.');
    }
  }

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Abastecimento</h1>
          <p>Registros de combustível</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-primary" onClick={openCreate}>
            <Icon name="plus" size={15} />Novo abastecimento
          </button>
        </div>
      </header>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <Kpi label="Total abastecido" value={fmtBRL(total)} valueColor="cost" icon="fuel" tone="cost" footer={<span>{items.length} registros</span>} />
        <Kpi label="Gasolina" value={fmtBRL(gasolina.reduce((s, a) => s + a.valor, 0))} icon="fuel" footer={<span>{gasolina.length} abastecimentos</span>} />
        <Kpi label="Etanol" value={fmtBRL(etanol.reduce((s, a) => s + a.valor, 0))} icon="fuel" footer={<span>{etanol.length} abastecimentos</span>} />
      </div>

      <div className="grid-3-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Gasto mensal com combustível</h3>
              <p className="card-sub">Últimos meses</p>
            </div>
          </div>
          <BarChartWeekday data={monthlyData} color="#C0392B" />
        </div>

        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Distribuição</h3>
          </div>
          <DonutChart
            data={[
              { label: 'Gasolina', value: gasolina.reduce((s, a) => s + a.valor, 0), color: '#C0392B' },
              { label: 'Etanol', value: etanol.reduce((s, a) => s + a.valor, 0), color: '#E4AF00' },
            ]}
            size={160}
          />
          <div className="donut-legend" style={{ marginTop: 14 }}>
            <div className="donut-leg-row">
              <span className="swatch" style={{ background: '#C0392B' }} />
              <span className="donut-leg-label">Gasolina</span>
              <span className="donut-leg-value num">{fmtBRLShort(gasolina.reduce((s, a) => s + a.valor, 0))}</span>
            </div>
            <div className="donut-leg-row">
              <span className="swatch" style={{ background: '#E4AF00' }} />
              <span className="donut-leg-label">Etanol</span>
              <span className="donut-leg-value num">{fmtBRLShort(etanol.reduce((s, a) => s + a.valor, 0))}</span>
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
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-2)' }}>Carregando…</div>
        ) : (
          <table className="trips">
            <thead>
              <tr>
                <th>Data</th>
                <th>Dia</th>
                <th>Horário</th>
                <th>Tipo</th>
                <th style={{ textAlign: 'right' }}>Valor</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 20).map((a) => {
                const d = new Date(a.data);
                return (
                  <tr key={a._id}>
                    <td className="num">{String(d.getDate()).padStart(2, '0')}/{String(d.getMonth() + 1).padStart(2, '0')}/{d.getFullYear()}</td>
                    <td>{DOW_LABELS[d.getDay()]}</td>
                    <td className="num">{String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')}</td>
                    <td><span className="pill combust">{capitalize(a.tipoCombustivel)}</span></td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--cost)' }}>{fmtBRL(a.valor)}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => openEdit(a)}>
                        <Icon name="edit" size={14} />
                      </button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--cost)' }} onClick={() => handleDelete(a)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr><td colSpan={6} className="empty-row">Nenhum abastecimento registrado</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <Modal title={modal === 'create' ? 'Novo abastecimento' : 'Editar abastecimento'} onClose={() => setModal(null)}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label>Valor (R$)</label>
            <input
              className="form-input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0,00"
              value={form.valor}
              onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Tipo de combustível</label>
            <select className="form-select" value={form.tipoCombustivel} onChange={(e) => setForm((f) => ({ ...f, tipoCombustivel: e.target.value as AbastForm['tipoCombustivel'] }))}>
              <option value="gasolina">Gasolina</option>
              <option value="etanol">Etanol</option>
            </select>
          </div>

          <div className="form-group">
            <label>Data e horário</label>
            <input
              className="form-input"
              type="datetime-local"
              value={form.data}
              onChange={(e) => setForm((f) => ({ ...f, data: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
