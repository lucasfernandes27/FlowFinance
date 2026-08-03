import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { formatCurrencyShort } from '@/lib/format';

export default function CategoryDonut({ data, size = 150 }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return null;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius={size * 0.32}
            outerRadius={size * 0.44}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-xs text-slate-400">Total</span>
        <span className="text-base font-bold text-slate-900">{formatCurrencyShort(total)}</span>
      </div>
    </div>
  );
}