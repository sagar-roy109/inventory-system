import { useEffect, useRef, useState } from 'react';
import { useMoney } from '../lib';
import { Thumb } from './ui';

/*
 * Product picker + line items for the sale and purchase screens.
 * rows: [{ id, name, meta, stock, thumb, qty, unit }]
 */
export default function ItemsEditor({ mode, rows, setRows, discount, setDiscount }) {
    const isSale = mode === 'sale';
    const money = useMoney();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [results, setResults] = useState(null); // null = not loaded yet
    const box = useRef(null);
    const input = useRef(null);
    const latest = useRef(0);

    // Live search, a short moment after typing stops.
    useEffect(() => {
        if (!open) return undefined;
        const ticket = ++latest.current;
        const timer = setTimeout(() => {
            fetch('/products/lookup?q=' + encodeURIComponent(query.trim()), {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            })
                .then((r) => (r.ok ? r.json() : []))
                .then((list) => ticket === latest.current && setResults(list))
                .catch(() => {});
        }, 180);
        return () => clearTimeout(timer);
    }, [query, open]);

    // Close the list when clicking elsewhere.
    useEffect(() => {
        const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
        document.addEventListener('click', close);
        return () => document.removeEventListener('click', close);
    }, []);

    function add(product) {
        const existing = rows.find((r) => r.id === product.id);
        if (existing) {
            setRows(rows.map((r) => (r.id === product.id ? { ...r, qty: (parseInt(r.qty, 10) || 0) + 1 } : r)));
        } else {
            setRows([...rows, { ...product, qty: 1, unit: Number(isSale ? product.price : product.cost).toFixed(2) }]);
        }
        setQuery('');
        setOpen(false);
        input.current?.focus();
    }

    const update = (id, key, value) => setRows(rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
    const line = (r) => (parseFloat(r.qty) || 0) * (parseFloat(r.unit) || 0);
    const subtotal = rows.reduce((sum, r) => sum + line(r), 0);
    const off = isSale ? Math.min(parseFloat(discount) || 0, subtotal) : 0;
    const firstAvailable = (results || []).find((p) => !(isSale && p.stock <= 0));

    return (
        <div className="card">
            <h2>Products</h2>

            <div className="picker field" ref={box}>
                <label htmlFor="item-search">Add a product</label>
                <input
                    type="search"
                    id="item-search"
                    ref={input}
                    autoComplete="off"
                    value={query}
                    placeholder="Type a name, SKU, size or colour, then press Enter"
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            if (firstAvailable) add(firstAvailable);
                        } else if (e.key === 'Escape') {
                            setOpen(false);
                        }
                    }}
                />
                {open && results !== null && (
                    <div className="picker-results">
                        {results.length === 0 && <div className="none">No products match. Add the product first under Products.</div>}
                        {results.map((p) => {
                            const out = isSale && p.stock <= 0;
                            return (
                                <button type="button" key={p.id} disabled={out} onClick={() => add(p)}>
                                    <Thumb url={p.thumb} />
                                    <div className="grow">
                                        <div>{p.name}</div>
                                        <small>{[p.meta, out ? 'Out of stock' : `${p.stock} in stock`].filter(Boolean).join(' · ')}</small>
                                    </div>
                                    <strong>{money(isSale ? p.price : p.cost)}</strong>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="table-wrap">
                <table className="items">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th className="num">Qty</th>
                            <th className="num">{isSale ? 'Unit price' : 'Unit cost'}</th>
                            <th className="num">Line total</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan="5" className="empty">
                                    No products yet. Search above to add the first one.
                                </td>
                            </tr>
                        )}
                        {rows.map((r) => (
                            <tr key={r.id}>
                                <td>
                                    <div className="prod">
                                        <Thumb url={r.thumb} />
                                        <div>
                                            <div>{r.name}</div>
                                            <small>{[r.meta, `${r.stock} in stock`].filter(Boolean).join(' · ')}</small>
                                        </div>
                                    </div>
                                </td>
                                <td className="num">
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        max={isSale ? r.stock : undefined}
                                        required
                                        aria-label="Quantity"
                                        value={r.qty}
                                        onChange={(e) => update(r.id, 'qty', e.target.value)}
                                    />
                                </td>
                                <td className="num">
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        required
                                        aria-label={isSale ? 'Unit price' : 'Unit cost'}
                                        value={r.unit}
                                        onChange={(e) => update(r.id, 'unit', e.target.value)}
                                    />
                                </td>
                                <td className="num">{money(line(r))}</td>
                                <td className="num">
                                    <button type="button" className="linkbtn" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>
                                        Remove
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="totals" style={{ marginTop: 14 }}>
                {isSale && (
                    <>
                        <div>
                            <span>Subtotal</span>
                            <span className="num">{money(subtotal)}</span>
                        </div>
                        <div>
                            <label htmlFor="discount" style={{ margin: 0, fontWeight: 400 }}>
                                Discount
                            </label>
                            <input type="number" id="discount" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
                        </div>
                    </>
                )}
                <div className="grand">
                    <span>Total</span>
                    <span className="num">{money(subtotal - off)}</span>
                </div>
            </div>
        </div>
    );
}
