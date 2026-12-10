import { escapeHtml } from './utils.js';

export function renderBarChartSvg({
  data,
  labelKey = 'name',
  series,
  domainMax = 100,
  valueFormatter = (v) => `${v}`,
  showLegend = true,
}) {
  if (!data || data.length === 0) return '';

  const width = 640;
  const height = 260;
  const pad = { top: 18, right: 16, bottom: showLegend ? 46 : 28, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal =
    domainMax === 'auto'
      ? Math.max(
          10,
          ...data.flatMap((row) => series.map((s) => Number(row[s.key] || 0)))
        ) * 1.15
      : Number(domainMax);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));
  const groupW = plotW / data.length;
  const barGap = 4;
  const maxBarW = Math.min(28, (groupW * 0.72) / Math.max(1, series.length));

  const gridLines = ticks
    .map((tick) => {
      const y = pad.top + plotH - (tick / maxVal) * plotH;
      return `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748B" font-size="11" font-family="var(--font-mono)">
          ${escapeHtml(valueFormatter(tick))}
        </text>
      `;
    })
    .join('');

  const bars = data
    .map((row, idx) => {
      const groupCenter = pad.left + idx * groupW + groupW / 2;
      const totalBarsW = series.length * maxBarW + (series.length - 1) * barGap;
      const startX = groupCenter - totalBarsW / 2;

      const rects = series
        .map((s, sIdx) => {
          const val = Number(row[s.key] || 0);
          const barH = Math.max(2, (val / maxVal) * plotH);
          const x = startX + sIdx * (maxBarW + barGap);
          const y = pad.top + plotH - barH;
          const tip = `${row[labelKey]} · ${s.name}: ${valueFormatter(val)}`;
          return `
            <rect
              x="${x.toFixed(1)}"
              y="${y.toFixed(1)}"
              width="${maxBarW.toFixed(1)}"
              height="${barH.toFixed(1)}"
              rx="4"
              fill="${s.color}"
              data-chart-tip="${escapeHtml(tip)}"
              style="cursor:pointer;transition:opacity 0.15s ease;"
            />
          `;
        })
        .join('');

      const labelText = escapeHtml(String(row[labelKey] ?? ''));
      return `
        ${rects}
        <text x="${groupCenter.toFixed(1)}" y="${pad.top + plotH + 18}" text-anchor="middle" fill="#64748B" font-size="11">
          ${labelText}
        </text>
      `;
    })
    .join('');

  const legend = showLegend
    ? `<g transform="translate(${pad.left}, ${height - 10})">
        ${series
          .map((s, i) => {
            const xOffset = i * 145;
            return `
              <rect x="${xOffset}" y="-8" width="10" height="10" rx="2" fill="${s.color}" />
              <text x="${xOffset + 15}" y="1" fill="#475569" font-size="11">${escapeHtml(s.name)}</text>
            `;
          })
          .join('')}
      </g>`
    : '';

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="Bar chart">
      ${gridLines}
      ${bars}
      ${legend}
    </svg>
  `;
}

export function renderLineChartSvg({
  data,
  labelKey = 'label',
  series,
  domainMin = 0,
  domainMax = 100,
}) {
  if (!data || data.length === 0) return '';

  const width = 640;
  const height = 270;
  const pad = { top: 18, right: 20, bottom: 48, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const ticks = [0, 25, 50, 75, 100].filter((t) => t >= domainMin && t <= domainMax);
  const gridLines = ticks
    .map((tick) => {
      const y = pad.top + plotH - ((tick - domainMin) / (domainMax - domainMin)) * plotH;
      return `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748B" font-size="11">${tick}</text>
      `;
    })
    .join('');

  const xForIndex = (idx) => {
    if (data.length === 1) return pad.left + plotW / 2;
    return pad.left + (idx / (data.length - 1)) * plotW;
  };

  const yForVal = (val) =>
    pad.top + plotH - ((val - domainMin) / (domainMax - domainMin)) * plotH;

  const paths = series
    .map((s) => {
      const pts = data.map((d, idx) => ({
        x: xForIndex(idx),
        y: yForVal(Number(d[s.key] || 0)),
        val: Number(d[s.key] || 0),
        lbl: d[labelKey],
      }));
      const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const circles = pts
        .map(
          (p) => `
          <circle
            cx="${p.x.toFixed(1)}"
            cy="${p.y.toFixed(1)}"
            r="4.5"
            fill="${s.color}"
            stroke="#FFFFFF"
            stroke-width="1.5"
            data-chart-tip="${escapeHtml(`${p.lbl} · ${s.name}: ${p.val}%`)}"
            style="cursor:pointer;"
          />
        `
        )
        .join('');
      return `<path d="${pathD}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />${circles}`;
    })
    .join('');

  const xLabels = data
    .map(
      (d, idx) => `
      <text x="${xForIndex(idx).toFixed(1)}" y="${pad.top + plotH + 18}" text-anchor="middle" fill="#64748B" font-size="11">
        ${escapeHtml(String(d[labelKey] ?? ''))}
      </text>
    `
    )
    .join('');

  const legend = `
    <g transform="translate(${pad.left}, ${height - 10})">
      ${series
        .map((s, i) => {
          const xOffset = i * 165;
          return `
            <line x1="${xOffset}" y1="-3" x2="${xOffset + 14}" y2="-3" stroke="${s.color}" stroke-width="2.5" />
            <text x="${xOffset + 20}" y="1" fill="#475569" font-size="11">${escapeHtml(s.name)}</text>
          `;
        })
        .join('')}
    </g>
  `;

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="Line chart">
      ${gridLines}
      ${paths}
      ${xLabels}
      ${legend}
    </svg>
  `;
}

export function renderDonutChartSvg({ data, colors, valueFormatter = (v) => `${v}` }) {
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0);
  if (total <= 0) {
    // Render balanced ring if categories exist with $0 spend so user still sees category allocation
    const count = data.length || 1;
    const equalData = data.map((d) => ({ ...d, sliceVal: 1 }));
    return buildDonutSvg(equalData, count, colors, (d) => `${d.name}: ${valueFormatter(d.value)}`);
  }
  const normalized = data.map((d) => ({ ...d, sliceVal: Number(d.value || 0) }));
  return buildDonutSvg(normalized, total, colors, (d) => `${d.name}: ${valueFormatter(d.value)}`);
}

function buildDonutSvg(items, total, colors, tipFn) {
  const size = 220;
  const cx = 110;
  const cy = 110;
  const r = 68;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const segments = items
    .map((item, idx) => {
      const frac = item.sliceVal / total;
      const len = Math.max(0, frac * circumference - (items.length > 1 ? 3 : 0));
      const seg = `
        <circle
          cx="${cx}"
          cy="${cy}"
          r="${r}"
          fill="none"
          stroke="${colors[idx % colors.length]}"
          stroke-width="32"
          stroke-dasharray="${len.toFixed(2)} ${circumference.toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          transform="rotate(-90 ${cx} ${cy})"
          data-chart-tip="${escapeHtml(tipFn(item))}"
          style="cursor:pointer;"
        />
      `;
      offset += frac * circumference;
      return seg;
    })
    .join('');

  return `
    <svg class="chart-svg" viewBox="0 0 ${size} ${size}" style="max-height:14rem;" aria-label="Donut chart">
      ${segments}
    </svg>
  `;
}

export function bindChartTooltips(root = document) {
  let tooltipEl = document.getElementById('global-chart-tooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'global-chart-tooltip';
    tooltipEl.className = 'chart-tooltip hidden';
    document.body.appendChild(tooltipEl);
  }

  root.querySelectorAll('[data-chart-tip]').forEach((el) => {
    el.addEventListener('mouseenter', (e) => {
      tooltipEl.textContent = el.getAttribute('data-chart-tip') || '';
      tooltipEl.classList.remove('hidden');
      tooltipEl.style.left = `${e.clientX + 12}px`;
      tooltipEl.style.top = `${e.clientY - 28}px`;
    });
    el.addEventListener('mousemove', (e) => {
      tooltipEl.style.left = `${e.clientX + 12}px`;
      tooltipEl.style.top = `${e.clientY - 28}px`;
    });
    el.addEventListener('mouseleave', () => {
      tooltipEl.classList.add('hidden');
    });
  });
}
