import { useRef, useState } from 'react';
import { kb, xsrf } from '../lib';

/*
 * AJAX photo upload with optimizing.
 * Step 1 (browser): big photos are scaled down before they leave the device.
 * Step 2 (server): the photo is resized again, converted to WebP and a thumbnail is made.
 */
async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return file;

    try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size < 1500000) return file;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.9));
        if (!blob || blob.size >= file.size) return file;

        return new File([blob], type === 'image/png' ? 'photo.png' : 'photo.jpg', { type });
    } catch (e) {
        return file;
    }
}

export default function ImageUploader({ url, onChange, onBusy }) {
    const input = useRef(null);
    const [progress, setProgress] = useState(null);
    const [status, setStatus] = useState({ text: '', error: false });
    const [dragging, setDragging] = useState(false);

    const say = (text, error = false) => setStatus({ text, error });

    async function upload(original) {
        if (!original) return;
        if (!/^image\//.test(original.type)) return say('Choose an image file (JPG, PNG or WebP).', true);

        onBusy(true);
        setProgress(0);
        say('Preparing photo…');

        const file = await shrink(original);
        const data = new FormData();
        data.append('image', file);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/products/image');
        xhr.setRequestHeader('X-XSRF-TOKEN', xsrf());
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                setProgress(percent);
                say(`Uploading… ${percent}%`);
            }
        };
        xhr.onload = () => {
            onBusy(false);
            setProgress(null);
            let res = {};
            try {
                res = JSON.parse(xhr.responseText);
            } catch (e) {
                /* not JSON */
            }
            if (xhr.status >= 200 && xhr.status < 300 && res.name) {
                onChange(res.name, res.url);
                say(`Optimized: ${kb(original.size)} → ${kb(res.after)}. Save the product to keep it.`);
            } else {
                const first = res.errors?.image?.[0] || res.message;
                say(first || (xhr.status === 413 ? 'That photo is too large for this server.' : 'Upload failed. Please try again.'), true);
            }
        };
        xhr.onerror = () => {
            onBusy(false);
            setProgress(null);
            say('Upload failed. Check your connection.', true);
        };
        xhr.send(data);
    }

    return (
        <div
            className={'uploader' + (dragging ? ' drag' : '')}
            onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                upload(e.dataTransfer.files[0]);
            }}
        >
            {url ? <img src={url} alt="Product photo" /> : <div className="placeholder">Drop a photo here, or choose one.</div>}
            {progress !== null && (
                <div className="progress">
                    <i style={{ width: progress + '%' }} />
                </div>
            )}
            <div className={'status' + (status.error ? ' err' : '')} role="status" aria-live="polite">
                {status.text}
            </div>
            <div className="row">
                <label className="btn" htmlFor="photo">
                    Choose photo
                </label>
                <input
                    type="file"
                    id="photo"
                    ref={input}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                        upload(e.target.files[0]);
                        e.target.value = '';
                    }}
                />
                {url && (
                    <button
                        type="button"
                        className="btn danger"
                        onClick={() => {
                            onChange('', '');
                            say('Photo removed. Save the product to confirm.');
                        }}
                    >
                        Remove
                    </button>
                )}
            </div>
        </div>
    );
}
