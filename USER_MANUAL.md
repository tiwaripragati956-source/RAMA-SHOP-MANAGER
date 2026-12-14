# Rama Shop Manager — User Manual

This manual explains how to use Rama Shop Manager to keep shop inventory, sales, customers, and expenses. The application runs in a web browser and saves its records in that browser's local storage.

## Before you begin

- Use the same browser, browser profile, and app address each time. Records are not shared between different browsers, profiles, devices, or app origins.
- The application has no sign-in, cloud synchronization, or online account feature. The Profile form stores display details; it does not create an account or control access.
- Make regular backups using **Settings → Backup Data** and keep the downloaded JSON file somewhere safe.
- Do not use **Reset demo data** as a way to clear a single record. It replaces the shop's saved records with the sample data.

## 1. Opening and navigating the application

### Open the application

You can open the project in either of these ways:

1. Open `index.html` in a browser.
2. Open a terminal in the project folder, run `python -m http.server 8000`, and visit `http://localhost:8000` in your browser.

Use the same method and address consistently so the browser accesses the same saved data. When the application is opened where no saved data exists, it starts with sample/demo records.

### Move between sections

Use the navigation menu to open **Dashboard**, **Inventory**, **Sales & Billing**, **Customers**, **Expenses**, or **Reports**. On a smaller screen, use the menu button to show or hide navigation.

The top **Search products** field takes you to Inventory and filters products by name or SKU. When Sales & Billing is open, it searches products for a new sale instead. The **New Sale** button and dashboard quick actions provide shortcuts to common tasks.

### Settings and Profile

- **Settings** lets you save the shop name, mobile number, and address, and provides backup and restore controls.
- **Profile** lets you save a name, email, and role for display in the application. It is not a user account or sign-in setting.

## 2. Dashboard overview

The Dashboard summarizes current shop records:

- **Total Sales** is the total of non-cancelled sales, with the active invoice count.
- **Net Profit** is based on sales with verified saved cost-at-sale data, minus recorded expenses. It is labelled **Net Profit (partial)** when one or more active sales lack the cost snapshots needed to verify profit.
- **Stock Value** is the cost value of products in active inventory (cost price multiplied by current stock).
- **Low Stock** is the count of active products at or below their individual low-stock alert levels. Out-of-stock items also need attention.

The **Weekly Sales** chart shows sales for the last 7 or 14 days. The **Low Stock** panel lists up to five products needing attention. **Recent Sales** shows recent invoices. Use **View all** or **Quick Actions** to jump to other sections or start a task.

Older invoices may not contain the cost snapshot saved with newer sales. For those records, the app does not estimate historical cost from today's product cost; see [Reports and CSV export](#7-reports-and-csv-export).

## 3. Adding and managing inventory

### Add a product

1. Open **Inventory** and select **+ Add Product**. You can also use the Dashboard's **+ Add Product** shortcut.
2. Enter the required product name, SKU, category, cost price, selling price, current stock, and low-stock alert level.
3. Select **Add Product**.

The selling price cannot be lower than the cost price. Keep the SKU and stock quantity accurate; the application uses available stock when creating sales.

### Find and update products

Use the Inventory search to find a product by name or SKU. Use the category selector or stock-level selector to narrow the list to a category, low-stock products, or out-of-stock products. Select **Edit** to update the product details or current stock.

The stock status is:

- **In stock** when stock is above the alert level.
- **Low stock** when stock is greater than zero and at or below the alert level.
- **Out of stock** when stock is zero or lower.

### Remove a product from active inventory

Select **Delete** and confirm to archive the product. Archiving hides it from active inventory and from new sales, but retains it for historical invoices and sale cancellation. It is not a permanent erase.

When a sale is completed, the sold quantities are deducted from inventory automatically.

## 4. Sales and billing

### Create a sale

1. Select **+ New Sale** from the top bar or Sales & Billing page.
2. Choose a customer, or leave **Walk-in Customer** selected.
3. Choose a payment method: **Cash**, **UPI**, **Card**, or **Credit**. The app records the method; it does not process a payment.
4. Set the sale date.
5. Search for an in-stock product by name or SKU. Select a product, enter its quantity, and use **+ Add Item** for additional line items. Use **Remove** to remove a line.
6. Enter a discount in rupees if needed. The discount cannot exceed the subtotal.
7. Check the subtotal and total, then select **Complete Sale**.

The app checks that the requested quantities are available, saves the sale, assigns an invoice number, and deducts the items from stock. Each new sale also stores the product cost at the time of sale for internal profit reporting.

### View or cancel a sale

The Sales & Billing list retains invoices and provides:

- **Details** for internal sale history, including saved cost-at-sale and item profit where available.
- **Invoice** for the customer-facing invoice.
- **Cancel** for an active sale.

Cancelling requires confirmation. The invoice remains in the history marked **CANCELLED**, and the sold quantities are restored to inventory. Cancellation cannot be undone. Cancelled sales are excluded from sales summaries and CSV export.

## 5. Customer management

Open **Customers** to add, search, edit, or delete customer records.

To add a customer, enter a name and a 10-digit phone number. Email and address are optional. Search accepts a name, phone number, or email.

Each customer card shows the customer's active purchase count and total spent. Cancelled sales are not included in these totals. Deleting a customer does not delete their invoices; historical sale names are retained where the sale has a saved customer name.

## 6. Expense management

Select **+ Add Expense** on the Expenses page or use the Dashboard shortcut. Enter the date, category, description, and a positive amount. Available categories are **Rent**, **Utilities**, **Transport**, **Inventory**, **Salary**, and **Other**.

The Expenses page shows:

- **Total Expenses** across recorded entries.
- **This Month** for entries dated in the current month.
- **Highest Expense** by amount.
- The expense list, ordered by date.

Expenses can be added or deleted. To remove an entry, select **Delete** and confirm. The current interface does not provide an edit action for expenses.

## 7. Reports and CSV export

The Reports page summarizes non-cancelled sales and recorded expenses. It includes:

- **Gross Sales** is calculated after applying sale discounts and is shown with the active invoice count.
- **Cost of Goods Sold (COGS)**, calculated from saved cost-at-sale snapshots for invoices whose items all have snapshots.
- **Gross Profit**, **Expenses**, and **Net Profit**.
- **Average Sale** per active invoice.
- **Best Selling Products**, ranked by units sold.
- **Per-Item Profit**, with sale price, cost at sale, and profit when historical cost is available.

### Understand partial profit

New sales save a cost snapshot for each item. Some older invoices may not have one. For those invoices, historical cost and item profit appear as **Not Available**. Reports exclude an affected invoice from verified COGS and profit rather than substituting the current product cost. If any active sales lack snapshots, the profit totals are marked **partial**. Total sales still include all active invoices.

### Export sales to CSV

Select **Export CSV** on the Reports page to download a dated CSV file. It contains one row per item sold, with invoice, customer, item, quantity, sale price, cost at sale, profit, subtotal, discount, total, payment method, and date.

Cancelled sales are not included. Missing historical cost/profit is recorded as **Not Available**. The export is for sales; there is no separate expense CSV export in the current interface. Reports and exports do not offer a date-range filter.

## 8. Backup and restore (Merge)

### Download a backup

1. Open **Settings**.
2. Select **Backup Data**.
3. Keep the downloaded `rama-shop-backup-YYYY-MM-DD.json` file in a safe location.

The JSON backup contains the shop's saved records and any saved settings and profile information.

### Restore by merging

1. Open **Settings** and select **Restore Data**.
2. Choose a JSON backup file created for this application.
3. Wait for the confirmation message and review the counts of products, customers, sales, and expenses added.

Restore uses **Merge**: it adds records from the backup without replacing existing shop records. Existing settings and profile are kept when present. The application validates the backup before saving; an unreadable or malformed file is rejected without changing saved data. If invoice numbers conflict, imported invoices may be assigned new numbers. The success message reports when invoice numbers were changed.

Merge is not a deduplicating restore. Restoring the same backup more than once can add duplicate records. Keep backups securely and restore the intended file only once unless you deliberately want to merge its records again.

## 9. Invoice printing

1. Open **Sales & Billing**.
2. Select **Invoice** for the sale.
3. Select **Print**.
4. In the browser or system print dialog, choose a printer or a save-to-PDF option, then confirm printing.

The invoice number appears in the on-screen invoice modal title, but is not included in the printed page. The printed heading is fixed as **Rama Shop Manager**; the shop name, mobile number, and address saved in Settings are not printed.

The printed invoice actually includes the **Retail Invoice** label, customer name, date, payment method, item names, quantities, prices and line amounts, subtotal, discount, and total. If the sale was cancelled, the printed invoice also shows **CANCELLED**. Internal cost and profit are not shown.

## 10. Important precautions and troubleshooting

### Protect shop records

- Back up regularly and keep the JSON backup somewhere other than only inside the browser.
- Do not clear browser data for the app, use private/incognito browsing for ongoing records, or switch browser profiles without first making a backup. Browser storage is local to the browser profile and app origin.
- **Reset demo data** replaces all saved records with the sample/demo data after confirmation. It is not a single-record delete or a routine cleanup option.
- After updating the application, reload all open app tabs so they use the same current save behavior.

### If data or saving problems occur

- If saved data cannot be loaded, the app reports the problem and does not substitute demo records. Do not assume the shop data has been recovered; check browser storage or restore from a backup.
- If another tab changes the saved data, the app loads the latest version and asks you to review it and retry. Review the current data before repeating the action.
- If saving is blocked, Web Locks are unavailable, or a save fails, the app does not apply the requested change. Follow the on-screen message; do not assume the action succeeded. Use a supported browser context and avoid editing the same shop in multiple tabs at once.
- If a backup is rejected, check that you selected a valid JSON backup from this application. The app leaves existing saved records unchanged when validation or file reading fails.
- If a print dialog does not appear, use the browser's print command and check that a printer or save-to-PDF destination is available.

If you are unsure whether a change was saved, check the relevant list before trying again. For recovery, use a known-good backup and review the merge confirmation.
