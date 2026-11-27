import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, ArcElement,
  LineElement, BarElement, Tooltip, Legend, Title, Filler,
  BarController, LineController, DoughnutController,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

// the mixed bar + line chart needs both controllers registered, or the production build drops them
ChartJS.register(CategoryScale, LinearScale, PointElement, ArcElement, LineElement, BarElement, Tooltip, Legend, Title, Filler,
  BarController, LineController, DoughnutController);

ChartJS.defaults.font.family = "'Segoe UI', Roboto, Arial, sans-serif";
ChartJS.defaults.color = '#475569';

const TEAL = '#0d9488';
const INDIGO = '#4f46e5';
const PALETTE = ['#10b981', '#94a3b8', '#ef4444', '#f59e0b', '#6366f1', '#0ea5e9'];

const titleOf = (text) => ({ display: true, text, align: 'start', color: '#0f172a', font: { size: 14, weight: '600' } });

export function TrendChart({ title, labels, counts, confidence }) {
  const data = {
    labels,
    datasets: [
      { type: 'bar', label: 'Predictions', data: counts, backgroundColor: 'rgba(13,148,136,0.75)', borderRadius: 6, yAxisID: 'y' },
      { type: 'line', label: 'Avg confidence', data: confidence, borderColor: INDIGO, backgroundColor: INDIGO, tension: 0.3, pointRadius: 4, yAxisID: 'y1', spanGaps: true },
    ],
  };
  const options = {
    responsive: true, maintainAspectRatio: false,
    plugins: { title: titleOf(title), legend: { position: 'bottom' } },
    scales: {
      x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, autoSkipPadding: 8, font: { size: 11 } } },
      y: { beginAtZero: true, suggestedMax: 5, ticks: { precision: 0 }, grid: { color: '#e2e8f0' }, title: { display: true, text: 'predictions' } },
      y1: { position: 'right', min: 0, max: 1, grid: { drawOnChartArea: false }, title: { display: true, text: 'confidence' } },
    },
  };
  return <div className="chart"><Bar data={data} options={options} /></div>;
}

export function DonutChart({ title, labels, values }) {
  const data = { labels, datasets: [{ data: values, backgroundColor: PALETTE.slice(0, labels.length), borderWidth: 2, borderColor: '#fff' }] };
  const options = { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { title: titleOf(title), legend: { position: 'right' } } };
  return <div className="chart"><Doughnut data={data} options={options} /></div>;
}

export function HBarChart({ title, labels, values }) {
  const data = { labels, datasets: [{ label: 'Images', data: values, backgroundColor: TEAL, borderRadius: 6, maxBarThickness: 28 }] };
  const options = {
    indexAxis: 'y', responsive: true, maintainAspectRatio: false,
    plugins: { title: titleOf(title), legend: { display: false } },
    scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e2e8f0' } }, y: { grid: { display: false } } },
  };
  return <div className="chart"><Bar data={data} options={options} /></div>;
}

export { Line };
