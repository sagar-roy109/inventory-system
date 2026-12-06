import { Head, Link } from '@inertiajs/react';
import { PageHead, confirmDelete } from '../../Components/ui';
import { cap, fdate, useMoney } from '../../lib';

export default function SalesShow({ sale }) {
    const money = useMoney();
    const light = { fontWeight: 400 };
    const lightNoLine = { fontWeight: 400, borderTop: 0 };

    return (
        <>
            <Head title={`Sale #${sale.id}`} />
            <PageHead title={`Sale #${sale.id}`}>
                <Link className="btn" href="/sales">
                    Back to sales
                </Link>
                <button type="button" className="btn danger" onClick={() => confirmDelete(`Delete sale #${sale.id}? The items go back into stock.`, `/sales/${sale.id}`)}>
                    Delete sale
                </button>
            </PageHead>

            <div className="card">
                <dl className="kv">
                    <dt>Date</dt>
                    <dd>{fdate(sale.sold_on)}</dd>
                    <dt>Paid by</dt>
                    <dd>{cap(sale.payment_method)}</dd>
                    <dt>Customer</dt>
                    <dd>{sale.customer || '—'}</dd>
                    <dt>Recorded by</dt>
                    <dd>
                        {sale.user?.name ?? '—'} · {new Date(sale.created_at).toLocaleString()}
                    </dd>
                    {sale.note && (
                        <>
                            <dt>Note</dt>
                            <dd>{sale.note}</dd>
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
                                <th className="num">Unit price</th>
                                <th className="num">Unit cost</th>
                                <th className="num">Line total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sale.items.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        {item.product?.name ?? 'Deleted product'} <small>{item.product?.variant}</small>
                                    </td>
                                    <td className="num">{item.qty}</td>
                                    <td className="num">{money(item.unit_price)}</td>
                                    <td className="num">{money(item.unit_cost)}</td>
                                    <td className="num">{money(item.line_total)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            {sale.discount > 0 && (
                                <>
                                    <tr>
                                        <td colSpan="4" className="num" style={light}>
                                            Subtotal
                                        </td>
                                        <td className="num" style={light}>
                                            {money(sale.subtotal)}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td colSpan="4" className="num" style={lightNoLine}>
                                            Discount
                                        </td>
                                        <td className="num" style={lightNoLine}>
                                            {money(-sale.discount)}
                                        </td>
                                    </tr>
                                </>
                            )}
                            <tr>
                                <td colSpan="4" className="num">
                                    Total
                                </td>
                                <td className="num">{money(sale.total)}</td>
                            </tr>
                            <tr>
                                <td colSpan="4" className="num" style={lightNoLine}>
                                    Profit on this sale
                                </td>
                                <td className={'num ' + (sale.profit < 0 ? 'neg' : 'pos')} style={{ borderTop: 0 }}>
                                    {money(sale.profit)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </>
    );
}
