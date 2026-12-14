# Rama Shop Manager

A browser-based inventory, billing, customer, expense, and reporting application for a small retail shop.

## Run

Open `index.html` directly, or run `python -m http.server 8000` and visit `http://localhost:8000`.

## Features

- Dashboard with sales, profit, stock value, and low-stock alerts
- Product inventory with categories and stock filters
- Billing with stock deduction, invoice view, and safe sale cancellation with inventory restoration
- New sales snapshot unit cost; legacy invoices without cost snapshots are excluded from verified profit and clearly marked
- Sales History details and internal reports show saved cost-at-sale and per-item profit; missing snapshots display "Not Available" without using current product cost
- Customer-facing invoices remain unchanged and do not show cost or profit
- Customer records and purchase totals
- Expense tracking and reports
- Cancelled sales remain in invoice history and are excluded from sales summaries and CSV export
- CSV export
- Browser local-storage persistence in one browser/profile and app origin
- Backup restore validates complete records before merging, preserves existing shop data and cancellation statuses, and rejects malformed backups without saving
- Responsive desktop and mobile layout

The app reads and writes the existing `rama-shop-manager-data-v1` storage key. It does not rewrite data at startup. State changes use Web Locks and reject stale snapshots so another tab cannot silently overwrite newer data. Reload all open tabs after updating the app so each tab uses the same locking behavior. If saved data cannot be loaded, the app reports the problem rather than substituting demo data. If a save fails or Web Locks are unavailable, the current saved records are retained and the change is not applied.
