import Chart from 'chart.js/auto';
import { isDarkTheme } from './theme.js';

let chartSequence = 0;
const pendingCharts = new Map();
const mountedCharts = new Map();

function nextChartId() {
  chartSequence += 1;
  return `vpims-chart-${chartSequence}`;
}

function getChartThemeTokens() {
  const dark = isDarkTheme();
  return {
    dark,
    legendColor: dark ? '#CBD5E1' : '#475569',
    tickColor: dark ? '#94A3B8' : '#64748B',
    gridColor: dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.24)',
    tooltipBg: dark ? '#1E293B' : '#0F172A',
    tooltipBorder: dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(255, 255, 255, 0.08)',
    tooltipTitle: '#F8FAFC',
    tooltipBody: '#E2E8F0',
    surfaceBorder: dark ? '#111827' : '#FFFFFF',
  };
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
  const t = getChartThemeTokens();

  const datasets = series.map((s) => ({
    label: s.name,
    data: data.map((row) => Number(row[s.key] || 0)),
    backgroundColor: t.dark && s.darkColor ? s.darkColor : s.color,
    borderRadius: 5,
    maxBarThickness: 26,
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
            color: t.legendColor,
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'rectRounded',
            padding: 14,
            font: { family: '"Public Sans", sans-serif', size: 11, weight: '500' },
          },
        },
        tooltip: {
          backgroundColor: t.tooltipBg,
          borderColor: t.tooltipBorder,
          borderWidth: 1,
          titleColor: t.tooltipTitle,
          bodyColor: t.tooltipBody,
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
            color: t.tickColor,
            font: { family: '"Public Sans", sans-serif', size: 11 },
          },
        },
        y: {
          beginAtZero: true,
          ...(suggestedMax !== undefined ? { max: suggestedMax } : {}),
          border: { display: false, dash: [3, 3] },
          grid: { color: t.gridColor, tickLength: 0 },
          ticks: {
            color: t.tickColor,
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
  const t = getChartThemeTokens();

  const datasets = series.map((s) => {
    const color = t.dark && s.darkColor ? s.darkColor : s.color;
    return {
      label: s.name,
      data: data.map((row) => Number(row[s.key] || 0)),
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.5,
      pointRadius: 4.5,
      pointHoverRadius: 6,
      pointBackgroundColor: color,
      pointBorderColor: t.surfaceBorder,
      pointBorderWidth: 1.5,
      tension: 0.25,
      fill: false,
    };
  });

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
            color: t.legendColor,
            boxWidth: 14,
            boxHeight: 3,
            padding: 14,
            font: { family: '"Public Sans", sans-serif', size: 11, weight: '500' },
          },
        },
        tooltip: {
          backgroundColor: t.tooltipBg,
          borderColor: t.tooltipBorder,
          borderWidth: 1,
          titleColor: t.tooltipTitle,
          bodyColor: t.tooltipBody,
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
            color: t.tickColor,
            font: { family: '"Public Sans", sans-serif', size: 11 },
          },
        },
        y: {
          min: domainMin,
          max: domainMax,
          border: { display: false, dash: [3, 3] },
          grid: { color: t.gridColor, tickLength: 0 },
          ticks: {
            stepSize: 25,
            color: t.tickColor,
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
  const t = getChartThemeTokens();

  pendingCharts.set(chartId, {
    type: 'doughnut',
    data: {
      labels: data.map((d) => String(d.name ?? '')),
      datasets: [
        {
          data: values,
          backgroundColor: data.map((_, idx) => colors[idx % colors.length]),
          borderColor: t.surfaceBorder,
          borderWidth: 2,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      animation: { duration: 220 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: t.tooltipBg,
          borderColor: t.tooltipBorder,
          borderWidth: 1,
          titleColor: t.tooltipTitle,
          bodyColor: t.tooltipBody,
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
