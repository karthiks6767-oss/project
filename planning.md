# Vendor Performance and Invoice Management System — Project Planning & Architecture

## 1. Executive Summary
The **Vendor Performance and Invoice Management System (VPIMS)** is an enterprise procurement-to-pay (P2P) and supplier performance platform. It streamlines collaboration between internal procurement/accounts-payable teams (**Buyer Portal**) and external suppliers (**Vendor Portal**), enforcing automated **3-Way Invoice Matching** (Purchase Order vs. Goods Receipt vs. Vendor Invoice), live delivery milestone tracking, and quantitative vendor SLA scorecarding.

---

## 2. System Architecture

### 2.1 High-Level Frontend & API-Ready Architecture
The frontend is structured cleanly into modular layers designed for seamless transition from local stateful persistence to a **Spring Boot REST API** backend:

```
┌─────────────────────────────────────────────────────────────────────┐
│                      React Router & Auth Guard                      │
│               (/login · /buyer/* · /vendor/* · Role Switch)         │
└──────────────────────────┬───────────────────────┬──────────────────┘
                           │                       │
             ┌─────────────▼───────────┐ ┌─────────▼────────────────┐
             │   Buyer Portal (9 Views)│ │ Vendor Portal (9 Views)  │
             └─────────────┬───────────┘ └─────────┬────────────────┘
                           │                       │
             ┌─────────────▼───────────────────────▼────────────────┐
             │           Shared Enterprise UI Component Kit          │
             │  DataTable · StatCard · StatusBadge · Modal · Charts  │
             │  ThreeWayMatchCard · BrandLogo · ToastContainer       │
             └─────────────────────────┬────────────────────────────┘
                                       │
             ┌─────────────────────────▼────────────────────────────┐
             │          Service & State Synchronization Layer        │
             │   ProcurementContext + apiClient (Spring Boot Ready)  │
             └─────────────────────────┬────────────────────────────┘
                                       │
          ┌────────────────────────────┴────────────────────────────┐
          │ Phase 1-4: LocalStorage Adapter                         │
          │ Phase 5+:  Spring Boot REST API (/api/v1/*) + JWT Auth  │
          └─────────────────────────────────────────────────────────┘
```

### 2.2 Folder Organization
- `src/assets/` — Static visual assets and media registry (`media.ts`, generated supply chain & portrait images).
- `src/components/` — Reusable UI primitives (`BrandLogo`, `StatCard`, `DataTable`, `StatusBadge`, `Modal`, `ConfirmDialog`, `ThreeWayMatchCard`, `ToastContainer`).
- `src/data/` — TypeScript domain models (`types.ts`) and enterprise seed datasets (`sampleData.ts`).
- `src/layouts/` — Role-aware `DashboardLayout` with navy-blue sidebar, responsive drawer, breadcrumbs, and user header.
- `src/pages/auth/` — Enterprise `LoginPage` with role selection, password visibility toggle, Remember Me, and Forgot Password flow.
- `src/pages/buyer/` — All 9 Buyer views (Overview, Vendor Management, Purchase Orders, Delivery Tracking, Goods Receipt & QA, Vendor Performance, Invoice Management, Payment Management, Reports & Analytics).
- `src/pages/vendor/` — All 9 Vendor views (Overview, My Profile, Purchase Orders, Order Response, Delivery Updates, Invoice Submission, Invoice History, Payment Tracking, Performance Overview).
- `src/services/` — Spring Boot-ready `apiClient.ts`, `procurementService.ts`, and `ProcurementContext.tsx`.
- `src/utils/` — Tabular currency/date formatters and CSV export utilities.

---

## 3. Sprint & Phase-by-Phase Implementation Timeline

### Phase 1 — Foundation, Auth & Design System (Sprint 1: Weeks 1–2)
- **Sprint Goals**: Establish design tokens, typography (`Plus Jakarta Sans`, `Public Sans`, `JetBrains Mono`), responsive layout shell, and authentication flows.
- **Deliverables**:
  - Configure Vite, React Router v7, Tailwind CSS v4, Lucide icons, and Recharts.
  - Build `DashboardLayout` with deep navy sidebar (`#0F172A`), royal blue (`#2563EB`) and purple (`#7C3AED`) accents, and crisp white cards.
  - Implement `LoginPage` with Buyer/Vendor role selection, show/hide password, Remember Me, Forgot Password modal, and role-protected route guards.
  - Build core UI kit: `StatCard`, `DataTable` (search + segmented filters), `StatusBadge`, `Modal`, `ConfirmDialog`, and `ToastContainer`.

### Phase 2 — Buyer Procurement & Receiving Workflows (Sprint 2: Weeks 3–4)
- **Sprint Goals**: Deliver supplier lifecycle management, PO orchestration, shipment tracking, and quality inspection.
- **Deliverables**:
  - **Buyer Dashboard Overview**: 5 KPI cards, 6-month Vendor Performance area chart, Delivery Alerts panel, Recent POs, and Recent Invoice Activity.
  - **Vendor Management**: Full Add, Edit, and Delete CRUD with confirmation dialogs and live filtering.
  - **Purchase Order Management**: Dynamic multi-line-item PO creation form and line-item detail inspection.
  - **Delivery Tracking**: Carrier tracking, delayed shipment flags, and milestone timeline viewer.
  - **Goods Receipt & QA Inspection**: Receiving dock logging (`Passed`, `Partial`, `Failed`) with accepted/rejected unit counts that automatically feed 3-way match values.

### Phase 3 — Vendor Portal & Cross-Role Sync (Sprint 3: Weeks 5–6)
- **Sprint Goals**: Build all 9 Vendor-facing views with real-time state synchronization to the Buyer Portal.
- **Deliverables**:
  - **Vendor Overview**: All 8 KPI cards (New POs, Awaiting Response, In Progress, In Transit, Invoices Under Review, Rejected Invoices, Pending Payments, Performance Score) + SLA chart.
  - **My Profile & Purchase Orders**: Supplier compliance view, editable contact fields, and assigned PO line-item inspector.
  - **Order Response & Delivery Updates**: Accept/Reject PO workflow (auto-initializing shipment records on acceptance) and carrier milestone publisher.
  - **Invoice Submission & History**: PO-backed invoice entry with live pre-submission 3-way match variance preview, rejection feedback display, and payment tracking.

### Phase 4 — 3-Way Invoice Matching, Payments & Analytics (Sprint 4: Weeks 7–8)
- **Sprint Goals**: Implement financial controls, payment settlement, and executive reporting.
- **Deliverables**:
  - **Invoice Management & `ThreeWayMatchCard`**: Automated comparison of PO Total vs. GRN Accepted Value vs. Billed Amount with variance detection and Approve/Reject workflows.
  - **Payment Management**: Due-date monitoring (`Scheduled`, `Overdue`, `Paid`) and treasury settlement modal with ACH/Wire reference logging.
  - **Vendor Performance & Reports Analytics**: Multi-series SLA comparison charts, category spend distribution donut chart, and CSV report export.

### Phase 5 — Spring Boot Backend & Production Hardening (Sprint 5: Weeks 9–10)
- **Sprint Goals**: Connect the frontend service layer to Spring Boot microservices and PostgreSQL.
- **Backend Endpoints Mapped in `src/services/apiClient.ts`**:
  - `POST /api/v1/auth/login` — JWT token issuance & RBAC role claims (`ROLE_BUYER`, `ROLE_VENDOR`).
  - `GET/POST/PUT/DELETE /api/v1/vendors` — Supplier master persistence.
  - `GET/POST /api/v1/purchase-orders` & `PATCH /api/v1/purchase-orders/{id}/respond` — PO lifecycle.
  - `GET/POST /api/v1/deliveries` & `GET/POST /api/v1/goods-receipts` — Fulfillment & QA logs.
  - `GET/POST /api/v1/invoices` & `PATCH /api/v1/invoices/{id}/review` — Server-side 3-Way Match validation.
  - `GET/PATCH /api/v1/payments/{id}/settle` & `GET /api/v1/analytics/summary` — Disbursements & reporting.
- **Hardening Tasks**:
  - Flip `API_CONFIG.USE_REMOTE_API = true` and configure `VITE_API_BASE_URL`.
  - Add optimistic UI updates, server pagination, Spring Security CSRF/CORS headers, and automated end-to-end Playwright test coverage.
