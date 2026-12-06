/*
 * Opens every screen in a real browser (run by GitHub Actions after tests/smoke.php).
 * Fails if React throws an error anywhere, or if selling / adding a product through the screen breaks.
 *
 *   node browser.mjs http://127.0.0.1:8123 /tmp/smoke-photo.png
 */
import { chromium } from 'playwright';

const base = (process.argv[2] || 'http://127.0.0.1:8123').replace(/\/$/, '');
const photo = process.argv[3] || '/tmp/smoke-photo.png';
const problems = [];
let checks = 0;

function check(ok, label, detail = '') {
    checks++;
    console.log(`  ${ok ? 'ok   ' : 'FAIL '} ${label}${ok || !detail ? '' : ' => ' + detail}`);
    if (!ok) problems.push(label);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(15000);
page.on('pageerror', (e) => problems.push('JavaScript error: ' + e.message));
page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) problems.push('Console error: ' + m.text());
});
page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon')) problems.push(`HTTP ${r.status()} ${r.url()}`);
});

async function heading() {
    await page.waitForSelector('h1');
    return (await page.textContent('h1')).trim();
}

try {
    console.log('Sign in');
    await page.goto(base + '/login');
    await page.fill('#email', 'admin@example.com');
    await page.fill('#password', 'password123');
    await page.click('button[type=submit]');
    await page.waitForURL(base + '/');
    check((await heading()) === 'Dashboard', 'sign in opens the dashboard');
    check((await page.locator('.chart svg rect').count()) === 30, 'chart draws 30 days');
    check((await page.locator('.stat').count()) === 11, 'dashboard shows its figures');

    console.log('Every screen');
    const screens = {
        '/products': 'Products', '/products/create': 'Add product', '/products/1/edit': 'Edit product', '/categories': 'Categories',
        '/sales': 'Sales', '/sales/create': 'New sale', '/purchases': 'Purchases', '/purchases/create': 'New purchase',
        '/purchases/1': 'Purchase #1', '/expenses': 'Expenses', '/expenses/1/edit': 'Expenses', '/reports': 'Reports',
        '/search?q=linen': 'Results for “linen”', '/users': 'Admins', '/users/create': 'Add admin', '/users/1/edit': 'Edit admin',
        '/settings': 'Settings',
    };
    for (const [path, title] of Object.entries(screens)) {
        await page.goto(base + path);
        const found = await heading();
        check(found === title, `${path} renders`, found);
    }

    console.log('Sell through the screen');
    await page.goto(base + '/sales/create');
    await page.fill('#item-search', 'linen');
    await page.click('.picker-results button:not([disabled])');
    await page.locator('table.items input[aria-label="Quantity"]').fill('2');
    check((await page.textContent('.totals .grand .num')).includes('50.00'), 'total updates live (2 x 25.00)', await page.textContent('.totals .grand .num'));
    await page.click('.pay label:has-text("Card")');
    await page.click('button:has-text("Record sale")');
    await page.waitForURL(base + '/sales');
    check((await page.textContent('.flash')).includes('recorded'), 'sale saved', await page.textContent('.flash'));
    check((await page.textContent('tbody tr:first-child')).includes('Card'), 'sale is marked as card');

    console.log('Add a product with a photo');
    await page.goto(base + '/products/create');
    await page.fill('#name', 'Denim Jacket');
    await page.fill('#cost_price', '30');
    await page.fill('#sale_price', '65');
    await page.fill('#stock', '4');
    await page.setInputFiles('#photo', photo);
    await page.waitForSelector('.uploader img');
    check((await page.textContent('.uploader .status')).startsWith('Optimized'), 'photo uploads and reports the saving', await page.textContent('.uploader .status'));
    await page.click('button:has-text("Add product")');
    await page.waitForURL(base + '/products');
    check((await page.locator('tbody img.thumb').count()) === 2, 'both products show a thumbnail');

    console.log('Moving around without reloading');
    await page.click('.nav a:has-text("Reports")');
    await page.waitForURL(base + '/reports');
    check((await heading()) === 'Reports', 'menu links switch screens');
    await page.fill('header input[type=search]', 'denim');
    await page.press('header input[type=search]', 'Enter');
    await page.waitForURL(/\/search\?q=denim/);
    check((await page.locator('.card.flush').count()) === 1, 'top search finds the new product');
    await page.click('button:has-text("Sign out")');
    await page.waitForURL(base + '/login');
    check((await page.locator('#email').count()) === 1, 'sign out returns to the login screen');
} catch (e) {
    problems.push('Stopped early: ' + e.message.split('\n')[0] + ' (at ' + page.url() + ')');
}

await browser.close();
console.log(`\n${checks} checks`);
if (problems.length) {
    console.log('Problems:\n - ' + problems.join('\n - '));
    process.exit(1);
}
