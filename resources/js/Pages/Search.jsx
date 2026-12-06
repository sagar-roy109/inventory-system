import { Head, Link } from '@inertiajs/react';
import { MethodBadge, StockBadge, Thumb } from '../Components/ui';
import { fdate, useMoney } from '../lib';

function Section({ title, count, more, children }) {
    return (
        <div className="card flush">
            <h2>
                {title} ({count})
            </h2>
            <div className="table-wrap">{children}</div>
            <div className="pager">{more}</div>
        </div>
    );
}

export default function Search({ q, products, sales, purchases, expenses }) {
    const money = useMoney();
    const nothing = !products.length && !sales.length && !purchases.length && !expenses.length;
    const param = encodeURIComponent(q);

    return (
        <>
            <Head title="Search" />
            <div className="head">
                <h1>{q ? `Results for “${q}”` : 'Search'}</h1>
            </div>

            {!q && <p className="muted">Type in the search box at the top to look through products, sales, purchases and expenses at once.</p>}
            {q && nothing && (
                <div className="card">
                    <p className="muted" style={{ margin: 0 }}>
                        Nothing matches “{q}”. Try a shorter word, a SKU, or a sale number.
                    </p>
                </div>
            )}

            {products.length > 0 && (
                <Section title="Products" count={products.length} more={<Link href={`/products?q=${param}`}>Open in Products</Link>}>
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th className="num">Price</th>
                                <th className="num">Stock</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <div className="prod">
                                            <Thumb url={p.thumb_url} />
                                            <div>
                                                <Link href={`/products/${p.id}/edit`}>{p.name}</Link>
                                                <br />
                                                <small>{[p.sku, p.variant].filter(Boolean).join(' · ')}</small>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{p.category?.name ?? '—'}</td>
                                    <td className="num">{money(p.sale_price)}</td>
                                    <td className="num">
                                        <StockBadge product={p} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>
            )}

            {sales.length > 0 && (
                <Section title="Sales" count={sales.length} more={<Link href={`/sales?q=${param}`}>Open in Sales</Link>}>
                    <table>
                        <thead>
                            <tr>
                                <th>Sale</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Paid by</th>
                                <th className="num">Units</th>
                                <th className="num">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.map((s) => (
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
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>
            )}

            {purchases.length > 0 && (
                <Section title="Purchases" count={purchases.length} more={<Link href={`/purchases?q=${param}`}>Open in Purchases</Link>}>
                    <table>
                        <thead>
                            <tr>
                                <th>Purchase</th>
                                <th>Date</th>
                                <th>Supplier</th>
                                <th>Paid by</th>
                                <th className="num">Units</th>
                                <th className="num">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {purchases.map((p) => (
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
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>
            )}

            {expenses.length > 0 && (
                <Section title="Expenses" count={expenses.length} more={<Link href={`/expenses?q=${param}`}>Open in Expenses</Link>}>
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Note</th>
                                <th>Paid by</th>
                                <th className="num">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map((x) => (
                                <tr key={x.id}>
                                    <td>{fdate(x.spent_on)}</td>
                                    <td>
                                        <Link href={`/expenses/${x.id}/edit`}>{x.category}</Link>
                                    </td>
                                    <td>{x.note || '—'}</td>
                                    <td>
                                        <MethodBadge method={x.payment_method} />
                                    </td>
                                    <td className="num">{money(x.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>
            )}
        </>
    );
}
