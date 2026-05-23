import { Icon } from './Icon';

interface KpiProps {
  label: string;
  value: string;
  icon: string;
  tone?: 'default' | 'gain' | 'cost' | 'primary';
  valueColor?: 'gain' | 'cost' | '';
  footer?: React.ReactNode;
}

export function Kpi({ label, value, icon, tone = 'default', valueColor, footer }: KpiProps) {
  return (
    <div className="kpi">
      <div className="kpi-head">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-icon ${tone}`}>
          <Icon name={icon} size={16} />
        </div>
      </div>
      <div className={`kpi-value num ${valueColor || ''}`}>{value}</div>
      {footer && <div className="kpi-foot">{footer}</div>}
    </div>
  );
}
