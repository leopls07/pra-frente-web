interface PillProps {
  variant?: 'pix' | 'dinheiro' | 'cartao' | 'combust' | 'uber' | '99taxi' | 'default';
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const VARIANT_CLASS: Record<string, string> = {
  '99taxi': 'taxi99',
};

export function Pill({ variant = 'default', children, style }: PillProps) {
  const cls = variant === 'default' ? '' : (VARIANT_CLASS[variant] ?? variant);
  return (
    <span className={`pill ${cls}`} style={style}>
      {children}
    </span>
  );
}
