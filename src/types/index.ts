export interface User {
  id?: string;
  name: string;
  email: string;
}

export type Aplicativo = 'uber' | '99taxi';

export interface Corrida {
  _id: string;
  userId: string;
  userEmail: string;
  valor: number;
  formaPagamento: 'pix' | 'dinheiro' | 'cartao';
  aplicativo?: Aplicativo;
  data: string;
  observacao?: string;
}

export interface Abastecimento {
  _id: string;
  userId: string;
  userEmail: string;
  valor: number;
  tipoCombustivel: 'gasolina' | 'etanol';
  data: string;
}

export interface Meta {
  _id?: string;
  userId?: string;
  metaDiaria: number;
  diasTrabalhoSemana: number;
  metaSemanal: number;
  metaMensal: number;
  metaSemanalEditada?: boolean;
  metaMensalEditada?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface ResumoResponse {
  hoje: PeriodSummary;
  semana: PeriodSummary;
  mes: PeriodSummary;
}

export interface PeriodSummary {
  ganho_bruto: number;
  total_abastecimento: number;
  lucro_liquido: number;
  total_corridas: number;
}

export interface DetalhadoResponse {
  ganho_bruto: number;
  total_abastecimento: number;
  lucro_liquido: number;
  total_corridas: number;
  dias_trabalhados: number;
  media_por_corrida: number;
  media_por_dia: number;
  por_pagamento: { pix: number; dinheiro: number; cartao: number };
  dias_meta_batida: number | null;
}

export type PeriodId = 'hoje' | 'semana' | 'semana_passada' | 'mes' | 'mes_passado' | '90d' | 'all' | 'custom';
