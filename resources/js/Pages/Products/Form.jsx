import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import ImageUploader from '../../Components/ImageUploader';
import { PageHead, confirmDelete } from '../../Components/ui';

export default function ProductForm({ product, categories }) {
    const editing = !!product;
    const form = useForm({
        name: product?.name ?? '',
        sku: product?.sku ?? '',
        category_id: product?.category_id ?? '',
        size: product?.size ?? '',
        color: product?.color ?? '',
        cost_price: product?.cost_price ?? '',
        sale_price: product?.sale_price ?? '',
        stock: product?.stock ?? 0,
        low_stock: product?.low_stock ?? 3,
        image: product?.image ?? '',
    });
    const [imageUrl, setImageUrl] = useState(product?.image_url ?? '');
    const [uploading, setUploading] = useState(false);
    const field = (key) => ({ id: key, value: form.data[key] ?? '', onChange: (e) => form.setData(key, e.target.value) });
    const title = editing ? 'Edit product' : 'Add product';

    function submit(e) {
        e.preventDefault();
        const options = { preserveState: true, preserveScroll: true };
        if (editing) {
            form.put(`/products/${product.id}`, options);
        } else {
            form.post('/products', options);
        }
    }

    return (
        <>
            <Head title={title} />
            <PageHead title={title}>
                <Link className="btn" href="/products">
                    Back to products
                </Link>
            </PageHead>

            <form onSubmit={submit}>
                <div className="cols" style={{ gridTemplateColumns: 'minmax(0,3fr) minmax(0,2fr)' }}>
                    <div className="card">
                        <div className="field">
                            <label htmlFor="name">Product name</label>
                            <input type="text" {...field('name')} required maxLength="190" />
                        </div>
                        <div className="grid g2">
                            <div className="field">
                                <label htmlFor="sku">
                                    SKU / code <small>(optional)</small>
                                </label>
                                <input type="text" {...field('sku')} maxLength="100" />
                            </div>
                            <div className="field">
                                <label htmlFor="category_id">Category</label>
                                <select {...field('category_id')}>
                                    <option value="">None</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="hint">
                                    <Link href="/categories">Manage categories</Link>
                                </div>
                            </div>
                            <div className="field">
                                <label htmlFor="size">
                                    Size <small>(optional)</small>
                                </label>
                                <input type="text" {...field('size')} maxLength="50" placeholder="S, M, L, 32…" />
                            </div>
                            <div className="field">
                                <label htmlFor="color">
                                    Colour <small>(optional)</small>
                                </label>
                                <input type="text" {...field('color')} maxLength="50" />
                            </div>
                            <div className="field">
                                <label htmlFor="cost_price">Cost price (what you pay)</label>
                                <input type="number" {...field('cost_price')} min="0" step="0.01" required />
                            </div>
                            <div className="field">
                                <label htmlFor="sale_price">Selling price</label>
                                <input type="number" {...field('sale_price')} min="0" step="0.01" required />
                            </div>
                            <div className="field">
                                <label htmlFor="stock">In stock now</label>
                                <input type="number" {...field('stock')} min="0" step="1" required />
                                <div className="hint">Sales and purchases change this automatically.</div>
                            </div>
                            <div className="field">
                                <label htmlFor="low_stock">Warn when stock reaches</label>
                                <input type="number" {...field('low_stock')} min="0" step="1" required />
                            </div>
                        </div>
                        <button type="submit" className="btn primary" disabled={form.processing || uploading}>
                            {editing ? 'Save changes' : 'Add product'}
                        </button>
                    </div>

                    <div className="card">
                        <h2>Photo</h2>
                        <ImageUploader
                            url={imageUrl}
                            onBusy={setUploading}
                            onChange={(name, url) => {
                                form.setData('image', name);
                                setImageUrl(url);
                            }}
                        />
                        <div className="hint">Photos upload straight away and are shrunk automatically (max 1200px, WebP) so they stay light on your server.</div>
                    </div>
                </div>
            </form>

            {editing && (
                <button
                    type="button"
                    className="btn danger"
                    onClick={() => confirmDelete(`Delete ${product.name}? Past sales and purchases will still show it.`, `/products/${product.id}`)}
                >
                    Delete product
                </button>
            )}
        </>
    );
}
