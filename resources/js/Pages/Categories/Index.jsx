import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageHead, confirmDelete } from '../../Components/ui';

function Row({ category }) {
    const [name, setName] = useState(category.name);

    function rename(e) {
        e.preventDefault();
        router.put(`/categories/${category.id}`, { name }, { preserveScroll: true });
    }

    return (
        <tr>
            <td>
                <form onSubmit={rename} style={{ display: 'flex', gap: 8, maxWidth: 420 }}>
                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} required maxLength="100" aria-label="Category name" />
                    <button className="btn small">Rename</button>
                </form>
            </td>
            <td className="num">
                <Link href={`/products?category=${category.id}`}>{category.products_count}</Link>
            </td>
            <td className="num">
                <button
                    type="button"
                    className="linkbtn"
                    onClick={() => confirmDelete(`Delete the category ${category.name}? Its products stay, without a category.`, `/categories/${category.id}`)}
                >
                    Delete
                </button>
            </td>
        </tr>
    );
}

export default function CategoriesIndex({ categories }) {
    const form = useForm({ name: '' });

    function add(e) {
        e.preventDefault();
        form.post('/categories', { preserveScroll: true, onSuccess: () => form.reset() });
    }

    return (
        <>
            <Head title="Categories" />
            <PageHead title="Categories" />

            <form className="card" onSubmit={add}>
                <label htmlFor="new-name">New category</label>
                <div style={{ display: 'flex', gap: 8, maxWidth: 460 }}>
                    <input type="text" id="new-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required maxLength="100" placeholder="Shirts, Jeans, Dresses…" />
                    <button className="btn primary" disabled={form.processing}>
                        Add
                    </button>
                </div>
            </form>

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th className="num">Products</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.length === 0 && (
                                <tr>
                                    <td colSpan="3" className="empty">
                                        No categories yet. Add one above.
                                    </td>
                                </tr>
                            )}
                            {categories.map((c) => (
                                <Row key={c.id} category={c} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
