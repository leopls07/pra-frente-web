import type { PeriodId } from '../types';

export const DOW_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DOW_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MONTH_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const dow = x.getDay();
  x.setDate(x.getDate() - dow);
  return x;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function periodRange(today: Date, id: PeriodId): [Date, Date] {
  const t = startOfDay(today);
  switch (id) {
    case 'hoje': return [t, addDays(t, 1)];
    case 'semana': return [startOfWeek(t), addDays(startOfWeek(t), 7)];
    case 'semana_passada': return [addDays(startOfWeek(t), -7), startOfWeek(t)];
    case 'mes': return [startOfMonth(t), addMonths(startOfMonth(t), 1)];
    case 'mes_passado': return [addMonths(startOfMonth(t), -1), startOfMonth(t)];
    case '90d': return [addDays(t, -89), addDays(t, 1)];
    case 'all': return [new Date(2000, 0, 1), addDays(t, 1)];
    case 'custom': return [t, addDays(t, 1)]; // fallback; Dashboard overrides with customRange
  }
}

export function prevRange(today: Date, id: PeriodId): [Date, Date] {
  switch (id) {
    case 'hoje': { const [s] = periodRange(today, 'hoje'); return [addDays(s, -1), s]; }
    case 'semana': return periodRange(today, 'semana_passada');
    case 'semana_passada': { const [s] = periodRange(today, 'semana_passada'); return [addDays(s, -7), s]; }
    case 'mes': return periodRange(today, 'mes_passado');
    case 'mes_passado': { const [s] = periodRange(today, 'mes_passado'); return [addMonths(s, -1), s]; }
    case '90d': { const [s] = periodRange(today, '90d'); return [addDays(s, -90), s]; }
    case 'all': { const r = periodRange(today, 'all'); return r; } // no meaningful prev; Dashboard overrides
    case 'custom': { const r = periodRange(today, 'custom'); return r; } // Dashboard overrides
  }
}

export function fmtDateLong(d: Date): string {
  return `${DOW_LABELS[d.getDay()]}, ${d.getDate()} de ${MONTH_LONG[d.getMonth()]}`;
}

export function fmtRange(s: Date, e: Date): string {
  const last = new Date(e.getTime() - 1);
  if (sameDay(s, last)) return `${s.getDate()} de ${MONTH_SHORT[s.getMonth()]}`;
  if (s.getMonth() === last.getMonth() && s.getFullYear() === last.getFullYear()) {
    return `${s.getDate()}–${last.getDate()} ${MONTH_SHORT[s.getMonth()]}`;
  }
  return `${s.getDate()} ${MONTH_SHORT[s.getMonth()]} – ${last.getDate()} ${MONTH_SHORT[last.getMonth()]}`;
}

export function labelGoalSpan(period: PeriodId): string {
  if (period === 'hoje') return 'do dia';
  if (period === 'semana' || period === 'semana_passada') return 'da semana';
  if (period === 'mes' || period === 'mes_passado') return 'do mês';
  return 'do período';
}

export function shortGoalLabel(period: PeriodId): string {
  if (period === 'hoje') return 'da meta diária';
  if (period === 'semana' || period === 'semana_passada') return 'da meta semanal';
  if (period === 'mes' || period === 'mes_passado') return 'da meta mensal';
  return 'da meta';
}

export function parseDateLocal(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function dateToDayStr(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toISOWithOffset(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const hh = pad(Math.floor(Math.abs(off) / 60));
  const mm = pad(Math.abs(off) % 60);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${hh}:${mm}`;
}
