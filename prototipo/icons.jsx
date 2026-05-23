/* icons.jsx — Small line-icon set for Pra Frente dashboard
 * Stroke-based, 1.75px, rounded, matching Ionicons "outline" feel.
 */
function Icon({ name, size = 18, color = 'currentColor', stroke = 1.75 }) {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'home': return <svg {...props}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></svg>;
    case 'stats': return <svg {...props}><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>;
    case 'car': return <svg {...props}><path d="M3 13l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5" /><rect x="2" y="13" width="20" height="6" rx="2" /><circle cx="7" cy="19" r="1.4" fill={color} /><circle cx="17" cy="19" r="1.4" fill={color} /></svg>;
    case 'fuel': return <svg {...props}><path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" /><path d="M3 21h12" /><path d="M14 9h3a2 2 0 0 1 2 2v6a2 2 0 0 0 2 2" /><path d="M17 5l2 2" /></svg>;
    case 'target': return <svg {...props}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill={color} /></svg>;
    case 'flag': return <svg {...props}><path d="M5 21V4" /><path d="M5 4h12l-2 4 2 4H5" /></svg>;
    case 'settings': return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
    case 'list': return <svg {...props}><path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" /><circle cx="4" cy="6" r="1.2" fill={color} /><circle cx="4" cy="12" r="1.2" fill={color} /><circle cx="4" cy="18" r="1.2" fill={color} /></svg>;
    case 'bell': return <svg {...props}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>;
    case 'arrowUp': return <svg {...props}><path d="M5 12l7-7 7 7" /><path d="M12 19V5" /></svg>;
    case 'arrowDown': return <svg {...props}><path d="M5 12l7 7 7-7" /><path d="M12 5v14" /></svg>;
    case 'trend': return <svg {...props}><path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" /></svg>;
    case 'trendDown': return <svg {...props}><path d="M3 7l6 6 4-4 8 8" /><path d="M14 17h7v-7" /></svg>;
    case 'cash': return <svg {...props}><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9h.01" /><path d="M18 15h.01" /></svg>;
    case 'wallet': return <svg {...props}><path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M16 12h4" /><circle cx="17" cy="12" r="1.2" fill={color} /></svg>;
    case 'clock': return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case 'calendar': return <svg {...props}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18" /><path d="M8 3v4" /><path d="M16 3v4" /></svg>;
    case 'spark': return <svg {...props}><path d="M12 3v3" /><path d="M12 18v3" /><path d="M3 12h3" /><path d="M18 12h3" /><path d="M6 6l2 2" /><path d="M16 16l2 2" /><path d="M6 18l2-2" /><path d="M16 8l2-2" /></svg>;
    case 'share': return <svg {...props}><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" /><path d="M16 6l-4-4-4 4" /><path d="M12 2v14" /></svg>;
    case 'download': return <svg {...props}><path d="M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /><path d="M7 11l5 5 5-5" /><path d="M12 16V3" /></svg>;
    case 'plus': return <svg {...props}><path d="M12 5v14" /><path d="M5 12h14" /></svg>;
    case 'check': return <svg {...props}><path d="M4 12l5 5L20 6" /></svg>;
    case 'pix': return <svg {...props}><path d="M5 12l4-4 3 3 3-3 4 4-4 4-3-3-3 3z" /></svg>;
    case 'card': return <svg {...props}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M6 15h4" /></svg>;
    case 'route': return <svg {...props}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6H14a4 4 0 0 1 0 8H10a4 4 0 0 0 0 8h5.5" /></svg>;
    case 'sunny': return <svg {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>;
    case 'moon': return <svg {...props}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>;
    default: return <svg {...props}><circle cx="12" cy="12" r="9" /></svg>;
  }
}
window.PFIcon = Icon;
