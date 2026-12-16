(() => {
    'use strict';

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderLineChart(container, points, opts = {}) {
        if (!container) return;
        const unit = opts.unit || 'kg';
        const color = opts.color || '#10b981';
        const goalValue = (opts.goalValue !== null && opts.goalValue !== undefined && !isNaN(opts.goalValue)) ? Number(opts.goalValue) : null;
        const emptyText = opts.emptyText || 'Aggiungi almeno 2 misurazioni per vedere il grafico.';

        if (!points || points.length === 0) {
            container.innerHTML = `<div class="py-10 text-center text-xs text-faint-theme">${escapeHtml(emptyText)}</div>`;
            return;
        }

        const W = 560;
        const H = 210;
        const padL = 44;
        const padR = 18;
        const padT = 22;
        const padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const values = points.map(p => Number(p.value) || 0);
        if (goalValue !== null) values.push(goalValue);

        let minVal = Math.min(...values);
        let maxVal = Math.max(...values);
        if (minVal === maxVal) {
            minVal = Math.max(0, minVal - 5);
            maxVal = maxVal + 5;
        } else {
            const margin = (maxVal - minVal) * 0.16;
            minVal = Math.max(0, minVal - margin);
            maxVal = maxVal + margin;
        }

        const getX = (i) => points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
        const getY = (v) => padT + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;

        const coords = points.map((p, i) => ({
            x: getX(i),
            y: getY(Number(p.value) || 0),
            label: p.label || '',
            value: Number(p.value) || 0,
            sub: p.sub || ''
        }));

        const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
        const areaD = coords.length > 1
            ? `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
            : '';

        const gridSteps = 4;
        let gridHtml = '';
        for (let i = 0; i <= gridSteps; i++) {
            const ratio = i / gridSteps;
            const y = padT + plotH - ratio * plotH;
            const val = minVal + ratio * (maxVal - minVal);
            const labelVal = val >= 100 ? Math.round(val) : Math.round(val * 10) / 10;
            gridHtml += `
                <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3" />
                <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="currentColor" fill-opacity="0.5" font-size="10">${labelVal}</text>
            `;
        }

        let goalHtml = '';
        if (goalValue !== null && goalValue >= minVal && goalValue <= maxVal) {
            const gy = getY(goalValue);
            goalHtml = `
                <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5 4" />
                <text x="${W - padR}" y="${(gy - 5).toFixed(1)}" text-anchor="end" fill="#fbbf24" font-size="10" font-weight="600">Obiettivo ${goalValue} ${escapeHtml(unit)}</text>
            `;
        }

        // X axis labels (max 5 evenly spaced)
        const maxLabels = Math.min(points.length, 5);
        const labelIndices = new Set();
        if (points.length <= 5) {
            points.forEach((_, idx) => labelIndices.add(idx));
        } else {
            for (let k = 0; k < maxLabels; k++) {
                labelIndices.add(Math.round((k / (maxLabels - 1)) * (points.length - 1)));
            }
        }
        const xLabelsHtml = Array.from(labelIndices).map(idx => {
            const c = coords[idx];
            return `<text x="${c.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="currentColor" fill-opacity="0.5" font-size="10">${escapeHtml(c.label)}</text>`;
        }).join('');

        const gradId = 'grad_' + Math.random().toString(36).slice(2, 8);
        const dotsHtml = coords.map((c, idx) => `
            <g class="chart-dot-group cursor-pointer" data-idx="${idx}">
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="14" fill="transparent"></circle>
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${color}" stroke="#0b0f19" stroke-width="2"></circle>
            </g>
        `).join('');

        container.innerHTML = `
            <div class="relative">
                <div class="chart-tooltip hidden absolute z-20 pointer-events-none px-2.5 py-1.5 rounded-xl bg-slate-900/95 border border-white/15 text-xs shadow-xl text-white whitespace-nowrap"></div>
                <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none overflow-visible">
                    <defs>
                        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="${color}" stop-opacity="0.32" />
                            <stop offset="100%" stop-color="${color}" stop-opacity="0.01" />
                        </linearGradient>
                    </defs>
                    ${gridHtml}
                    ${goalHtml}
                    ${areaD ? `<path d="${areaD}" fill="url(#${gradId})" />` : ''}
                    ${coords.length > 1 ? `<path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />` : ''}
                    ${xLabelsHtml}
                    ${dotsHtml}
                </svg>
            </div>
        `;

        const tooltipEl = container.querySelector('.chart-tooltip');
        const svgEl = container.querySelector('svg');
        container.querySelectorAll('.chart-dot-group').forEach(dot => {
            const showTip = () => {
                const idx = parseInt(dot.dataset.idx, 10);
                const c = coords[idx];
                if (!c || !tooltipEl || !svgEl) return;
                tooltipEl.innerHTML = `
                    <div class="font-bold">${c.value} ${escapeHtml(unit)}</div>
                    <div class="text-[10px] text-slate-300">${escapeHtml(c.label)}${c.sub ? ' · ' + escapeHtml(c.sub) : ''}</div>
                `;
                const leftPct = Math.min(82, Math.max(18, (c.x / W) * 100));
                const topPct = Math.max(4, (c.y / H) * 100 - 18);
                tooltipEl.style.left = `${leftPct}%`;
                tooltipEl.style.top = `${topPct}%`;
                tooltipEl.style.transform = 'translate(-50%, -100%)';
                tooltipEl.classList.remove('hidden');
            };
            dot.addEventListener('mouseenter', showTip);
            dot.addEventListener('click', (e) => { e.stopPropagation(); showTip(); });
        });

        svgEl?.addEventListener('mouseleave', () => tooltipEl?.classList.add('hidden'));
    }

    function renderBarChart(container, bars, opts = {}) {
        if (!container) return;
        const unit = opts.unit || '';
        const color = opts.color || '#6366f1';
        const emptyText = opts.emptyText || 'Nessun dato disponibile.';

        if (!bars || bars.length === 0) {
            container.innerHTML = `<div class="py-10 text-center text-xs text-faint-theme">${escapeHtml(emptyText)}</div>`;
            return;
        }

        const W = 560;
        const H = 190;
        const padL = 36;
        const padR = 14;
        const padT = 22;
        const padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const maxVal = Math.max(1, ...bars.map(b => Number(b.value) || 0));
        const stepW = plotW / bars.length;
        const barW = Math.min(34, stepW * 0.58);

        const barsHtml = bars.map((b, i) => {
            const val = Number(b.value) || 0;
            const h = Math.max(val > 0 ? 4 : 0, (val / maxVal) * plotH);
            const x = padL + i * stepW + (stepW - barW) / 2;
            const y = padT + plotH - h;
            return `
                <g class="bar-group cursor-pointer" data-idx="${i}">
                    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${b.color || color}" fill-opacity="${val > 0 ? '0.88' : '0.15'}" />
                    ${val > 0 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="currentColor" fill-opacity="0.75" font-size="10" font-weight="700">${val}${escapeHtml(unit)}</text>` : ''}
                    <text x="${(x + barW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="10">${escapeHtml(b.label)}</text>
                </g>
            `;
        }).join('');

        container.innerHTML = `
            <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none overflow-visible">
                <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.12" />
                ${barsHtml}
            </svg>
        `;
    }

    window.GymCharts = {
        renderLineChart,
        renderBarChart
    };
})();
