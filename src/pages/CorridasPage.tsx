import { useState, useEffect, useMemo } from 'react';
import { corridasApi } from '../services/api';
import type { Corrida, Aplicativo } from '../types';
import { fmtBRL, capitalize } from '../utils/format';
import { DOW_LABELS, toISOWithOffset } from '../utils/date';
import { Kpi } from '../components/ui/Kpi';
import { Pill } from '../components/ui/Pill';
import { Icon } from '../components/ui/Icon';
import { Modal } from '../components/ui/Modal';

const PAG_OPTIONS = [
  { id: 'all', label: 'Todas' },
  { id: 'pix', label: 'Pix' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'cartao', label: 'Cartão' },
];

const APP_OPTIONS = [
  { id: 'all', label: 'Todos' },
  { id: 'uber', label: 'Uber' },
  { id: '99taxi', label: '99Taxi' },
];

function localDatetimeStr(d?: Date): string {
  const now = d || new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

interface CorridaForm {
  valor: string;
  formaPagamento: 'pix' | 'dinheiro' | 'cartao';
  aplicativo: Aplicativo | '';
  data: string;
  observacao: string;
}

const defaultForm: CorridaForm = {
  valor: '',
  formaPagamento: 'pix',
  aplicativo: '',
  data: localDatetimeStr(),
  observacao: '',
};

export function CorridasPage() {
  const [corridas, setCorridas] = useState<Corrida[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPag, setFilterPag] = useState('all');
  const [filterApp, setFilterApp] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<null | 'create' | 'edit'>(null);
  const [editTarget, setEditTarget] = useState<Corrida | null>(null);
  const [form, setForm] = useState<CorridaForm>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const perPage = 20;

  async function load() {
    setLoading(true);
    try {
      const res = await corridasApi.listAll();
      setCorridas(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return corridas.filter((c) => {
      if (filterPag !== 'all' && c.formaPagamento !== filterPag) return false;
      if (filterApp !== 'all' && c.aplicativo !== filterApp) return false;
      if (search) {
        const d = new Date(c.data);
        const str = `${d.getDate()}/${d.getMonth() + 1} ${DOW_LABELS[d.getDay()]} ${c.valor} ${c.observacao ?? ''}`;
        if (!str.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [corridas, filterPag, filterApp, search]);

  const total = filtered.reduce((s, c) => s + c.valor, 0);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const items = filtered.slice((page - 1) * perPage, page * perPage);

  function openCreate() {
    setForm({ ...defaultForm, data: localDatetimeStr() });
    setEditTarget(null);
    setError('');
    setModal('create');
  }

  function openEdit(c: Corrida) {
    const d = new Date(c.data);
    setForm({
      valor: String(c.valor),
      formaPagamento: c.formaPagamento,
      aplicativo: c.aplicativo ?? '',
      data: localDatetimeStr(d),
      observacao: c.observacao ?? '',
    });
    setEditTarget(c);
    setError('');
    setModal('edit');
  }

  async function handleSave() {
    const valor = parseFloat(form.valor);
    if (!valor || valor <= 0) { setError('Informe um valor válido.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        valor,
        formaPagamento: form.formaPagamento,
        aplicativo: form.aplicativo || undefined,
        data: toISOWithOffset(new Date(form.data)),
        observacao: form.observacao || undefined,
      };
      if (modal === 'edit' && editTarget) {
        const res = await corridasApi.update(editTarget._id, payload);
        setCorridas((prev) => prev.map((c) => c._id === editTarget._id ? res.data : c));
      } else {
        const res = await corridasApi.create(payload);
        setCorridas((prev) => [res.data, ...prev]);
      }
      setModal(null);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Erro ao salvar corrida.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Corrida) {
    if (!confirm(`Excluir corrida de ${fmtBRL(c.valor)}?`)) return;
    try {
      await corridasApi.delete(c._id);
      setCorridas((prev) => prev.filter((x) => x._id !== c._id));
    } catch {
      alert('Erro ao excluir corrida.');
    }
  }

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Corridas</h1>
          <p>Histórico completo de corridas</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-primary" onClick={openCreate}>
            <Icon name="plus" size={15} />Nova corrida
          </button>
        </div>
      </header>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <Kpi label="Corridas filtradas" value={String(filtered.length)} icon="list" tone="primary" footer={<span>de {corridas.length} no total</span>} />
        <Kpi label="Soma" value={fmtBRL(total)} valueColor="gain" icon="wallet" tone="gain" footer={<span>período completo</span>} />
        <Kpi label="Média" value={fmtBRL(filtered.length ? total / filtered.length : 0)} icon="route" footer={<span>por corrida</span>} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
          <div className="period-bar">
            {PAG_OPTIONS.map((o) => (
              <button key={o.id} className={filterPag === o.id ? 'active' : ''} onClick={() => { setFilterPag(o.id); setPage(1); }}>
                {o.label}
              </button>
            ))}
          </div>
          <div className="period-bar">
            {APP_OPTIONS.map((o) => (
              <button key={o.id} className={filterApp === o.id ? 'active' : ''} onClick={() => { setFilterApp(o.id); setPage(1); }}>
                {o.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Buscar por data, dia ou valor…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ flex: 1, minWidth: 200, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', background: '#FFF' }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          />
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
                <th>Pagamento</th>
                <th>Aplicativo</th>
                <th>Obs.</th>
                <th style={{ textAlign: 'right' }}>Valor</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const d = new Date(c.data);
                return (
                  <tr key={c._id}>
                    <td className="num">{String(d.getDate()).padStart(2, '0')}/{String(d.getMonth() + 1).padStart(2, '0')}/{d.getFullYear()}</td>
                    <td>{DOW_LABELS[d.getDay()]}</td>
                    <td className="num">{String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')}</td>
                    <td><Pill variant={c.formaPagamento}>{capitalize(c.formaPagamento)}</Pill></td>
                    <td>
                      {c.aplicativo
                        ? <Pill variant={c.aplicativo}>{c.aplicativo === '99taxi' ? '99Taxi' : 'Uber'}</Pill>
                        : <span style={{ color: 'var(--text-3)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--text-2)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.observacao || '—'}</td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{fmtBRL(c.valor)}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => openEdit(c)}>
                        <Icon name="edit" size={14} />
                      </button>
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--cost)' }} onClick={() => handleDelete(c)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr><td colSpan={8} className="empty-row">Nenhuma corrida encontrada</td></tr>
              )}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Página {page} de {totalPages} · {filtered.length} corridas</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>‹ Anterior</button>
              <button className="btn" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Próxima ›</button>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <Modal title={modal === 'create' ? 'Nova corrida' : 'Editar corrida'} onClose={() => setModal(null)}>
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
            <label>Forma de pagamento</label>
            <select className="form-select" value={form.formaPagamento} onChange={(e) => setForm((f) => ({ ...f, formaPagamento: e.target.value as CorridaForm['formaPagamento'] }))}>
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cartao">Cartão</option>
            </select>
          </div>

          <div className="form-group">
            <label>Aplicativo (opcional)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[{ id: 'uber', label: 'Uber' }, { id: '99taxi', label: '99Taxi' }].map((app) => (
                <button
                  key={app.id}
                  type="button"
                  className={`btn${form.aplicativo === app.id ? ' btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setForm((f) => ({ ...f, aplicativo: f.aplicativo === app.id ? '' : app.id as Aplicativo }))}
                >
                  {app.label}
                </button>
              ))}
            </div>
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

          <div className="form-group">
            <label>Observação (opcional)</label>
            <input
              className="form-input"
              type="text"
              placeholder="Observação…"
              maxLength={200}
              value={form.observacao}
              onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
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
