import { Head, Link, usePage } from '@inertiajs/react';
import SalesChart from '../Components/SalesChart';
import { MethodBadge, PageHead } from '../Components/ui';
import { cap, fdate, plural, useMoney } from '../lib';

function Stat({ label, value, sub, tone }) {
    return (
        <div className="stat">
            <div className="k">{label}</div>
            <div className={'v ' + (tone || '')}>{value}</div>
            {sub && <div className="s">{sub}</div>}
        </div>
    );
}

export default function Dashboard({ today, month, monthLabel, chart, top, low, lowCount, recent, stockValue, stockUnits, productCount }) {
    const money = useMoney();
    const { store, today: todayDate } = usePage().props;

    return (
        <>
            <Head title="Dashboard" />
            <PageHead title="Dashboard">
                <Link className="btn primary" href="/sales/create">
                    New sale
                </Link>
                <Link className="btn" href="/purchases/create">
                    New purchase
                </Link>
                <Link className="btn" href="/expenses">
                    Add expense
                </Link>
            </PageHead>

            <div className="section-label">Today · {fdate(todayDate)}</div>
            <div className="stats">
                <Stat label="Sales" value={money(today.sales)} sub={plural(today.sales_count, 'sale')} />
                <Stat label="Cash in" value={money(today.methods.cash.sales)} sub={'Card: ' + money(today.methods.card.sales)} />
                <Stat label="Purchases" value={money(today.purchases)} sub={today.purchases_count + ' recorded'} />
                <Stat label="Expenses" value={money(today.expenses)} sub={today.expenses_count + ' recorded'} />
                <Stat label="Profit" value={money(today.net)} tone={today.net < 0 ? 'neg' : ''} sub="After cost of goods and expenses" />
            </div>

            <div className="section-label">{monthLabel}</div>
            <div className="stats">
                <Stat label="Sales" value={money(month.sales)} sub={plural(month.sales_count, 'sale')} />
                <Stat label="Gross profit" value={money(month.gross)} sub="Sales minus cost of goods" />
                <Stat label="Purchases" value={money(month.purchases)} sub="Stock bought" />
                <Stat label="Expenses" value={money(month.expenses)} sub={month.expenses_count + ' recorded'} />
                <Stat label="Net profit" value={money(month.net)} tone={month.net < 0 ? 'neg' : 'pos'} sub="Gross profit minus expenses" />
                <Stat label="Stock value" value={money(stockValue)} sub={`${Number(stockUnits).toLocaleString()} units · ${productCount} products`} />
            </div>

            <div className="card">
                <h2>Last 30 days</h2>
                <div className="legend">
                    <span>
                        <i style={{ background: '#1f5f4a' }} />
                        Sales
                    </span>
                    <span>
                        <i style={{ background: '#c2562f' }} />
                        Expenses
                    </span>
                </div>
                <SalesChart data={chart} currency={store.currency} />
            </div>

            <div className="cols">
                <div className="card flush">
                    <h2>Cash and card · {monthLabel}</h2>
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
                                {Object.entries(month.methods).map(([method, m]) => (
                                    <tr key={method}>
                                        <td>{cap(method)}</td>
                                        <td className="num">{money(m.sales)}</td>
                                        <td className="num">{money(m.purchases)}</td>
                                        <td className="num">{money(m.expenses)}</td>
                                        <td className={'num ' + (m.net < 0 ? 'neg' : '')}>{money(m.net)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="card flush">
                    <h2>Best sellers · {monthLabel}</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th className="num">Units</th>
                                    <th className="num">Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {top.length === 0 && (
                                    <tr>
                                        <td colSpan="3" className="empty">
                                            No sales yet this month.
                                        </td>
                                    </tr>
                                )}
                                {top.map((p) => (
                                    <tr key={p.id}>
                                        <td>
                                            {p.name} <small>{p.variant}</small>
                                        </td>
                                        <td className="num">{p.qty}</td>
                                        <td className="num">{money(p.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="cols">
                <div className="card flush">
                    <h2>Low stock {lowCount > 0 && <span className="badge low">{lowCount}</span>}</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th className="num">In stock</th>
                                </tr>
                            </thead>
                            <tbody>
                                {low.length === 0 && (
                                    <tr>
                                        <td colSpan="2" className="empty">
                                            Nothing is running low.
                                        </td>
                                    </tr>
                                )}
                                {low.map((p) => (
                                    <tr key={p.id}>
                                        <td>
                                            <Link href={`/products/${p.id}/edit`}>{p.name}</Link> <small>{p.variant}</small>
                                        </td>
                                        <td className="num">
                                            <span className={'badge ' + (p.stock <= 0 ? 'out' : 'low')}>{p.stock}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {lowCount > low.length && (
                        <div className="pager">
                            <Link href="/products?stock=low">See all {lowCount}</Link>
                        </div>
                    )}
                </div>

                <div className="card flush">
                    <h2>Latest sales</h2>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Sale</th>
                                    <th>Paid by</th>
                                    <th className="num">Units</th>
                                    <th className="num">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="empty">
                                            No sales recorded yet.
                                        </td>
                                    </tr>
                                )}
                                {recent.map((s) => (
                                    <tr key={s.id}>
                                        <td>
                                            <Link href={`/sales/${s.id}`}>#{s.id}</Link> <small>{fdate(s.sold_on)}</small>
                                        </td>
                                        <td>
                                            <MethodBadge method={s.payment_method} />
                                        </td>
                                        <td className="num">{Number(s.units) || 0}</td>
                                        <td className="num">{money(s.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}
