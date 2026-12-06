import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { cap, clean } from '../lib';

export function PageHead({ title, children }) {
    return (
        <div className="head">
            <h1>{title}</h1>
            {children && <div className="actions">{children}</div>}
        </div>
    );
}

export function Thumb({ url }) {
    return url ? <img className="thumb" src={url} alt="" loading="lazy" /> : <div className="thumb blank">No photo</div>;
}

export function StockBadge({ product }) {
    const kind = product.stock <= 0 ? 'out' : product.is_low ? 'low' : 'ok';
    return <span className={'badge ' + kind}>{product.stock}</span>;
}

export function MethodBadge({ method }) {
    return <span className="badge">{cap(method)}</span>;
}

/** Cash / card switch. */
export function PaymentToggle({ value, onChange }) {
    return (
        <div className="field">
            <label id="pay-label">Paid by</label>
            <div className="pay" role="radiogroup" aria-labelledby="pay-label">
                {['cash', 'card'].map((method) => (
                    <label key={method}>
                        <input type="radio" name="payment_method" value={method} checked={value === method} onChange={() => onChange(method)} />
                        <span>{cap(method)}</span>
                    </label>
                ))}
            </div>
        </div>
    );
}

/** Previous / next links for a Laravel paginator. */
export function Pagination({ pager }) {
    if (!pager || pager.last_page <= 1) return null;

    return (
        <nav className="pager" aria-label="Pages">
            {pager.prev_page_url ? (
                <Link href={pager.prev_page_url} rel="prev">
                    ← Previous
                </Link>
            ) : (
                <span>← Previous</span>
            )}
            <span>
                Page {pager.current_page} of {pager.last_page} · {pager.total} records
            </span>
            {pager.next_page_url ? (
                <Link href={pager.next_page_url} rel="next">
                    Next →
                </Link>
            ) : (
                <span>Next →</span>
            )}
        </nav>
    );
}

/** Search + payment + date filters shared by sales, purchases and expenses. */
export function Filters({ action, filters, placeholder, categories }) {
    const [values, setValues] = useState({
        q: filters.q || '',
        category: filters.category || '',
        method: filters.method || '',
        from: filters.from || '',
        to: filters.to || '',
    });
    const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
    const active = Object.values(clean(filters)).length > 0;

    function submit(e) {
        e.preventDefault();
        router.get(action, clean(values), { preserveState: true });
    }

    return (
        <form className="filters" onSubmit={submit}>
            <div>
                <label htmlFor="f-q">Search</label>
                <input type="search" id="f-q" value={values.q} onChange={set('q')} placeholder={placeholder} />
            </div>
            {categories && (
                <div>
                    <label htmlFor="f-cat">Category</label>
                    <select id="f-cat" value={values.category} onChange={set('category')}>
                        <option value="">All</option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </div>
            )}
            <div>
                <label htmlFor="f-method">Paid by</label>
                <select id="f-method" value={values.method} onChange={set('method')}>
                    <option value="">Cash and card</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                </select>
            </div>
            <div>
                <label htmlFor="f-from">From</label>
                <input type="date" id="f-from" value={values.from} onChange={set('from')} />
            </div>
            <div>
                <label htmlFor="f-to">To</label>
                <input type="date" id="f-to" value={values.to} onChange={set('to')} />
            </div>
            <button className="btn">Filter</button>
            {active && (
                <Link className="btn" href={action}>
                    Clear
                </Link>
            )}
        </form>
    );
}

/** Ask first, then send a DELETE request. */
export function confirmDelete(message, url) {
    if (window.confirm(message)) {
        router.delete(url);
    }
}
