import { Icon } from './Icon';

interface InsightProps {
  icon: string;
  tone: 'primary' | 'gain' | 'cost' | 'info';
  title: string;
  text: React.ReactNode;
}

export function Insight({ icon, tone, title, text }: InsightProps) {
  return (
    <div className="insight">
      <div className={`insight-icon ${tone}`}>
        <Icon name={icon} size={16} />
      </div>
      <div>
        <div className="insight-title">{title}</div>
        <div className="insight-text">{text}</div>
      </div>
    </div>
  );
}
