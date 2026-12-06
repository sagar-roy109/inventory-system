import { num } from '../lib';

/** Sales as bars, expenses as a line. data: { labels, sales, expenses } */
export default function SalesChart({ data, currency }) {
    const W = 900, H = 260, L = 56, R = 10, T = 10, B = 28;
    const n = data.labels.length;
    const max = Math.max(1, ...data.sales, ...data.expenses);
    const pow = Math.pow(10, Math.floor(Math.log10(max)));
    let top = Math.ceil(max / pow) * pow;
    if (top / pow > 5) top = Math.ceil(max / (pow * 2)) * pow * 2;

    const y = (v) => T + (H - T - B) * (1 - v / top);
    const step = (W - L - R) / n;
    const barWidth = Math.max(2, step * 0.62);
    const tick = (v) => currency + (v >= 1000 ? (v / 1000).toLocaleString() + 'k' : v.toLocaleString());
    const points = data.expenses.map((v, i) => `${L + step * i + step / 2},${y(v)}`).join(' ');

    return (
        <div className="chart">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sales and expenses for the last 30 days">
                {[0, 1, 2, 3, 4].map((g) => {
                    const v = (top * g) / 4;
                    return (
                        <g key={g}>
                            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e4dfd5" strokeWidth="1" />
                            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6d675e">
                                {tick(v)}
                            </text>
                        </g>
                    );
                })}
                {data.labels.map((label, i) => {
                    const x = L + step * i;
                    return (
                        <g key={i}>
                            <rect x={x + (step - barWidth) / 2} y={y(data.sales[i])} width={barWidth} height={Math.max(0, y(0) - y(data.sales[i]))} fill="#1f5f4a" rx="2">
                                <title>{`${label} — Sales ${currency}${num(data.sales[i])}, Expenses ${currency}${num(data.expenses[i])}`}</title>
                            </rect>
                            {(i % 5 === 0 || i === n - 1) && (
                                <text x={x + step / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#6d675e">
                                    {label}
                                </text>
                            )}
                        </g>
                    );
                })}
                <polyline points={points} fill="none" stroke="#c2562f" strokeWidth="2" strokeLinejoin="round" />
            </svg>
        </div>
    );
}
