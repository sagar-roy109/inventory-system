import { Head, useForm } from '@inertiajs/react';
import { PageHead } from '../../Components/ui';

export default function SettingsEdit({ settings, timezones }) {
    const form = useForm({ store_name: settings.store_name ?? '', currency: settings.currency ?? '$', timezone: settings.timezone ?? 'UTC' });
    const field = (key) => ({ id: key, value: form.data[key], onChange: (e) => form.setData(key, e.target.value) });

    function submit(e) {
        e.preventDefault();
        form.put('/settings', { preserveState: true, preserveScroll: true });
    }

    return (
        <>
            <Head title="Settings" />
            <PageHead title="Settings" />

            <form className="card" style={{ maxWidth: 640 }} onSubmit={submit}>
                <div className="field">
                    <label htmlFor="store_name">Store name</label>
                    <input type="text" {...field('store_name')} required maxLength="100" />
                </div>
                <div className="grid g2">
                    <div className="field">
                        <label htmlFor="currency">Currency symbol</label>
                        <input type="text" {...field('currency')} required maxLength="6" />
                    </div>
                    <div className="field">
                        <label htmlFor="timezone">Time zone</label>
                        <select {...field('timezone')}>
                            {timezones.map((tz) => (
                                <option key={tz} value={tz}>
                                    {tz}
                                </option>
                            ))}
                        </select>
                        <div className="hint">Decides what counts as “today” on the dashboard.</div>
                    </div>
                </div>
                <button type="submit" className="btn primary" disabled={form.processing}>
                    Save settings
                </button>
            </form>
        </>
    );
}
