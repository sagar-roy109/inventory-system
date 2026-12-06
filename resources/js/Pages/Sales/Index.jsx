import { Head, Link } from '@inertiajs/react';
import { Filters, MethodBadge, PageHead, Pagination } from '../../Components/ui';
import { fdate, plural, useMoney } from '../../lib';

export default function SalesIndex({ sales, total, filters }) {
    const money = useMoney();

    return (
        <>
            <Head title="Sales" />
            <PageHead title="Sales">
                <Link className="btn primary" href="/sales/create">
                    New sale
                </Link>
            </PageHead>

            <Filters action="/sales" filters={filters} placeholder="Customer, product, note, sale #" />

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Sale</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Paid by</th>
                                <th className="num">Units</th>
                                <th className="num">Total</th>
                                <th className="num">Profit</th>
                                <th>By</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.data.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="empty">
                                        No sales found. <Link href="/sales/create">Record a sale</Link>.
                                    </td>
                                </tr>
                            )}
                            {sales.data.map((s) => (
                                <tr key={s.id}>
                                    <td>
                                        <Link href={`/sales/${s.id}`}>#{s.id}</Link>
                                    </td>
                                    <td>{fdate(s.sold_on)}</td>
                                    <td>{s.customer || '—'}</td>
                                    <td>
                                        <MethodBadge method={s.payment_method} />
                                    </td>
                                    <td className="num">{Number(s.units) || 0}</td>
                                    <td className="num">{money(s.total)}</td>
                                    <td className={'num ' + (s.profit < 0 ? 'neg' : '')}>{money(s.profit)}</td>
                                    <td>
                                        <small>{s.user?.name ?? '—'}</small>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        {sales.total > 0 && (
                            <tfoot>
                                <tr>
                                    <td colSpan="5">Total for these filters ({plural(sales.total, 'sale')})</td>
                                    <td className="num">{money(total)}</td>
                                    <td colSpan="2"></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
                <Pagination pager={sales} />
            </div>
        </>
    );
}
