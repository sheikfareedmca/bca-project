import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

export const GOLD = '#d4af37';
export const INK = '#111111';
export const PALETTE = ['#d4af37', '#111111', '#8c8c8c', '#b8932f', '#52525b', '#e3c45b', '#a1a1aa'];

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'bottom',
      labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 11 }, color: '#52525b' },
    },
    tooltip: {
      backgroundColor: '#111111',
      titleColor: '#d4af37',
      bodyColor: '#f5f5f5',
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 10 } } },
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(17,17,17,.06)' },
      ticks: { color: '#9ca3af', font: { size: 10 }, precision: 0 },
    },
  },
};

export default function ChartBox({ type = 'line', labels = [], datasets = [], height = 260, hideLegend = false }) {
  const options = {
    ...baseOptions,
    plugins: { ...baseOptions.plugins, legend: { ...baseOptions.plugins.legend, display: !hideLegend } },
  };

  const coloured = datasets.map((dataset, index) => ({
    borderColor: PALETTE[index % PALETTE.length],
    backgroundColor:
      type === 'doughnut'
        ? PALETTE.slice(0, labels.length)
        : type === 'line'
        ? 'rgba(212,175,55,.14)'
        : PALETTE[index % PALETTE.length],
    borderWidth: type === 'line' ? 2.5 : 0,
    tension: 0.35,
    fill: type === 'line',
    pointRadius: type === 'line' ? 3 : 0,
    pointBackgroundColor: '#fff',
    pointBorderColor: PALETTE[index % PALETTE.length],
    pointBorderWidth: 2,
    borderRadius: type === 'bar' ? 6 : 0,
    ...dataset,
  }));

  return (
    <div className="chart-box" style={{ height }}>
      {type === 'line' ? <Line data={{ labels, datasets: coloured }} options={options} /> : null}
      {type === 'bar' ? <Bar data={{ labels, datasets: coloured }} options={options} /> : null}
      {type === 'doughnut' ? (
        <Doughnut
          data={{ labels, datasets: coloured }}
          options={{ ...options, scales: {}, cutout: '62%' }}
        />
      ) : null}
    </div>
  );
}
