# Northstar — personal finance dashboard

Private, local single-user wealth and budget dashboard built with Next.js, React and Tailwind CSS.

## Current status

The first commit contains a responsive front-end prototype with clearly labelled demo data:
- Wealth overview and allocation
- Savings accounts, brokerage accounts and life insurance placeholders
- Deposit history and recent transactions
- Monthly category budget and forward projection
- Bank connection entry points

The Enable Banking local consent flow, account discovery, balance import and 90-day transaction synchronization are implemented in a local-only first pass. The dashboard still contains demo fixtures; do not treat displayed balances or transactions as real account data yet.

## Stack

- Next.js 16.5.3 (Active LTS) + React 19.3.1 + TypeScript
- Node.js 26 (Active LTS), pinned in `.nvmrc`
- Tailwind CSS v4 (no component-specific CSS)
- Recharts for data visualisation
- Planned persistence: PostgreSQL + Prisma
- Planned authentication: Auth.js or a server-side session solution
- Enable Banking AIS server client scaffold for personal restricted-mode testing; see `docs/banking-connectors.md`
- Separate provider/import path still required for investments and life insurance where available

## Local development

\`\`\`bash
npm install
cp .env.example .env.local
npm run dev
\`\`\`

Open http://localhost:3000.

For the local single-user banking flow, configure the Enable Banking app ID, private key, registered callback URL and APP_ENCRYPTION_KEY in .env.local. Then run `npm run db:migrate -- --name add_pending_bank_authorization` and `npm run db:generate`. Keep the app on localhost; this unauthenticated mode intentionally rejects production and non-loopback hosts. See docs/single-user-mode.md.

## Security requirements before connecting real accounts

1. Enforce authentication on every page and API route.
2. Scope every database query by the authenticated user ID; never accept an owner ID from the browser as authority.
3. Encrypt provider access/refresh tokens and sensitive identifiers at rest with a key stored outside the database.
4. Keep provider private keys and client secrets server-side only.
5. Use OAuth/consent redirects and server-validated state/nonce; never collect bank credentials.
6. Verify webhook signatures, protect against replay, and rate-limit connection and sync endpoints.
7. Do not log access tokens, account numbers, balances or raw transaction payloads.
8. Use least-privilege scopes, consent expiry tracking, revocation and deletion workflows.
9. Add audit events and automated cross-user isolation tests.
10. Keep demo fixtures isolated from production data.

## Planned domain model

- User
- BankConnection (provider, encrypted credentials, consent status, expiresAt)
- FinancialAccount (provider account ID, type, currency, masked label)
- BalanceSnapshot (account, amount, observedAt)
- Transaction (account, provider ID, booking/value date, amount, label, category)
- AssetPosition (broker, account, ISIN/ticker, quantity, valuation, observedAt)
- Contribution (account, date, amount, source)
- Budget (user, month, category, limit)
- CategoryRule (user, matching rule, category)

Every user-owned table must carry a userId or be reachable only through a user-owned parent with enforced ownership checks.

## Banking coverage caveat

PSD2 AIS is primarily for payment accounts. Do not assume it exposes savings, securities portfolios, PEA/CTO positions, or life-insurance contracts. Confirm each institution/product through the provider's live institution catalogue and a real consent flow. Mutavie is now Macif Vie; a separate insurer integration or manual import may be required.

## Roadmap

- [ ] Authentication and multi-user isolation
- [ ] PostgreSQL schema and migrations
- [x] Enable Banking consent, account discovery and initial balance import (local single-user flow)
- [x] Enable Banking 90-day transaction synchronization endpoint (local single-user flow)
- [ ] Replace dashboard demo fixtures with persisted live data
- [ ] BoursoBank brokerage positions and contribution history (provider capability to verify)
- [ ] Macif Vie contract valuation/import
- [ ] Budget categories, editable rules and forecasts
- [ ] CSV import/export, consent revocation and data deletion
- [ ] Integration tests and security review
