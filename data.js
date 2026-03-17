// ===== DATOS HISTÓRICOS =====
// Fuentes: CAMMESA (consumo), INDEC (PBI), ENRE (usuarios y calidad)

const DATA = {
  years: [2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025],

  // CAMMESA - Consumo eléctrico residencial (GWh)
  // Fuente: Variables Relevantes del MEM - Resumen Anual
  consumo: [
    47200, 49800, 51300, 53100, 52800, 54600, 55900, 57200, 56800, 57100,
    55400, 60404, 63122, 65268, 65601, 66388
  ],

  // CAMMESA - Participación residencial en demanda total (%)
  partResidencial: [44, 45, 45, 46, 46, 46, 47, 47, 47, 47, 48, 47, 47, 47, 47, 47],

  // INDEC - PBI a precios constantes 2004 (millones de pesos)
  // Fuente: Cuentas Nacionales - Oferta y Demanda Global
  pbi: [
    672347, 713680, 706165, 722425, 703942, 720641, 698534,
    716240, 702180, 688230, 656100, 693800, 725810, 710000, 708130, 731700
  ],

  // ENRE - Usuarios categoría R5+ (alto consumo >1000 kWh/mes) en miles
  // Fuente: Informes ENRE + Resoluciones 101/2024 y 102/2024
  // Nota: Estimados con margen de incertidumbre (5-7% del total residencial ~4.5M usuarios)
  usuariosR5: [
    130, 138, 142, 148, 151, 155, 158, 162, 160, 158,
    149, 162, 170, 174, 176, 178
  ],

  // ENRE - SAIDI (System Average Interruption Duration Index) en horas/año
  // Fuente: Revisiones semestrales ENRE (Edenor + Edesur promedio)
  saidi: [
    18.2, 16.8, 17.4, 15.9, 19.2, 17.8, 16.4, 14.2, 15.6, 16.8,
    14.1, 13.2, 14.8, 13.6, 12.4, null
  ],

  // Proyecciones 2026-2030 por escenario (GWh)
  proyAnos: [2026, 2027, 2028, 2029, 2030],
  proyBase:      [67200, 68400, 69600, 71100, 72850],
  proyOptimista: [68100, 69800, 71500, 73400, 75500],
  proyPesimista: [66500, 66900, 67800, 68600, 69400],
};

// Variaciones anuales calculadas
DATA.consumoVar = DATA.consumo.map((v,i) => i===0 ? null : +((v/DATA.consumo[i-1]-1)*100).toFixed(1));
DATA.pbiVar = DATA.pbi.map((v,i) => i===0 ? null : +((v/DATA.pbi[i-1]-1)*100).toFixed(1));
