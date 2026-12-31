# Product

<!-- impeccable:product-schema 1 -->

Scope: Creston Store, the inventory product. The Creston Metals marketing site at the repository root is a separate surface and keeps its own record in the root DESIGN.md.

## Platform

web

## Stack

Delegated to Claude, confirmed by the owner on 2026-12-30:

- Web app: React + TypeScript (Vite).
- Phone and tablet: one React Native app built with Expo, sharing types and the API client with the web app.
- API: Node.js + TypeScript on AWS (ECS Fargate), region ap-south-1 (Mumbai).
- System of record: PostgreSQL on Amazon RDS. Every row carries a company id, isolated with row-level security.
- On devices: SQLite as an offline cache with a sync queue, never as the system of record.

The marketing pages and the Try now demo for Creston Store live in this repository's Vite site under `/store/`.

## Users

Businesses that buy, hold and sell physical stock, open to any company from day one. The first company on it is Creston Metals, a ferrous and non-ferrous metals trader in Dadra and Nagar Haveli, India, which is starting to buy and sell and needs inventory.

Inside a company:

- Owner: wants stock value, what is moving and what is stuck, at a glance.
- Accounts: needs HSN codes, GST, invoices and records that hold up to a GST audit.
- Store or yard staff: receive, move, weigh and dispatch material, often on a phone or tablet with weak network.
- Sales: needs to know what is free to sell, in what grade and where.

## Product Purpose

Account for every unit and every tonne from purchase to sale, across every location, with Indian tax data built into each item and movement rather than added at invoice time. Success means a company can answer "what do we have, where, worth how much, and is it free to sell" without a phone call, and its stock records reconcile with its GST returns.

## Positioning

Built by a metals trader for its own yard first, so weight is a first-class unit: stock is held in tonnes and kilograms with heat numbers and mill test certificates, not only piece counts. Indian compliance (HSN, GST, e-way bills, e-invoicing) is part of the data model.

## Operating Context

- Documents: purchase orders, goods received notes, weighbridge slips, mill test certificates, tax invoices, delivery challans, e-way bills.
- Places: yards, warehouses and offices; poor connectivity in yards.
- Rhythm: daily receipts and dispatches, month-end GST filing, periodic stock counts.

## Capabilities and Constraints

Planned for the first version (none of it is built yet). The `/store/app/` demo starts from an empty store in the browser, with a step-by-step guide and a library of common materials; nothing in it is real data:

- Items with HSN code, GST rate, unit of measure and conversions (for example pieces to kilograms by theoretical weight).
- Multiple companies, locations and bins; batches with heat numbers and attached certificates.
- Movements: purchase receipt, sale dispatch, transfer, adjustment. Stock on hand is the sum of an append-only movement ledger.
- Valuation, low-stock alerts, roles and permissions, audit trail.
- E-way bill and e-invoice generation through a GST Suvidha Provider: planned, provider not chosen.

Undecided: pricing, plans and billing for other companies; which GST Suvidha Provider; barcode or QR labelling hardware.

Tax thresholds and rates change and differ by item, so they are stored as settings and confirmed with the company's chartered accountant, never hard-coded.

## Brand Commitments

- Name: Creston Store (singular).
- A product of Creston Metals; shares its logo and materials: ink, steel and gold.
- Voice follows Creston Metals: short, declarative, concrete nouns, no superlatives, no invented statistics, Indian English spelling.

## Evidence on Hand

None yet. There are no customers, testimonials, usage numbers or benchmarks, and future work must not invent any. The demo holds only what a visitor types into it and must be labelled as such.

## Product Principles

1. The ledger is the truth: stock changes only by recorded movements, never by editing a number.
2. Weight first: tonnes and kilograms are native, pieces are a conversion.
3. Compliance in the data, not the paperwork: every item and movement carries what a GST audit needs.
4. Works where the material is: yard staff can work offline on a phone or tablet and sync later.
5. One company's data is never visible to another.
