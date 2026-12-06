import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';

const NAV = [
    [
        ['Dashboard', '/'],
        ['Sales', '/sales'],
        ['Purchases', '/purchases'],
        ['Expenses', '/expenses'],
    ],
    [
        ['Products', '/products'],
        ['Categories', '/categories'],
        ['Reports', '/reports'],
    ],
    [
        ['Admins', '/users'],
        ['Settings', '/settings'],
    ],
];

export default function Layout({ children }) {
    const { url, props } = usePage();
    const { auth, store, flash, errors } = props;
    const path = url.split('?')[0];
    const [menuOpen, setMenuOpen] = useState(false);
    const [query, setQuery] = useState('');

    // Keep the search box in sync with the page (filled on /search, empty elsewhere).
    useEffect(() => {
        setQuery(path === '/search' ? new URLSearchParams(url.split('?')[1] || '').get('q') || '' : '');
        setMenuOpen(false);
    }, [url]);

    const isActive = (href) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
    const errorList = Object.values(errors || {});

    function search(e) {
        e.preventDefault();
        router.get('/search', { q: query.trim() });
    }

    return (
        <div className="shell" onClick={() => menuOpen && setMenuOpen(false)}>
            <aside className={'sidebar' + (menuOpen ? ' open' : '')} id="sidebar" onClick={(e) => e.stopPropagation()}>
                <div className="brand">{store.name}</div>
                <nav className="nav">
                    {NAV.map((group, i) => (
                        <div key={i}>
                            {i > 0 && <div className="sep" />}
                            {group.map(([label, href]) => (
                                <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>
                                    {label}
                                </Link>
                            ))}
                        </div>
                    ))}
                </nav>
            </aside>

            <div className="main">
                <header className="topbar">
                    <button
                        type="button"
                        className="btn menu-btn"
                        aria-label="Open menu"
                        onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(!menuOpen);
                        }}
                    >
                        Menu
                    </button>
                    <form className="search" role="search" onSubmit={search}>
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search products, sales, purchases, expenses…"
                            aria-label="Search everything"
                        />
                    </form>
                    <div className="who">
                        <span className="name muted">{auth.user?.name}</span>
                        <button type="button" className="btn small" onClick={() => router.post('/logout')}>
                            Sign out
                        </button>
                    </div>
                </header>

                <main className="content">
                    {flash?.ok && (
                        <div className="flash" role="status">
                            {flash.ok}
                        </div>
                    )}
                    {errorList.length > 0 && (
                        <div className="flash err" role="alert">
                            <ul>
                                {errorList.map((message, i) => (
                                    <li key={i}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
