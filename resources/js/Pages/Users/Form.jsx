import { Head, Link, useForm } from '@inertiajs/react';
import { PageHead } from '../../Components/ui';

export default function UserForm({ user }) {
    const editing = !!user;
    const form = useForm({ name: user?.name ?? '', email: user?.email ?? '', password: '', password_confirmation: '' });
    const field = (key) => ({ id: key, value: form.data[key], onChange: (e) => form.setData(key, e.target.value) });
    const title = editing ? 'Edit admin' : 'Add admin';

    function submit(e) {
        e.preventDefault();
        const options = { preserveState: true, preserveScroll: true };
        if (editing) {
            form.put(`/users/${user.id}`, options);
        } else {
            form.post('/users', options);
        }
    }

    return (
        <>
            <Head title={title} />
            <PageHead title={title}>
                <Link className="btn" href="/users">
                    Back to admins
                </Link>
            </PageHead>

            <form className="card" style={{ maxWidth: 640 }} onSubmit={submit}>
                <div className="grid g2">
                    <div className="field">
                        <label htmlFor="name">Name</label>
                        <input type="text" {...field('name')} required maxLength="100" />
                    </div>
                    <div className="field">
                        <label htmlFor="email">Email (used to sign in)</label>
                        <input type="email" {...field('email')} required maxLength="190" />
                    </div>
                    <div className="field">
                        <label htmlFor="password">{editing ? 'New password' : 'Password'}</label>
                        <input type="password" {...field('password')} minLength="8" autoComplete="new-password" required={!editing} />
                        <div className="hint">{editing ? 'Leave empty to keep the current password.' : 'At least 8 characters.'}</div>
                    </div>
                    <div className="field">
                        <label htmlFor="password_confirmation">Repeat password</label>
                        <input type="password" {...field('password_confirmation')} minLength="8" autoComplete="new-password" required={!editing} />
                    </div>
                </div>
                <button type="submit" className="btn primary" disabled={form.processing}>
                    {editing ? 'Save changes' : 'Add admin'}
                </button>
            </form>
        </>
    );
}
