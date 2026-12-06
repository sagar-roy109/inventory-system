import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHead } from '../../Components/ui';
import { cap, fdate, plural, useMoney } from '../../lib';

const EXPORTS = [
    ['sales', 'Sales'],
    ['purchases', 'Purchases'],
    ['expenses', 'Expenses'],
    ['products', 'Products sold'],
    ['daily', 'Day by day'],
];

function Stat({ label, value, sub, tone }) {
    return (
        <div className="stat">
            <div className="k">{label}</div>
            <div className={'v ' + (tone || '')}>{value}</div>
            {sub && <div className="s">{sub}</div>}
        </div>
    );
}

export default function ReportsIndex({ from, to, summary, daily, products, expenseCategories, presets }) {
    const money = useMoney();
    const [range, setRange] = useState({ from, to });
    const query = `from=${from}&to=${to}`;
    const activeDays = daily ? daily.filter((d) => d.sales || d.purchases || d.expenses) : [];

    useEffect(() => setRange({ from, to }), [from, to]);

    function submit(e) {
        e.preventDefault();
        router.get('/reports', range);
    }

    return (
        <>
            <Head title="Reports" />
            <div className="head">
                <h1>Reports</h1>
                <div className="muted">
                    {fdate(from)} – {fdate(to)}
                </div>
            </div>

            <div className="card">
                <form className="filters" style={{ marginBottom: 12 }} onSubmit={submit}>
                    <div>
                        <label htmlFor="from">From</label>
                        <input type="date" id="from" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} required />
                    </div>
                    <div>
                        <label htmlFor="to">To</label>
                        <input type="date" id="to" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} required />
                    </div>
                    <button className="btn primary">Show report</button>
                </form>
                <div className="chips">
                    {presets.map((p) => (
                        <Link key={p.label} href={`/reports?from=${p.from}&to=${p.to}`} className={p.from === from && p.to === to ? 'active' : ''}>
                            {p.label}
                        </Link>
                    ))}
                </div>
            </div>

            <div className="section-label">Selling</div>
            <div className="stats">
                <Stat label="Sales" value={money(summary.sales)} sub={`${plural(summary.sales_count, 'sale')} · ${money(summary.discount)} discounts given`} />
                <Stat label="Cost of goods sold" value={money(summary.cogs)} sub="What the sold items cost you" />
                <Stat label="Gross profit" value={money(summary.gross)} sub="Sales minus cost of goods" />
                <Stat label="Expenses" value={money(summary.expenses)} sub={summary.expenses_count + ' recorded'} />
                <Stat label="Net profit" value={money(summary.net)} tone={summary.net < 0 ? 'neg' : 'pos'} sub="Gross profit minus expenses" />
            </div>

            <div className="section-label">Money in and out</div>
            <div className="stats">
                <Stat label="Money in (sales)" value={money(summary.sales)} />
                <Stat label="Purchases (buying stock)" value={money(summary.purchases)} sub={summary.purchases_count + ' recorded'} />
                <Stat label="Expenses" value={money(summary.expenses)} />
                <Stat label="Cash flow" value={money(summary.cashflow)} tone={summary.cashflow < 0 ? 'neg' : 'pos'} sub="Sales minus purchases and expenses" />
            </div>

            <div className="cols">
                <div className="card flush">
                    <h2>Cash and card</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th></th>
                                    <th className="num">Sales</th>
                                    <th className="num">Purchases</th>
                                    <th className="num">Expenses</th>
                                    <th className="num">Left</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(summary.methods).map(([method, m]) => (
                                    <tr key={method}>
                                        <td>{cap(method)}</td>
                                        <td className="num">{money(m.sales)}</td>
                                        <td className="num">{money(m.purchases)}</td>
                                        <td className="num">{money(m.expenses)}</td>
                                        <td className={'num ' + (m.net < 0 ? 'neg' : '')}>{money(m.net)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td>Total</td>
                                    <td className="num">{money(summary.sales)}</td>
                                    <td className="num">{money(summary.purchases)}</td>
                                    <td className="num">{money(summary.expenses)}</td>
                                    <td className="num">{money(summary.cashflow)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                <div className="card flush">
                    <h2>Expenses by category</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th className="num">Entries</th>
                                    <th className="num">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenseCategories.length === 0 && (
                                    <tr>
                                        <td colSpan="3" className="empty">
                                            No expenses in this period.
                                        </td>
                                    </tr>
                                )}
                                {expenseCategories.map((c) => (
                                    <tr key={c.category}>
                                        <td>
                                            <Link href={`/expenses?${query}&category=${encodeURIComponent(c.category)}`}>{c.category}</Link>
                                        </td>
                                        <td className="num">{c.count}</td>
                                        <td className="num">{money(c.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="card flush">
                <h2>Products sold</h2>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th className="num">Units sold</th>
                                <th className="num">Revenue</th>
                                <th className="num">Profit</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.length === 0 && (
                                <tr>
                                    <td colSpan="4" className="empty">
                                        Nothing sold in this period.
                                    </td>
                                </tr>
                            )}
                            {products.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        {p.name} <small>{p.variant}</small>
                                    </td>
                                    <td className="num">{p.qty}</td>
                                    <td className="num">{money(p.revenue)}</td>
                                    <td className={'num ' + (p.profit < 0 ? 'neg' : '')}>{money(p.profit)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {daily ? (
                <div className="card flush">
                    <h2>Day by day</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th className="num">Sales</th>
                                    <th className="num">Purchases</th>
                                    <th className="num">Expenses</th>
                                    <th className="num">Profit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {activeDays.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="empty">
                                            Nothing recorded in this period.
                                        </td>
                                    </tr>
                                )}
                                {activeDays.map((d) => (
                                    <tr key={d.date}>
                                        <td>{fdate(d.date)}</td>
                                        <td className="num">{money(d.sales)}</td>
                                        <td className="num">{money(d.purchases)}</td>
                                        <td className="num">{money(d.expenses)}</td>
                                        <td className={'num ' + (d.profit < 0 ? 'neg' : '')}>{money(d.profit)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <p className="muted">Day-by-day rows are shown for periods up to three months. Download the daily file below for the full list.</p>
            )}

            <div className="card">
                <h2>Download for Excel (CSV)</h2>
                <div className="head" style={{ margin: 0, justifyContent: 'flex-start' }}>
                    {/* Plain links on purpose: these download files instead of opening a page. */}
                    {EXPORTS.map(([type, label]) => (
                        <a key={type} className="btn" href={`/reports?${query}&export=${type}`}>
                            {label}
                        </a>
                    ))}
                </div>
            </div>
        </>
    );
}
