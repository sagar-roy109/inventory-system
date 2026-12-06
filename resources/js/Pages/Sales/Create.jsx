import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import ItemsEditor from '../../Components/ItemsEditor';
import { PageHead, PaymentToggle } from '../../Components/ui';

export default function SalesCreate() {
    const { todayDate: today } = usePage().props;
    const [rows, setRows] = useState([]);
    const form = useForm({ sold_on: today, customer: '', payment_method: 'cash', discount: '0.00', note: '', items: [] });
    const set = (key) => (e) => form.setData(key, e.target.value);

    function submit(e) {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            items: rows.map((r) => ({ product_id: r.id, qty: r.qty, price: r.unit })),
        }));
        form.post('/sales', { preserveState: true, preserveScroll: true });
    }

    return (
        <>
            <Head title="New sale" />
            <PageHead title="New sale">
                <Link className="btn" href="/sales">
                    Back to sales
                </Link>
            </PageHead>

            <form onSubmit={submit}>
                <ItemsEditor mode="sale" rows={rows} setRows={setRows} discount={form.data.discount} setDiscount={(v) => form.setData('discount', v)} />

                <div className="card">
                    <div className="grid g3">
                        <div className="field">
                            <label htmlFor="sold_on">Date</label>
                            <input type="date" id="sold_on" value={form.data.sold_on} onChange={set('sold_on')} required />
                        </div>
                        <PaymentToggle value={form.data.payment_method} onChange={(v) => form.setData('payment_method', v)} />
                        <div className="field">
                            <label htmlFor="customer">
                                Customer <small>(optional)</small>
                            </label>
                            <input type="text" id="customer" value={form.data.customer} onChange={set('customer')} maxLength="190" />
                        </div>
                    </div>
                    <div className="field">
                        <label htmlFor="note">
                            Note <small>(optional)</small>
                        </label>
                        <input type="text" id="note" value={form.data.note} onChange={set('note')} maxLength="1000" />
                    </div>
                    <button type="submit" className="btn primary" disabled={form.processing}>
                        Record sale
                    </button>
                </div>
            </form>
        </>
    );
}
