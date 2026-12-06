import { useEffect } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Filters, MethodBadge, PageHead, Pagination, PaymentToggle, confirmDelete } from '../../Components/ui';
import { fdate, useMoney } from '../../lib';

export default function ExpensesIndex({ expenses, total, categories, editing, filters }) {
    const money = useMoney();
    const { todayDate: today } = usePage().props;
    const blank = { spent_on: today, category: '', amount: '', payment_method: 'cash', note: '' };
    const form = useForm(blank);
    const set = (key) => (e) => form.setData(key, e.target.value);

    // Fill the form when "Edit" is opened, empty it again afterwards.
    useEffect(() => {
        form.setData(
            editing
                ? {
                      spent_on: String(editing.spent_on).slice(0, 10),
                      category: editing.category,
                      amount: editing.amount,
                      payment_method: editing.payment_method,
                      note: editing.note ?? '',
                  }
                : blank
        );
        form.clearErrors();
    }, [editing?.id]);

    function submit(e) {
        e.preventDefault();
        if (editing) {
            form.put(`/expenses/${editing.id}`);
        } else {
            form.post('/expenses', { preserveState: true, preserveScroll: true, onSuccess: () => form.setData(blank) });
        }
    }

    return (
        <>
            <Head title="Expenses" />
            <PageHead title="Expenses" />

            <form className="card" onSubmit={submit}>
                <h2>{editing ? 'Edit expense' : 'Add an expense'}</h2>
                <div className="grid g4">
                    <div className="field">
                        <label htmlFor="spent_on">Date</label>
                        <input type="date" id="spent_on" value={form.data.spent_on} onChange={set('spent_on')} required />
                    </div>
                    <div className="field">
                        <label htmlFor="category">Category</label>
                        <input type="text" id="category" list="expense-categories" value={form.data.category} onChange={set('category')} required maxLength="100" placeholder="Rent, Salaries…" />
                        <datalist id="expense-categories">
                            {categories.map((c) => (
                                <option key={c} value={c} />
                            ))}
                        </datalist>
                    </div>
                    <div className="field">
                        <label htmlFor="amount">Amount</label>
                        <input type="number" id="amount" value={form.data.amount} onChange={set('amount')} min="0.01" step="0.01" required />
                    </div>
                    <PaymentToggle value={form.data.payment_method} onChange={(v) => form.setData('payment_method', v)} />
                </div>
                <div className="field">
                    <label htmlFor="note">
                        Note <small>(optional)</small>
                    </label>
                    <input type="text" id="note" value={form.data.note} onChange={set('note')} maxLength="1000" />
                </div>
                <button type="submit" className="btn primary" disabled={form.processing}>
                    {editing ? 'Save changes' : 'Add expense'}
                </button>{' '}
                {editing && (
                    <Link className="btn" href="/expenses">
                        Cancel
                    </Link>
                )}
            </form>

            <Filters action="/expenses" filters={filters} placeholder="Category or note" categories={categories} />

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Note</th>
                                <th>Paid by</th>
                                <th className="num">Amount</th>
                                <th>By</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.data.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="empty">
                                        No expenses found.
                                    </td>
                                </tr>
                            )}
                            {expenses.data.map((x) => (
                                <tr key={x.id}>
                                    <td>{fdate(x.spent_on)}</td>
                                    <td>{x.category}</td>
                                    <td>{x.note || '—'}</td>
                                    <td>
                                        <MethodBadge method={x.payment_method} />
                                    </td>
                                    <td className="num">{money(x.amount)}</td>
                                    <td>
                                        <small>{x.user?.name ?? '—'}</small>
                                    </td>
                                    <td className="num">
                                        <Link href={`/expenses/${x.id}/edit`}>Edit</Link>
                                        {'  '}
                                        <button type="button" className="linkbtn" onClick={() => confirmDelete(`Delete this ${x.category} expense of ${money(x.amount)}?`, `/expenses/${x.id}`)}>
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        {expenses.total > 0 && (
                            <tfoot>
                                <tr>
                                    <td colSpan="4">Total for these filters ({expenses.total})</td>
                                    <td className="num">{money(total)}</td>
                                    <td colSpan="2"></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
                <Pagination pager={expenses} />
            </div>
        </>
    );
}
