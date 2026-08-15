'use client';

import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface AttendanceChartProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  type: 'today' | 'weekly' | 'monthly';
}

const chartColors = {
  PRESENT: '#22c55e',
  LATE: '#eab308',
  ABSENT: '#ef4444',
  EXCUSED: '#a855f7',
};

export default function AttendanceChart({ data, type }: AttendanceChartProps) {
  if (type === 'today') {
    const labels = data.map((a) => {
      const student = a.student;
      return `${student?.firstName || ''} ${student?.lastName || ''}`;
    });
    const statusColors = data.map((a) => chartColors[a.status as keyof typeof chartColors] || '#6b7280');

    return (
      <div className="h-64">
        <Bar
          data={{
            labels,
            datasets: [
              {
                label: 'สถานะ',
                data: data.map(() => 1),
                backgroundColor: statusColors,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (_context: unknown): string => {
                    const index = (_context as { dataIndex: number }).dataIndex;
                    return data[index]?.status || '';
                  },
                },
              },
            },
            scales: {
              y: { display: false },
              x: {
                ticks: {
                  maxRotation: 45,
                  minRotation: 0,
                },
              },
            },
          }}
        />
      </div>
    );
  }

  if (type === 'weekly' || type === 'monthly') {
    const labels = data.map((d) => (type === 'weekly' ? d.date : d.label));
    const datasets = [
      {
        label: 'มา',
        data: data.map((d) => d.PRESENT || 0),
        borderColor: chartColors.PRESENT,
        backgroundColor: chartColors.PRESENT + '20',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'สาย',
        data: data.map((d) => d.LATE || 0),
        borderColor: chartColors.LATE,
        backgroundColor: chartColors.LATE + '20',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'ขาด',
        data: data.map((d) => d.ABSENT || 0),
        borderColor: chartColors.ABSENT,
        backgroundColor: chartColors.ABSENT + '20',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'ยกเว้น',
        data: data.map((d) => d.EXCUSED || 0),
        borderColor: chartColors.EXCUSED,
        backgroundColor: chartColors.EXCUSED + '20',
        fill: true,
        tension: 0.3,
      },
    ];

    return (
      <div className="h-64">
        <Line
          data={{ labels, datasets }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  stepSize: 1,
                },
              },
            },
          }}
        />
      </div>
    );
  }

  return null;
}
