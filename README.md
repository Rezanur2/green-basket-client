# Green Basket — Client

**Green Basket** is a multi-store grocery e-commerce platform built with Next.js App Router, TypeScript, Tailwind CSS, and Motion. Customers can browse products across active grocery stores, search and filter the catalog, use an AI grocery shopping assistant, manage a multi-store cart, and pay via Stripe Checkout or Cash on Delivery (COD). Store Managers manage their assigned store's inventory and orders, while Admins oversee stores, categories, managers, users, transactions, and analytics.

- **Live Website:** [https://green-basket-client-five.vercel.app](https://green-basket-client-five.vercel.app)
- **Live API Server:** [https://green-basket-server-seven.vercel.app](https://green-basket-server-seven.vercel.app)
- **Client Repository:** [https://github.com/Rezanur2/green-basket-client](https://github.com/Rezanur2/green-basket-client)
- **Server Repository:** [https://github.com/Rezanur2/green-basket-server](https://github.com/Rezanur2/green-basket-server)
- **Developer:** Md. Rezanur Rahman

---

## Key Features

### Public Storefront & Authentication
- **Home & Discovery:** Responsive hero slider, featured products (`sort=featured`), active discount offers, shopping guide, and Motion scroll/hover animations.
- **Advanced Search, Filter & Sort:** Search by keyword, filter by category, store, price range (`minPriceMinor` / `maxPriceMinor`), in-stock availability, and active offers, plus sort by featured, newest, or price.
- **Server-Side Pagination:** Paginated shop catalog (`/shop`) backed by MongoDB queries and metadata.
- **Better Auth:** Email/password registration (Customer or Store Manager role selection with password validation) and login, plus Google OAuth sign-in.
- **Protected Product Details & Safe Redirects:** Visiting `/products/[id]` while signed out redirects to `/login?next=...` and returns the user to the product after login.

### Customer
- **Persistent Multi-Store Cart:** Add, increment/decrement, and remove items across multiple stores with live navbar cart count and stock warnings.
- **Checkout (Stripe & COD):** Collect delivery details once, group items per store on the server with BDT 60 delivery fee per store, and pay via combined Stripe test Checkout (replacing SSLCommerz, whose sandbox was unavailable) or Cash on Delivery.
- **Payment Result & Order Tracking:** Dedicated `/success`, `/fail`, and `/cancel` views, order history (`/dashboard/customer/orders`), order detail tracking, and eligible `Pending`/`Confirmed` order cancellations.
- **AI Grocery Shopping Assistant:** Grounded Gemini AI assistant (`/dashboard/customer/assistant` and floating assistant) that answers grocery questions, suggests meals/weekly lists, and recommends in-stock catalog items.
- **Analytics & Profile:** Customer dashboard overview powered by MongoDB aggregation pipelines and editable profile settings.

### Store Manager
- **Role & Assignment States:** Pending approval screen (`PENDING`), awaiting store assignment screen (`ACTIVE` without store), and full workspace once assigned to an active store.
- **Store-Scoped Inventory:** View store products (`/dashboard/manager/store`), add products with 1–4 ImgBB image uploads via Next.js Server Action (`/dashboard/manager/add-product`), edit details/stock/discounts, and soft-delete products.
- **Order Fulfillment:** Manage assigned store orders (`/dashboard/manager/orders`), update statuses (`Confirmed`, `Processing`, `Ready for Delivery`, `Out for Delivery`, `Delivered`, `Cancelled`), and record COD collection.
- **Manager Analytics:** Store-scoped product, low-stock, out-of-stock, order, and sales metrics via MongoDB aggregation.

### Admin
- **Platform Overview:** 8 live platform metrics (customers, managers, stores, products, orders, pending orders, delivered orders, and revenue) backed by MongoDB aggregation.
- **Store & Manager Governance:** Create, edit, activate, and deactivate stores (`/dashboard/admin/stores`); approve, assign stores to, and deactivate managers (`/dashboard/admin/managers`).
- **Category & User Management:** Create, rename, activate/deactivate, and safely delete unreferenced categories (`/dashboard/admin/categories`); browse and manage users (`/dashboard/admin/users`).
- **Transactions & Refund Recovery:** View payment/refund allocations filtered by status (`/dashboard/admin/transactions`) and retry failed Stripe refunds.

---

## Tech Stack & Dependencies

| Category | Packages / Tools |
|---|---|
| Framework | `next` (`16.5.1`, App Router), `react` (`19.3.1`), `react-dom` (`19.3.1`) |
| Language | `typescript` (`^5`) |
| Styling & UI | `tailwindcss` (`^4`), `@tailwindcss/postcss`, `tw-animate-css`, `shadcn`, `@base-ui/react`, `class-variance-authority`, `lucide-react`, `next-themes`, `sonner` |
| Animations | `motion` (`^15.0.3`) |
| Authentication | `better-auth` (`^1.7.31`) |
| Tooling | `eslint`, `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss` |

---

## Project Structure

```text
client/
├── app/
│   ├── (auth)/              # /login, /register
│   ├── (public)/            # /, /shop, /products/[id], /cart, /checkout, /success, /fail, /cancel
│   └── dashboard/
│       ├── customer/        # Overview, cart, checkout, orders, orders/[id], assistant, profile
│       ├── manager/         # Overview, store, add-product, orders, profile
│       └── admin/           # Overview, stores, managers, categories, users, transactions, profile
├── components/              # Shared UI primitives (ui/) and layout/shared components
├── features/                # Feature modules (admin, assistant, auth, cart, checkout, customer, dashboard, home, manager, orders, products, shop)
├── hooks/                   # Shared React hooks
├── lib/                     # API client, Better Auth client, config, formatters, server actions
├── types/                   # Shared TypeScript types
└── next.config.ts           # Image domains & /api/auth/* + /api/v1/* rewrites to API_SERVER_URL
```

---

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- Running instance of the [Green Basket Server](https://github.com/Rezanur2/green-basket-server)
- ImgBB API key (for manager product image uploads)

### Installation

```bash
git clone https://github.com/Rezanur2/green-basket-client.git
cd green-basket-client
npm install
npm run dev
```

### Environment Variables

Create `.env.local` in `client/` (server-only variables; never expose secrets with `NEXT_PUBLIC_`):

| Variable | Required | Description | Example |
|---|---|---|---|
| `API_SERVER_URL` | Yes | Backend Express server origin used by Next.js rewrites and server-side checks | `http://localhost:5000` |
| `IMGBB_API_KEY` | For image upload | Server-only ImgBB API key used by the product image upload Server Action | `<your-imgbb-api-key>` |

### Available Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Start the Next.js development server (`http://localhost:3000`) |
| `build` | `npm run build` | Build the production application |
| `start` | `npm run start` | Start the production server |
| `typecheck` | `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `lint` | `npm run lint` | Run ESLint |
| `format` | `npm run format` | Format `.ts` and `.tsx` files with Prettier |
