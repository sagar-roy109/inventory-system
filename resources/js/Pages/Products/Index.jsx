import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHead, Pagination, StockBadge, Thumb } from '../../Components/ui';
import { clean, useMoney } from '../../lib';

export default function ProductsIndex({ products, categories, filters }) {
    const money = useMoney();
    const [values, setValues] = useState({ q: filters.q || '', category: filters.category || '', stock: filters.stock || '' });
    const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
    const filtered = Object.keys(clean(filters)).length > 0;

    function submit(e) {
        e.preventDefault();
        router.get('/products', clean(values), { preserveState: true });
    }

    return (
        <>
            <Head title="Products" />
            <PageHead title="Products">
                <Link className="btn primary" href="/products/create">
                    Add product
                </Link>
            </PageHead>

            <form className="filters" onSubmit={submit}>
                <div>
                    <label htmlFor="q">Search</label>
                    <input type="search" id="q" value={values.q} onChange={set('q')} placeholder="Name, SKU, size, colour" />
                </div>
                <div>
                    <label htmlFor="category">Category</label>
                    <select id="category" value={values.category} onChange={set('category')}>
                        <option value="">All</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="stock">Stock</label>
                    <select id="stock" value={values.stock} onChange={set('stock')}>
                        <option value="">Any</option>
                        <option value="low">Low stock</option>
                        <option value="out">Out of stock</option>
                    </select>
                </div>
                <button className="btn">Filter</button>
                {filtered && (
                    <Link className="btn" href="/products">
                        Clear
                    </Link>
                )}
            </form>

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Size / colour</th>
                                <th className="num">Cost</th>
                                <th className="num">Price</th>
                                <th className="num">Stock</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.data.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="empty">
                                        {filtered ? (
                                            'No products match these filters.'
                                        ) : (
                                            <>
                                                No products yet. <Link href="/products/create">Add your first product</Link>.
                                            </>
                                        )}
                                    </td>
                                </tr>
                            )}
                            {products.data.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <div className="prod">
                                            <Thumb url={p.thumb_url} />
                                            <div>
                                                <Link href={`/products/${p.id}/edit`}>{p.name}</Link>
                                                {p.sku && (
                                                    <>
                                                        <br />
                                                        <small>SKU {p.sku}</small>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td>{p.category?.name ?? '—'}</td>
                                    <td>{p.variant || '—'}</td>
                                    <td className="num">{money(p.cost_price)}</td>
                                    <td className="num">{money(p.sale_price)}</td>
                                    <td className="num">
                                        <StockBadge product={p} />
                                    </td>
                                    <td className="num">
                                        <Link href={`/products/${p.id}/edit`}>Edit</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination pager={products} />
            </div>
        </>
    );
}
