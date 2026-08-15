'use client';

interface SummaryCardsProps {
  summary: {
    total: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
  };
}

const cards = [
  { key: 'total', label: 'นักเรียนทั้งหมด', color: 'bg-blue-500', icon: '👥' },
  { key: 'present', label: 'มา', color: 'bg-green-500', icon: '✅' },
  { key: 'late', label: 'สาย', color: 'bg-yellow-500', icon: '⏰' },
  { key: 'absent', label: 'ขาด', color: 'bg-red-500', icon: '❌' },
  { key: 'excused', label: 'ได้รับการยกเว้น', color: 'bg-purple-500', icon: '📋' },
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.key}
          className="overflow-hidden rounded-lg bg-white shadow"
        >
          <div className={`${card.color} px-4 py-2`}>
            <div className="text-2xl">{card.icon}</div>
          </div>
          <div className="p-4">
            <dt className="truncate text-sm font-medium text-gray-500">
              {card.label}
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900">
              {summary[card.key]}
            </dd>
          </div>
        </div>
      ))}
    </div>
  );
}
