// StatsManager.js

import { t, tv } from './i18n.js';

export class StatsManager {
    constructor(dataManager) {
        this.dataManager = dataManager;
        this.chartStan = null;
        this.chartKlasa = null;
        this.chartStab = null;
        this.chartTyp = null;
        this.bindEvents();
    }

    bindEvents() {
        const statsBtn = document.getElementById('statsBtn');
        const statsModal = document.getElementById('statsModal');
        const closeIcon = document.getElementById('closeStatsIcon');

        if (statsBtn) {
            statsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (statsModal) statsModal.style.display = 'flex';
                this.renderCharts();
            });
        }

        if (closeIcon) {
            closeIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                if (statsModal) statsModal.style.display = 'none';
            });
        }
        
        if (statsModal) {
            statsModal.addEventListener('click', (e) => {
                if (e.target === statsModal) statsModal.style.display = 'none';
            });
        }
    }

    async renderCharts() {
        const data = this.dataManager.allMarkersData;
        if (data.length === 0) return;

        let Chart;
        try {
            const module = await import('chart.js/auto');
            Chart = module.default || module;
        } catch(e) {
            console.error("Error loading Chart.js:", e);
            return;
        }

        const textColor = getComputedStyle(document.body).getPropertyValue('--text-muted').trim() || '#6b7280';
        const borderColor = getComputedStyle(document.body).getPropertyValue('--bg-panel').trim() || '#ffffff';
        const gridColor = getComputedStyle(document.body).getPropertyValue('--border-color').trim() || '#e5e7eb';
        
        Chart.defaults.color = textColor;
        Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';

        const countsStan = { 'Dobry': 0, 'Uszkodzony': 0, 'Zniszczony': 0 };
        const countsKlasa = {
            'Fundamentalna': 0, 'Bazowa': 0, 'Szczegółowa pozioma': 0, 
            'Szczegółowa wysokościowa': 0, 'Pomiarowa': 0, 'Inne': 0
        };
        const countsStab = {};
        const countsTyp = {};
        let preservedPoints = 0;

        data.forEach(item => {
            const props = item.props;

            const stan = String(props.stan_znaku || '').toLowerCase();
            if (stan.includes('dobry')) { countsStan['Dobry']++; preservedPoints++; }
            else if (stan.includes('uszkodzony')) countsStan['Uszkodzony']++;
            else countsStan['Zniszczony']++;

            let klasa = String(props.klasa_punktu || '').toLowerCase();
            if (klasa.includes('fundamentalna')) countsKlasa['Fundamentalna']++;
            else if (klasa.includes('bazowa')) countsKlasa['Bazowa']++;
            else if (klasa.includes('szczegółowa') && (klasa.includes('wysokościowa') || klasa.includes('wysokosciowa') || klasa.includes('bez znaku'))) {
                countsKlasa['Szczegółowa wysokościowa']++;
            }
            else if (klasa.includes('szczegółowa')) countsKlasa['Szczegółowa pozioma']++;
            else if (klasa.includes('pomiarowa')) countsKlasa['Pomiarowa']++;
            else countsKlasa['Inne']++;

            let stabRaw = String(props.rodzaj_stabilizacji || props.notatka || '').trim();
            let stab = '-';
            if (stabRaw && stabRaw !== '-' && stabRaw.toLowerCase() !== 'brak') {
                stab = tv(stabRaw);
                stab = stab.charAt(0).toUpperCase() + stab.slice(1);
            } else {
                stab = t('no_data');
            }
            countsStab[stab] = (countsStab[stab] || 0) + 1;

            let typRaw = String(props.typ_znaku || '').trim();
            let typ = '-';
            if (typRaw && typRaw !== '-' && typRaw.toLowerCase() !== 'brak') {
                typ = tv(typRaw);
                typ = typ.charAt(0).toUpperCase() + typ.slice(1);
            } else {
                typ = t('no_data');
            }
            countsTyp[typ] = (countsTyp[typ] || 0) + 1;
        });

        const totalPoints = data.length;
        document.getElementById('statTotal').innerText = totalPoints;
        const percent = totalPoints > 0 ? Math.round((preservedPoints / totalPoints) * 100) : 0;
        document.getElementById('statPreserved').innerText = `${percent}%`;

        [this.chartStan, this.chartKlasa, this.chartStab, this.chartTyp].forEach(c => { if(c) c.destroy(); });

        const splitText = (text) => {
            if (typeof text !== 'string' || text.length <= 18) return text;
            
            if (text.includes("Podstawowa fundamentalna")) return ["Podstawowa fundamentalna", "pozioma"];
            if (text.includes("Primary fundamental")) return ["Primary fundamental", "horizontal"];
            if (text.includes("Podstawowa bazowa")) return ["Podstawowa bazowa", "wysokościowa"];
            if (text.includes("Primary base")) return ["Primary base", "vertical"];
            
            const words = text.split(' ');
            if (words.length > 2 && text.length > 25) {
                const mid = Math.ceil(words.length / 2);
                return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
            }
            return text;
        };

        const tooltipConfigBar = {
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            titleFont: { size: 12 },
            bodyFont: { size: 13, weight: 'bold' },
            padding: 10,
            cornerRadius: 6,
            displayColors: false,
            callbacks: {
                title: function(context) {
                    let label = context[0].label || '';
                    if (Array.isArray(label)) return label.join(' ');
                    return label.replace(/,/g, ' '); 
                },
                label: function(context) {
                    const val = context.raw;
                    const pct = Math.round((val / totalPoints) * 100);
                    return `${val} pkt (${pct}%)`;
                }
            }
        };

        const getBarOptions = () => ({
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: { legend: { display: false }, tooltip: tooltipConfigBar },
            layout: { padding: { left: 0, right: 20 } },
            scales: {
                x: { beginAtZero: true, grid: { color: gridColor }, ticks: { precision: 0 } },
                y: { grid: { display: false }, ticks: { font: { size: 11 }, autoSkip: false } }
            }
        });

        const getTopN = (countsObj, n) => {
            const sorted = Object.entries(countsObj).sort((a, b) => b[1] - a[1]);
            const top = sorted.slice(0, n);
            const others = sorted.slice(n).reduce((sum, val) => sum + val[1], 0);
            if (others > 0) top.push([t('layer_inne') || 'Inne', others]);
            return {
                labels: top.map(item => splitText(item[0])),
                data: top.map(item => item[1])
            };
        };

        const barColors = ['#3b82f6', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#9ca3af'];

        const labelsStan = Object.keys(countsStan).map(k => {
            if (k === 'Dobry') return t('stat_good');
            if (k === 'Uszkodzony') return t('stat_dmg');
            return t('stat_dest');
        });

        this.chartStan = new Chart(document.getElementById('chartStan').getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: labelsStan,
                datasets: [{
                    data: Object.values(countsStan),
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 2, borderColor: borderColor
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: {
                    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
                    tooltip: tooltipConfigBar
                }
            }
        });

        const finalKlasaLabels = [];
        const finalKlasaData = [];
        Object.keys(countsKlasa).forEach(k => {
            if (countsKlasa[k] > 0) {
                let label = '';
                if (k === 'Fundamentalna') label = t('stat_fund');
                else if (k === 'Bazowa') label = t('stat_base');
                else if (k === 'Szczegółowa pozioma') label = t('stat_det_hor');
                else if (k === 'Szczegółowa wysokościowa') label = t('stat_det_vert');
                else if (k === 'Pomiarowa') label = t('stat_meas');
                else label = t('layer_inne');
                
                finalKlasaLabels.push(splitText(label));
                finalKlasaData.push(countsKlasa[k]);
            }
        });

        this.chartKlasa = new Chart(document.getElementById('chartKlasa').getContext('2d'), {
            type: 'bar',
            data: {
                labels: finalKlasaLabels,
                datasets: [{ data: finalKlasaData, backgroundColor: barColors, borderRadius: 4 }]
            },
            options: getBarOptions()
        });

        const topStab = getTopN(countsStab, 5);
        this.chartStab = new Chart(document.getElementById('chartStab').getContext('2d'), {
            type: 'bar',
            data: { labels: topStab.labels, datasets: [{ data: topStab.data, backgroundColor: barColors, borderRadius: 4 }] },
            options: getBarOptions()
        });

        const topTyp = getTopN(countsTyp, 5);
        this.chartTyp = new Chart(document.getElementById('chartTyp').getContext('2d'), {
            type: 'bar',
            data: { labels: topTyp.labels, datasets: [{ data: topTyp.data, backgroundColor: barColors, borderRadius: 4 }] },
            options: getBarOptions()
        });
    }
}