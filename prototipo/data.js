/* Mock data — pra frente web dashboard
 * Realistic Brazilian taxi driver data, BRL values, last ~90 days.
 */
(function () {
  const TZ_OFFSET_MS = 0; // local

  // Deterministic PRNG so the data is stable across reloads
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(42);

  // Generate corridas + abastecimentos for the last 90 days.
  // "Today" is a fixed pretend day so demo behaves consistently.
  const today = new Date(2026, 4, 20, 14, 30, 0); // May 20, 2026
  const startBase = new Date(today);
  startBase.setDate(startBase.getDate() - 89);
  startBase.setHours(0, 0, 0, 0);

  const PAGAMENTOS = ['pix', 'dinheiro', 'cartao'];
  const PAG_W = { pix: 0.55, dinheiro: 0.25, cartao: 0.20 };

  // Per-weekday volume bias (0=Sun .. 6=Sat). Fri/Sat highest.
  const DOW_BIAS = [0.7, 0.9, 0.95, 1.0, 1.05, 1.3, 1.15];
  // Hour-of-day bias (0..23). Peaks at morning rush (7-9), lunch (12-13), evening (17-21), and Fri/Sat night (22-2).
  const HOUR_BIAS = [
    0.30, 0.20, 0.15, 0.10, 0.15, 0.30, // 0-5
    0.55, 0.95, 1.10, 0.90, 0.70, 0.85, // 6-11
    1.05, 0.95, 0.75, 0.70, 0.85, 1.15, // 12-17
    1.30, 1.25, 1.10, 1.00, 0.85, 0.60, // 18-23
  ];

  const corridas = [];
  const abastecimentos = [];

  for (let d = 0; d < 90; d++) {
    const day = new Date(startBase);
    day.setDate(day.getDate() + d);
    const dow = day.getDay();
    const dayBias = DOW_BIAS[dow];

    // Skip some "off" days (driver doesn't work every day)
    const offDay = rand() < 0.12;
    if (offDay) continue;

    // Number of corridas — roughly 8-22 per day with bias
    const baseN = 12 * dayBias + (rand() * 8 - 4);
    const nCorridas = Math.max(4, Math.round(baseN));

    for (let i = 0; i < nCorridas; i++) {
      // Pick an hour weighted by HOUR_BIAS
      let total = 0;
      const cum = HOUR_BIAS.map((b) => (total += b));
      const pick = rand() * total;
      let hour = 0;
      for (let h = 0; h < 24; h++) if (pick <= cum[h]) { hour = h; break; }
      const minute = Math.floor(rand() * 60);

      const date = new Date(day);
      date.setHours(hour, minute, 0, 0);

      // Valor: typical range 12-65 BRL with skew, occasional big trip up to 130
      const baseVal = 14 + rand() * 28 + (rand() < 0.10 ? rand() * 70 : 0);
      const valor = Math.round(baseVal * 100) / 100;

      // Forma pagamento by weighted random
      let r = rand();
      let pag = 'pix';
      if (r < PAG_W.pix) pag = 'pix';
      else if (r < PAG_W.pix + PAG_W.dinheiro) pag = 'dinheiro';
      else pag = 'cartao';

      corridas.push({
        id: 'c_' + d + '_' + i,
        valor,
        formaPagamento: pag,
        data: date.toISOString(),
        dow,
        hour,
      });
    }

    // Abastecimento ~every 4-6 days
    if ((d % 5) + Math.floor(rand() * 2) === 0 && d > 0) {
      const date = new Date(day);
      date.setHours(8 + Math.floor(rand() * 10), Math.floor(rand() * 60), 0, 0);
      const valor = Math.round((180 + rand() * 120) * 100) / 100; // R$180-300
      abastecimentos.push({
        id: 'a_' + d,
        valor,
        tipoCombustivel: rand() < 0.7 ? 'gasolina' : 'etanol',
        data: date.toISOString(),
      });
    }
  }

  // Force at least 18 abastecimentos
  while (abastecimentos.length < 18) {
    const d = Math.floor(rand() * 90);
    const day = new Date(startBase);
    day.setDate(day.getDate() + d);
    day.setHours(9 + Math.floor(rand() * 8), 0, 0, 0);
    abastecimentos.push({
      id: 'a_extra_' + abastecimentos.length,
      valor: Math.round((200 + rand() * 80) * 100) / 100,
      tipoCombustivel: rand() < 0.7 ? 'gasolina' : 'etanol',
      data: day.toISOString(),
    });
  }

  corridas.sort((a, b) => new Date(b.data) - new Date(a.data));
  abastecimentos.sort((a, b) => new Date(b.data) - new Date(a.data));

  const meta = {
    metaDiaria: 280,
    diasTrabalhoSemana: 6,
    metaSemanal: 280 * 6,
    metaMensal: 280 * 26,
  };

  const user = {
    name: 'Leonardo Souza',
    email: 'leonardo@prafrente.com.br',
  };

  window.PF_DATA = { corridas, abastecimentos, meta, user, today };
})();
