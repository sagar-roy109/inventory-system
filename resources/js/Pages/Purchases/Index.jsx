import { Head, Link } from '@inertiajs/react';
import { Filters, MethodBadge, PageHead, Pagination } from '../../Components/ui';
import { fdate, useMoney } from '../../lib';

export default function PurchasesIndex({ purchases, total, filters }) {
    const money = useMoney();

    return (
        <>
            <Head title="Purchases" />
            <PageHead title="Purchases">
                <Link className="btn primary" href="/purchases/create">
                    New purchase
                </Link>
            </PageHead>

            <Filters action="/purchases" filters={filters} placeholder="Supplier, product, note, purchase #" />

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Purchase</th>
                                <th>Date</th>
                                <th>Supplier</th>
                                <th>Paid by</th>
                                <th className="num">Units</th>
                                <th className="num">Total</th>
                                <th>By</th>
                            </tr>
                        </thead>
                        <tbody>
                            {purchases.data.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="empty">
                                        No purchases found. <Link href="/purchases/create">Record stock you bought</Link>.
                                    </td>
                                </tr>
                            )}
                            {purchases.data.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <Link href={`/purchases/${p.id}`}>#{p.id}</Link>
                                    </td>
                                    <td>{fdate(p.purchased_on)}</td>
                                    <td>{p.supplier || '—'}</td>
                                    <td>
                                        <MethodBadge method={p.payment_method} />
                                    </td>
                                    <td className="num">{Number(p.units) || 0}</td>
                                    <td className="num">{money(p.total)}</td>
                                    <td>
                                        <small>{p.user?.name ?? '—'}</small>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        {purchases.total > 0 && (
                            <tfoot>
                                <tr>
                                    <td colSpan="5">Total for these filters ({purchases.total})</td>
                                    <td className="num">{money(total)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
                <Pagination pager={purchases} />
            </div>
        </>
    );
}
