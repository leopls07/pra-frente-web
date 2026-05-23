import { fmtBRL } from '../../utils/format';

interface StackedItem { label: string; value: number; color: string; }

interface StackedRatioProps { items: StackedItem[]; total: number; }

export function StackedRatio({ items, total }: StackedRatioProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', height: 14, borderRadius: 8, overflow: 'hidden', background: '#F4F2EC' }}>
        {items.map((it, i) => {
          const w = total > 0 ? (it.value / total) * 100 : 0;
          return (
            <div
              key={i}
              style={{ width: `${w}%`, background: it.color, transition: 'width 300ms ease' }}
              title={`${it.label}: ${fmtBRL(it.value)}`}
            />
          );
        })}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it, i) => {
          const pct = total > 0 ? (it.value / total) * 100 : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: it.color, flexShrink: 0 }} />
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
