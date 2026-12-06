import { Head, Link } from '@inertiajs/react';
import { PageHead, confirmDelete } from '../../Components/ui';
import { cap, fdate, useMoney } from '../../lib';

export default function PurchasesShow({ purchase }) {
    const money = useMoney();

    return (
        <>
            <Head title={`Purchase #${purchase.id}`} />
            <PageHead title={`Purchase #${purchase.id}`}>
                <Link className="btn" href="/purchases">
                    Back to purchases
                </Link>
                <button
                    type="button"
                    className="btn danger"
                    onClick={() => confirmDelete(`Delete purchase #${purchase.id}? The items are taken back out of stock.`, `/purchases/${purchase.id}`)}
                >
                    Delete purchase
                </button>
            </PageHead>

            <div className="card">
                <dl className="kv">
                    <dt>Date</dt>
                    <dd>{fdate(purchase.purchased_on)}</dd>
                    <dt>Paid by</dt>
                    <dd>{cap(purchase.payment_method)}</dd>
                    <dt>Supplier</dt>
                    <dd>{purchase.supplier || '—'}</dd>
                    <dt>Recorded by</dt>
                    <dd>
                        {purchase.user?.name ?? '—'} · {new Date(purchase.created_at).toLocaleString()}
                    </dd>
                    {purchase.note && (
                        <>
                            <dt>Note</dt>
                            <dd>{purchase.note}</dd>
                        </>
                    )}
                </dl>
            </div>

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th className="num">Qty</th>
                                <th className="num">Unit cost</th>
                                <th className="num">Line total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {purchase.items.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        {item.product?.name ?? 'Deleted product'} <small>{item.product?.variant}</small>
                                    </td>
                                    <td className="num">{item.qty}</td>
                                    <td className="num">{money(item.unit_cost)}</td>
                                    <td className="num">{money(item.line_total)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan="3" className="num">
                                    Total
                                </td>
                                <td className="num">{money(purchase.total)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </>
    );
}
