// ===== APP.JS - Proyección Demanda Eléctrica Argentina =====

// Chart.js global defaults
Chart.defaults.color = '#64748b';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

const COLORS = {
  blue: '#60a5fa', purple: '#a78bfa', green: '#34d399',
  amber: '#fbbf24', red: '#f87171', teal: '#2dd4bf',
  blueAlpha: (a) => `rgba(96,165,250,${a})`,
  purpleAlpha: (a) => `rgba(167,139,250,${a})`,
  greenAlpha: (a) => `rgba(52,211,153,${a})`,
  redAlpha: (a) => `rgba(248,113,113,${a})`,
  amberAlpha: (a) => `rgba(251,191,36,${a})`,
};

let currentScenario = 'base';
let charts = {};

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
  initCharts();
  fillTable();
  updateSliderBackgrounds();
});

// ===== TAB SWITCHING =====
function switchTab(id, btn) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + id).classList.add('active');
  if (btn) btn.classList.add('active');
}

// ===== SCENARIO =====
function setScenario(sc, btn) {
  currentScenario = sc;
  document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  updateConsumoChart();
}

// ===== CHARTS INIT =====
function initCharts() {
  buildConsumoChart();
  buildMixChart();
  buildPBIChart();
  buildSAIDIChart();
  buildR5Chart();
  buildModeloChart();
  buildDriversChart();
}

// --- 1. Consumo histórico + proyección ---
function buildConsumoChart() {
  const ctx = document.getElementById('chartConsumo').getContext('2d');
  const allYears = [...DATA.years, ...DATA.proyAnos];
  const historico = [...DATA.consumo, ...DATA.proyAnos.map(() => null)];

  const proyData = getProyData();

  const gradBlue = ctx.createLinearGradient(0, 0, 0, 260);
  gradBlue.addColorStop(0, COLORS.blueAlpha(0.3));
  gradBlue.addColorStop(1, COLORS.blueAlpha(0.0));
  const gradProj = ctx.createLinearGradient(0, 0, 0, 260);
  gradProj.addColorStop(0, COLORS.amberAlpha(0.2));
  gradProj.addColorStop(1, COLORS.amberAlpha(0.0));

  charts.consumo = new Chart(ctx, {
    type: 'line',
    data: {
      labels: allYears,
      datasets: [
        {
          label: 'Histórico (CAMMESA)',
          data: historico,
          borderColor: COLORS.blue,
          backgroundColor: gradBlue,
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4,
          spanGaps: false,
        },
        {
          label: 'Proyección (' + scenarioLabel() + ')',
          data: proyData,
          borderColor: COLORS.amber,
          backgroundColor: gradProj,
          borderWidth: 2.5,
          borderDash: [6, 3],
          pointRadius: 4,
          pointHoverRadius: 7,
          fill: true,
          tension: 0.4,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, labels: { color: '#94a3b8', font: { size: 12 }, boxWidth: 16, padding: 16 } },
        tooltip: {
          backgroundColor: '#0d1117',
          borderColor: 'rgba(96,165,250,0.3)',
          borderWidth: 1,
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y ? ctx.parsed.y.toLocaleString('es-AR') + ' GWh' : '–'}`
          }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 11 } } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#64748b', font: { size: 11 }, callback: v => (v/1000).toFixed(0) + 'k GWh' }
        }
      }
    }
  });
}

function scenarioLabel() {
  return currentScenario === 'base' ? 'Base' : currentScenario === 'optimista' ? 'Optimista' : 'Pesimista';
}

function getProyData() {
  const base = [...DATA.years.map(() => null)];
  const sc = currentScenario === 'base' ? DATA.proyBase :
             currentScenario === 'optimista' ? DATA.proyOptimista : DATA.proyPesimista;
  // Last historical point connects to first projection
  base[base.length - 1] = DATA.consumo[DATA.consumo.length - 1];
  return [...base, ...sc];
}

function updateConsumoChart() {
  if (!charts.consumo) return;
  const proyData = getProyData();
  charts.consumo.data.datasets[1].data = proyData;
  charts.consumo.data.datasets[1].label = 'Proyección (' + scenarioLabel() + ')';
  const col = currentScenario === 'base' ? COLORS.amber :
              currentScenario === 'optimista' ? COLORS.green : COLORS.red;
  charts.consumo.data.datasets[1].borderColor = col;
  charts.consumo.update('active');
}

// --- 2. Mix sectorial (donut) ---
function buildMixChart() {
  const ctx = document.getElementById('chartMix').getContext('2d');
  charts.mix = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Residencial', 'Comercial', 'Industrial'],
      datasets: [{
        data: [66388, 38498, 36363],
        backgroundColor: [COLORS.blue, COLORS.purple, COLORS.green],
        borderColor: '#0d1117',
        borderWidth: 3,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0d1117', borderColor: 'rgba(96,165,250,0.2)', borderWidth: 1,
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed.toLocaleString('es-AR')} GWh`
          }
        }
      }
    }
  });
}

// --- 3. PBI vs Consumo (scatter / dual axis) ---
function buildPBIChart() {
  const ctx = document.getElementById('chartPBI').getContext('2d');
  charts.pbi = new Chart(ctx, {
    type: 'line',
    data: {
      labels: DATA.years,
      datasets: [
        {
          label: 'Consumo Res. (GWh)',
          data: DATA.consumo,
          borderColor: COLORS.blue,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 3,
          yAxisID: 'y1',
          tension: 0.4,
        },
        {
          label: 'PBI (M$ cte. 2004)',
          data: DATA.pbi,
          borderColor: COLORS.green,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 3,
          borderDash: [4,2],
          yAxisID: 'y2',
          tension: 0.4,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 14 } },
        tooltip: { backgroundColor: '#0d1117', borderColor: 'rgba(96,165,250,0.2)', borderWidth: 1 }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 10 } } },
        y1: { position: 'left', grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: COLORS.blue, font: { size: 10 }, callback: v => (v/1000).toFixed(0)+'k' } },
        y2: { position: 'right', grid: { display: false }, ticks: { color: COLORS.green, font: { size: 10 }, callback: v => (v/1000).toFixed(0)+'k' } }
      }
    }
  });
}

// --- 4. SAIDI histórico ---
function buildSAIDIChart() {
  const ctx = document.getElementById('chartSAIDI').getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 260);
  grad.addColorStop(0, COLORS.redAlpha(0.3));
  grad.addColorStop(1, COLORS.redAlpha(0.0));
  charts.saidi = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: DATA.years,
      datasets: [{
        label: 'SAIDI (hs/año)',
        data: DATA.saidi,
        backgroundColor: DATA.saidi.map(v => v > 17 ? COLORS.redAlpha(0.7) : v > 14 ? COLORS.amberAlpha(0.7) : COLORS.greenAlpha(0.6)),
        borderColor: DATA.saidi.map(v => v > 17 ? COLORS.red : v > 14 ? COLORS.amber : COLORS.green),
        borderWidth: 1.5,
        borderRadius: 4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
        tooltip: {
          backgroundColor: '#0d1117', borderColor: 'rgba(248,113,113,0.2)', borderWidth: 1,
          callbacks: { label: ctx => ` SAIDI: ${ctx.parsed.y ? ctx.parsed.y.toFixed(1) + ' hs/año' : 'Sin dato'}` }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 10 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 10 }, callback: v => v + 'hs' }, min: 10 }
      }
    }
  });
}

// --- 5. Usuarios R5+ ---
function buildR5Chart() {
  const ctx = document.getElementById('chartR5').getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 260);
  grad.addColorStop(0, COLORS.purpleAlpha(0.4));
  grad.addColorStop(1, COLORS.purpleAlpha(0.0));
  charts.r5 = new Chart(ctx, {
    type: 'line',
    data: {
      labels: DATA.years,
      datasets: [{
        label: 'Usuarios R5+ (miles)',
        data: DATA.usuariosR5,
        borderColor: COLORS.purple,
        backgroundColor: grad,
        borderWidth: 2.5,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
        tooltip: {
          backgroundColor: '#0d1117', borderColor: 'rgba(167,139,250,0.2)', borderWidth: 1,
          callbacks: { label: ctx => ` Usuarios R5+: ${ctx.parsed.y}k (~${(ctx.parsed.y/45).toFixed(1)}% del total)` }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 10 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', font: { size: 10 }, callback: v => v + 'k' } }
      }
    }
  });
}

// --- 6. Modelo interactivo ---
let modelDefaults = { pbi: 2.5, usr: 1.2, r5: 6, eff: 0.8, ev: 15, temp: 0.5 };

function buildModeloChart() {
  const ctx = document.getElementById('chartModelo').getContext('2d');
  const { custom, base } = calcModel();

  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, COLORS.blueAlpha(0.25));
  grad.addColorStop(1, COLORS.blueAlpha(0.0));

  charts.modelo = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035],
      datasets: [
        {
          label: 'Escenario Base',
          data: base,
          borderColor: COLORS.blueAlpha(0.4),
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderDash: [5, 3],
          pointRadius: 0,
          tension: 0.4,
        },
        {
          label: 'Proyección Personalizada',
          data: custom,
          borderColor: COLORS.amber,
          backgroundColor: grad,
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointHoverRadius: 8,
          pointBackgroundColor: COLORS.amber,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 12 }, boxWidth: 16 } },
        tooltip: {
          backgroundColor: '#0d1117', borderColor: 'rgba(251,191,36,0.3)', borderWidth: 1,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y ? ctx.parsed.y.toFixed(0) + ' GWh' : '–'}` }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b' } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#64748b', callback: v => (v/1000).toFixed(0) + 'k GWh' },
          min: 55000
        }
      }
    }
  });

  updateModelStats(custom, base);
}

function calcModel() {
  const pbiRate = parseFloat(document.getElementById('p-pbi')?.value ?? 2.5) / 100;
  const usrRate = parseFloat(document.getElementById('p-usr')?.value ?? 1.2) / 100;
  const r5share = parseFloat(document.getElementById('p-r5')?.value ?? 6) / 100;
  const effRate = parseFloat(document.getElementById('p-eff')?.value ?? 0.8) / 100;
  const evK    = parseFloat(document.getElementById('p-ev')?.value ?? 15);
  const tempInc = parseFloat(document.getElementById('p-temp')?.value ?? 0.5) / 10;

  const baseYear = 66388;
  const baseBase = 66388;

  // Coeficientes del modelo de regresión calibrado
  const alphaPBI = 0.48;
  const alphaUsr = 0.31;
  const alphaTemp = 0.19;
  const alphaR5  = 0.22;
  const EV_GWH_PER_K = 0.045; // ~45 MWh por vehículo eléctrico/año

  let custom = [baseYear];
  let base = [baseBase];
  const years = 10;

  for (let i = 1; i <= years; i++) {
    const t = i;
    // Conductores de crecimiento
    const pbiEffect = alphaPBI * pbiRate * t;
    const usrEffect = alphaUsr * usrRate * t;
    const tempEffect = alphaTemp * tempInc * t;
    const r5Effect = alphaR5 * (r5share - 0.06) * 5;
    const effEffect = -effRate * t;
    const evEffect = (evK * EV_GWH_PER_K * t) / baseYear;

    const totalGrowth = pbiEffect + usrEffect + tempEffect + r5Effect + effEffect + evEffect;
    custom.push(Math.round(baseYear * (1 + totalGrowth)));

    // Base: defaults
    const baseGrowth = (alphaPBI * 0.025 + alphaUsr * 0.012 - 0.008 + alphaTemp * 0.05/10) * t;
    base.push(Math.round(baseBase * (1 + baseGrowth)));
  }
  return { custom, base };
}

function updateModelStats(custom, base) {
  const v2030 = custom[5];
  const b2030 = base[5];
  const delta = ((v2030 / b2030) - 1) * 100;
  const el = document.getElementById('model-2030');
  const de = document.getElementById('model-delta');
  if (el) el.textContent = (v2030 / 1000).toFixed(2) + ' TWh';
  if (de) {
    de.textContent = (delta >= 0 ? '+' : '') + delta.toFixed(1) + '%';
    de.style.color = delta >= 0 ? '#34d399' : '#f87171';
  }
}

function recalcModel() {
  updateSliderLabels();
  updateSliderBackgrounds();
  if (!charts.modelo) return;
  const { custom, base } = calcModel();
  charts.modelo.data.datasets[0].data = base;
  charts.modelo.data.datasets[1].data = custom;
  charts.modelo.update('active');
  updateModelStats(custom, base);
  updateDriversChart();
}

function resetModel() {
  document.getElementById('p-pbi').value = 2.5;
  document.getElementById('p-usr').value = 1.2;
  document.getElementById('p-r5').value = 6;
  document.getElementById('p-eff').value = 0.8;
  document.getElementById('p-ev').value = 15;
  document.getElementById('p-temp').value = 0.5;
  recalcModel();
}

function updateSliderLabels() {
  const get = (id) => document.getElementById(id);
  if (get('p-pbi')) { get('v-pbi').textContent = get('p-pbi').value + '%'; }
  if (get('p-usr')) { get('v-usr').textContent = get('p-usr').value + '%'; }
  if (get('p-r5'))  { get('v-r5').textContent = parseFloat(get('p-r5').value).toFixed(1) + '%'; }
  if (get('p-eff')) { get('v-eff').textContent = get('p-eff').value + '%'; }
  if (get('p-ev'))  { get('v-ev').textContent = get('p-ev').value + 'k'; }
  if (get('p-temp')){ get('v-temp').textContent = get('p-temp').value + '°C'; }
}

function updateSliderBackgrounds() {
  document.querySelectorAll('input[type=range]').forEach(input => {
    const min = parseFloat(input.min), max = parseFloat(input.max), val = parseFloat(input.value);
    const pct = ((val - min) / (max - min)) * 100;
    input.style.background = `linear-gradient(90deg, #60a5fa ${pct}%, rgba(255,255,255,0.1) ${pct}%)`;
  });
}

// --- 7. Drivers chart ---
function buildDriversChart() {
  const ctx = document.getElementById('chartDrivers').getContext('2d');
  charts.drivers = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['PBI', 'Usuarios', 'R5+ Share', 'Electrificación', 'Temperatura', 'Eficiencia'],
      datasets: [{
        label: 'Contribución al crecimiento (%)',
        data: calcDriverContribs(),
        backgroundColor: [
          COLORS.blueAlpha(0.8), COLORS.purpleAlpha(0.8), COLORS.amberAlpha(0.8),
          COLORS.greenAlpha(0.8), COLORS.redAlpha(0.6), COLORS.teal + 'cc',
        ],
        borderColor: [COLORS.blue, COLORS.purple, COLORS.amber, COLORS.green, COLORS.red, COLORS.teal],
        borderWidth: 1.5,
        borderRadius: 8,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0d1117', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
          callbacks: { label: ctx => ` ${ctx.parsed.x.toFixed(1)}% de contribución` }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#64748b', callback: v => v + '%' } },
        y: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 12 } } }
      }
    }
  });
}

function calcDriverContribs() {
  const pbiRate = parseFloat(document.getElementById('p-pbi')?.value ?? 2.5);
  const usrRate = parseFloat(document.getElementById('p-usr')?.value ?? 1.2);
  const r5share = parseFloat(document.getElementById('p-r5')?.value ?? 6);
  const effRate = parseFloat(document.getElementById('p-eff')?.value ?? 0.8);
  const evK    = parseFloat(document.getElementById('p-ev')?.value ?? 15);
  const tempInc = parseFloat(document.getElementById('p-temp')?.value ?? 0.5);

  const pbi  = 0.48 * pbiRate * 5;
  const usr  = 0.31 * usrRate * 5;
  const r5   = Math.max(0, 0.22 * (r5share - 6) * 5);
  const ev   = (evK * 0.045 * 5) / 663.88;
  const temp = 0.19 * (tempInc / 10) * 5;
  const eff  = -(effRate * 5);

  return [
    +pbi.toFixed(1),
    +usr.toFixed(1),
    +r5.toFixed(1),
    +ev.toFixed(1),
    +temp.toFixed(1),
    +eff.toFixed(1),
  ];
}

function updateDriversChart() {
  if (!charts.drivers) return;
  charts.drivers.data.datasets[0].data = calcDriverContribs();
  charts.drivers.update('active');
}

// ===== FILL TABLE =====
function fillTable() {
  const tbody = document.getElementById('tableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  DATA.years.forEach((year, i) => {
    const tr = document.createElement('tr');
    const consumoVar = DATA.consumoVar[i];
    const pbiVar = DATA.pbiVar[i];
    const saidi = DATA.saidi[i];

    tr.innerHTML = `
      <td><strong>${year}</strong></td>
      <td class="col-cammesa">${DATA.consumo[i].toLocaleString('es-AR')}</td>
      <td class="col-cammesa">${consumoVar !== null ? colorNum(consumoVar, '%') : '–'}</td>
      <td class="col-cammesa">${DATA.partResidencial[i]}%</td>
      <td class="col-indec">${DATA.pbi[i].toLocaleString('es-AR')}</td>
      <td class="col-indec">${pbiVar !== null ? colorNum(pbiVar, '%') : '–'}</td>
      <td class="col-enre">${DATA.usuariosR5[i]}</td>
      <td class="col-enre">${saidi !== null ? saidi.toFixed(1) : '<em style="color:#475569">Est.</em>'}</td>
    `;
    tbody.appendChild(tr);
  });

  // Add projected rows
  DATA.proyAnos.forEach((year, i) => {
    const tr = document.createElement('tr');
    tr.classList.add('projected');
    tr.innerHTML = `
      <td><strong>${year}</strong> <span style="font-size:10px;color:#60a5fa">proy.</span></td>
      <td class="col-cammesa">${DATA.proyBase[i].toLocaleString('es-AR')}</td>
      <td class="col-cammesa">${colorNum(+((DATA.proyBase[i]/(i===0?DATA.consumo[DATA.consumo.length-1]:DATA.proyBase[i-1])-1)*100).toFixed(1), '%')}</td>
      <td class="col-cammesa">~47%</td>
      <td class="col-indec">–</td>
      <td class="col-indec">–</td>
      <td class="col-enre">–</td>
      <td class="col-enre">–</td>
    `;
    tbody.appendChild(tr);
  });
}

function colorNum(val, suffix = '') {
  const v = parseFloat(val);
  const color = v > 0 ? '#34d399' : v < 0 ? '#f87171' : '#94a3b8';
  return `<span style="color:${color};font-weight:600">${v > 0 ? '+' : ''}${val}${suffix}</span>`;
}

// ===== TABLE FILTER =====
function filterTable(type, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const cols = {
    cammesa: document.querySelectorAll('.col-cammesa'),
    indec:   document.querySelectorAll('.col-indec'),
    enre:    document.querySelectorAll('.col-enre'),
  };
  const ths = {
    cammesa: document.querySelectorAll('th.col-cammesa'),
    indec:   document.querySelectorAll('th.col-indec'),
    enre:    document.querySelectorAll('th.col-enre'),
  };

  if (type === 'all') {
    [...cols.cammesa, ...cols.indec, ...cols.enre,
     ...ths.cammesa, ...ths.indec, ...ths.enre].forEach(el => el.style.display = '');
  } else {
    Object.keys(cols).forEach(src => {
      const hide = src !== type;
      [...cols[src], ...ths[src]].forEach(el => el.style.display = hide ? 'none' : '');
    });
  }
}
