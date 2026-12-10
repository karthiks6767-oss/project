import Chart from 'chart.js/auto';

let chartSequence = 0;
const pendingCharts = new Map();
const mountedCharts = new Map();

function nextChartId() {
  chartSequence += 1;
  return `vpims-chart-${chartSequence}`;
}

export function renderBarChartSvg({
  data,
  labelKey = 'name',
  series,
  domainMax = 100,
  valueFormatter = (v) => `${v}`,
  showLegend = true,
}) {
  if (!data || data.length === 0) return '';

  const chartId = nextChartId();
  const labels = data.map((row) => String(row[labelKey] ?? ''));
  const suggestedMax = domainMax === 'auto' ? undefined : Number(domainMax);

  const datasets = series.map((s) => ({
    label: s.name,
    data: data.map((row) => Number(row[s.key] || 0)),
    backgroundColor: s.color,
    borderRadius: 4,
    maxBarThickness: 28,
    barPercentage: 0.72,
    categoryPercentage: 0.78,
  }));

  pendingCharts.set(chartId, {
    type: 'bar',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 220 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: showLegend,
          position: 'bottom',
          align: 'start',
          labels: {
            color: '#475569',
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'rectRounded',
            padding: 14,
            font: { family: '"Public Sans", sans-serif', size: 11, weight: '500' },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${valueFormatter(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: { family: '"Public Sans", sans-serif', size: 11 },
          },
        },
        y: {
          beginAtZero: true,
          ...(suggestedMax !== undefined ? { max: suggestedMax } : {}),
          border: { display: false, dash: [3, 3] },
          grid: { color: '#E2E8F0', tickLength: 0 },
          ticks: {
            color: '#64748B',
            font: { family: '"JetBrains Mono", monospace', size: 11 },
            callback: (val) => valueFormatter(Number(val)),
          },
        },
      },
    },
  });

  return `<canvas id="${chartId}" class="chart-canvas" aria-label="Bar chart"></canvas>`;
}

export function renderLineChartSvg({
  data,
  labelKey = 'label',
  series,
  domainMin = 0,
  domainMax = 100,
}) {
  if (!data || data.length === 0) return '';

  const chartId = nextChartId();
  const labels = data.map((row) => String(row[labelKey] ?? ''));
  const datasets = series.map((s) => ({
    label: s.name,
    data: data.map((row) => Number(row[s.key] || 0)),
    borderColor: s.color,
    backgroundColor: s.color,
    borderWidth: 2.5,
    pointRadius: 4.5,
    pointHoverRadius: 6,
    pointBackgroundColor: s.color,
    pointBorderColor: '#FFFFFF',
    pointBorderWidth: 1.5,
    tension: 0.25,
    fill: false,
  }));

  pendingCharts.set(chartId, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 220 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          align: 'start',
          labels: {
            color: '#475569',
            boxWidth: 14,
            boxHeight: 3,
            padding: 14,
            font: { family: '"Public Sans", sans-serif', size: 11, weight: '500' },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}%`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: { family: '"Public Sans", sans-serif', size: 11 },
          },
        },
        y: {
          min: domainMin,
          max: domainMax,
          border: { display: false, dash: [3, 3] },
          grid: { color: '#E2E8F0', tickLength: 0 },
          ticks: {
            stepSize: 25,
            color: '#64748B',
            font: { family: '"JetBrains Mono", monospace', size: 11 },
          },
        },
      },
    },
  });

  return `<canvas id="${chartId}" class="chart-canvas" aria-label="Line chart"></canvas>`;
}

export function renderDonutChartSvg({ data, colors, valueFormatter = (v) => `${v}` }) {
  if (!data || data.length === 0) return '';

  const chartId = nextChartId();
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const values = total <= 0 ? data.map(() => 1) : data.map((d) => Number(d.value || 0));

  pendingCharts.set(chartId, {
    type: 'doughnut',
    data: {
      labels: data.map((d) => String(d.name ?? '')),
      datasets: [
        {
          data: values,
          backgroundColor: data.map((_, idx) => colors[idx % colors.length]),
          borderColor: '#FFFFFF',
          borderWidth: 2,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      animation: { duration: 220 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const rawItem = data[ctx.dataIndex];
              return `${rawItem.name}: ${valueFormatter(rawItem.value)}`;
            },
          },
        },
      },
    },
  });

  return `<canvas id="${chartId}" class="chart-canvas" style="max-height:14rem;" aria-label="Donut chart"></canvas>`;
}

export function mountCharts(root = document) {
  for (const [id, instance] of mountedCharts.entries()) {
    if (!document.body.contains(instance.canvas)) {
      instance.destroy();
      mountedCharts.delete(id);
    }
  }

  root.querySelectorAll('canvas[id^="vpims-chart-"]').forEach((canvas) => {
    const config = pendingCharts.get(canvas.id);
    if (!config) return;
    pendingCharts.delete(canvas.id);

    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    const instance = new Chart(canvas, config);
    mountedCharts.set(canvas.id, instance);
  });
}

export const bindChartTooltips = mountCharts;
