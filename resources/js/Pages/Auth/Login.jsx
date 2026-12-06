import { Head, useForm, usePage } from '@inertiajs/react';

export default function Login() {
    const { store } = usePage().props;
    const form = useForm({ email: '', password: '', remember: false });
    const errors = Object.values(form.errors);

    function submit(e) {
        e.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    }

    return (
        <div className="guest">
            <Head title="Sign in" />
            <div className="brand">{store.name}</div>

            {errors.length > 0 && (
                <div className="flash err" role="alert">
                    <ul>
                        {errors.map((message, i) => (
                            <li key={i}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}

            <form className="card" onSubmit={submit}>
                <div className="field">
                    <label htmlFor="email">Email</label>
                    <input type="email" id="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} required autoFocus autoComplete="username" />
                </div>
                <div className="field">
                    <label htmlFor="password">Password</label>
                    <input type="password" id="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} required autoComplete="current-password" />
                </div>
                <div className="field">
                    <label style={{ fontWeight: 400 }}>
                        <input type="checkbox" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} /> Keep me signed in on this device
                    </label>
                </div>
                <button type="submit" className="btn primary" style={{ width: '100%', justifyContent: 'center' }} disabled={form.processing}>
                    Sign in
                </button>
            </form>
        </div>
    );
}

Login.layout = null;
