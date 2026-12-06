# Clothing Store Manager

Inventory, sales, purchases and expenses for a clothing store.
Laravel 12 on the server, React (with Inertia and Vite) for every admin screen.
It only keeps records: no invoices, no payment gateway. Payment is marked by hand as **cash** or **card**.

## How deployment works

```
you push to "main"  ->  GitHub Actions builds + tests  ->  "deploy" branch  ->  Hostinger pulls it
```

- **`main`** holds the source code. You (or anyone helping you) only ever change this branch.
- On every push, GitHub Actions (`.github/workflows/deploy.yml`) installs Laravel, builds the React screens,
  installs the app on a throw-away database and tests it, including in a real browser.
- If the tests pass, the ready-to-run result (with the `vendor` folder and the built React files) is published
  to the **`deploy`** branch. Never edit that branch by hand.
- Hostinger is connected to the `deploy` branch, so it needs no Composer, no Node.js and no terminal.

## Put it on Hostinger (one time)

1. **PHP version.** hPanel → Websites → your site → Advanced → PHP Configuration: choose PHP 8.2 or newer.
2. **Empty the web folder.** In File Manager, delete everything inside `public_html` (Hostinger's placeholder page).
3. **Connect the repo.** hPanel → Websites → your site → Advanced → **Git** → Continue with GitHub, pick this
   repository, choose the branch **`deploy`**, leave the directory empty (that means `public_html`), and keep
   auto-deployment on. Hostinger's guide: https://www.hostinger.com/support/1583302-how-to-deploy-a-git-repository-in-hostinger/
4. **Create a database.** hPanel → Databases → create a MySQL database and user; note the name, username and password.
5. **Open your domain.** The installer appears by itself. It checks the server, asks for the store name, the
   database details and your admin login, then creates the tables and signs you in.

After that, every push to `main` updates the live site a few minutes later.

Notes:

- Use a domain or subdomain (`shop.example.com`), not a sub-folder (`example.com/shop`).
- The whole project sits in `public_html`; the included `.htaccess` sends visitors into `public/` and keeps
  `.env` and the code private.
- The installer writes `.env`, `storage/installed` and uploaded photos on the server. They are not in Git, and a
  normal Git pull leaves them alone. After your **first update**, check that product photos and your login still
  work. If Hostinger ever wipes them, the installer reappears: run it again with the same database details and
  your records are still there (they live in MySQL), but photos would need re-uploading.
- The installer locks itself after the first run. To run it again, delete `storage/installed`.
- Back up the database and `public/uploads` from hPanel regularly, and turn on the free SSL certificate.

## Work on it on your own computer

Needs PHP 8.2+, Composer and Node.js 20+.

```
composer install
npm install
npm run build        # or "npm run dev" while changing the React screens
composer serve       # http://127.0.0.1:8000  -> the installer opens; pick SQLite for a quick start
```

Use `composer serve` rather than `php artisan serve`: the installer rewrites `.env`, which makes `artisan serve` restart mid-install.

## Where things are

| Path | What |
| --- | --- |
| `resources/js/Pages` | One React file per screen (Dashboard, Products, Sales, Purchases, Expenses, Reports, Search, Admins, Settings, Login) |
| `resources/js/Components` | Layout, product picker, image uploader, chart, shared bits |
| `app/Http/Controllers` | One controller per area; each hands data to its React page |
| `app/Services/ImageOptimizer.php` | Shrinks photos to max 1200px WebP plus a 320px thumbnail |
| `app/Services/ReportService.php` | All totals used by the dashboard and reports |
| `resources/views/install` | The one-time installer (plain Blade, because it runs before anything exists) |
| `tests/` | The end-to-end checks GitHub runs before each deploy |

## What it does

| Area | Details |
| --- | --- |
| Dashboard | Today and this month: sales, purchases, expenses, profit, cash vs card, stock value, 30-day chart, best sellers, low stock, latest sales |
| Products | Name, SKU, category, size, colour, cost price, selling price, stock, low-stock warning, photo |
| Photos | Uploaded by AJAX with a progress bar. Shrunk in the browser first, then optimized on the server |
| Sales | Pick products by live search, quantity, price, discount, cash or card. Stock goes down. Deleting a sale puts stock back |
| Purchases | Record stock you bought, cash or card. Stock goes up and the product's cost price is updated |
| Expenses | Date, category, amount, cash or card, note. Can be edited |
| Reports | Any date range: sales, cost of goods, gross and net profit, cash flow, cash vs card, expenses by category, products sold, day by day. CSV downloads |
| Search | The box at the top searches products, sales, purchases and expenses together. Every list also has filters |
| Admins | Add as many admin logins as you need. Every record shows who entered it |
| Settings | Store name, currency symbol, time zone |

## How the numbers are worked out

- **Gross profit** = sales − cost of the items sold (the cost price at the moment of sale).
- **Net profit** = gross profit − expenses.
- **Cash flow** = sales − purchases − expenses (money in minus money out).
- Buying stock is not counted as a loss; it only reduces profit when the items are sold.

## Good to know

- A size or colour variant is a separate product (for example "Linen shirt · M · White" and "Linen shirt · L · White").
- Sales and purchases cannot be edited, only deleted and entered again, so stock always stays correct.
- All admins have the same full access.
