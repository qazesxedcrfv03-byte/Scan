'use client';

import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface ClassroomComparisonProps {
  data: Array<{
    id: string;
    name: string;
    grade: string;
    room: string;
    total: number;
    present: number;
    late: number;
    absent: number;
  }>;
}

export default function ClassroomComparison({ data }: ClassroomComparisonProps) {
  const chartData = {
    labels: data.map((c) => `${c.name} ห้อง${c.room}`),
    datasets: [
      {
        label: 'มา',
        data: data.map((c) => c.present),
        backgroundColor: '#22c55e',
      },
      {
        label: 'สาย',
        data: data.map((c) => c.late),
        backgroundColor: '#eab308',
      },
      {
        label: 'ขาด',
        data: data.map((c) => c.absent),
        backgroundColor: '#ef4444',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
      },
    },
    scales: {
      x: {
        stacked: true,
      },
      y: {
        stacked: true,
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-500">
        ไม่มีข้อมูลห้องเรียน
      </div>
    );
  }

  return (
    <div className="h-64">
      <Bar data={chartData} options={options} />
    </div>
  );
}
