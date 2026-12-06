import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import ItemsEditor from '../../Components/ItemsEditor';
import { PageHead, PaymentToggle } from '../../Components/ui';

export default function PurchasesCreate() {
    const { todayDate: today } = usePage().props;
    const [rows, setRows] = useState([]);
    const form = useForm({ purchased_on: today, supplier: '', payment_method: 'cash', note: '', items: [] });
    const set = (key) => (e) => form.setData(key, e.target.value);

    function submit(e) {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            items: rows.map((r) => ({ product_id: r.id, qty: r.qty, price: r.unit })),
        }));
        form.post('/purchases', { preserveState: true, preserveScroll: true });
    }

    return (
        <>
            <Head title="New purchase" />
            <PageHead title="New purchase">
                <Link className="btn" href="/purchases">
                    Back to purchases
                </Link>
            </PageHead>

            <p className="muted" style={{ marginTop: -8 }}>
                Record stock you bought. Quantities are added to stock, and each product's cost price is updated to the unit cost you enter. New item?{' '}
                <Link href="/products/create">Add the product</Link> first.
            </p>

            <form onSubmit={submit}>
                <ItemsEditor mode="purchase" rows={rows} setRows={setRows} />

                <div className="card">
                    <div className="grid g3">
                        <div className="field">
                            <label htmlFor="purchased_on">Date</label>
                            <input type="date" id="purchased_on" value={form.data.purchased_on} onChange={set('purchased_on')} required />
                        </div>
                        <PaymentToggle value={form.data.payment_method} onChange={(v) => form.setData('payment_method', v)} />
                        <div className="field">
                            <label htmlFor="supplier">
                                Supplier <small>(optional)</small>
                            </label>
                            <input type="text" id="supplier" value={form.data.supplier} onChange={set('supplier')} maxLength="190" />
                        </div>
                    </div>
                    <div className="field">
                        <label htmlFor="note">
                            Note <small>(optional)</small>
                        </label>
                        <input type="text" id="note" value={form.data.note} onChange={set('note')} maxLength="1000" />
                    </div>
                    <button type="submit" className="btn primary" disabled={form.processing}>
                        Record purchase
                    </button>
                </div>
            </form>
        </>
    );
}
