# Banking connector plan

## Selected first connector: Enable Banking AIS

For a single person's own accounts, Enable Banking is the best first connector to evaluate:
- Its sandbox is available for development.
- Production has a restricted mode activated by linking the application owner's own accounts.
- Restricted production is for personal/non-commercial use and only linked accounts are accessible.
- The API uses a server-side RSA private key and short-lived RS256 JWTs.
- Account consent is redirected through Enable Banking and the bank; the app never collects bank credentials.

**Important limitation:** the free/restricted personal mode is not a way to connect accounts belonging to friends or family. Enable Banking's terms prohibit using the restricted API for accounts that do not belong to the Control Panel user who linked them, and prohibit making the API available to third parties. A multi-user app for relatives therefore needs a separate commercial agreement/provider or individual provider arrangements.

Official docs:
- https://enablebanking.com/docs/api/reference/
- https://enablebanking.com/docs/api/linked-accounts
- https://enablebanking.com/docs/faq/
- https://enablebanking.com/terms/

## Implemented in this repository

`src/lib/banking/enable-banking.ts` is a server-only API client:
- Generates RS256 application JWTs using the private PEM key.
- Lists ASPSPs by country.
- Starts an AIS authorisation.
- Exchanges the authorisation code for a session.
- Reads session details, account balances and transactions.
- Disables HTTP caching and avoids logging financial payloads.

## Not enabled yet (intentional security gate)

No public route calls this client yet. Before creating consent/callback routes, implement:
1. Real authentication and server-side sessions.
2. Per-user connection ownership checks on every route.
3. CSRF/state storage bound to the authenticated user and one-time callback validation.
4. Encrypted persistence for provider session IDs and tokens, with a key outside the database.
5. Consent revocation, deletion, audit logs, rate limits and cross-user isolation tests.

Never put the private key in a `NEXT_PUBLIC_*` variable or commit it to Git.

## Product coverage

PSD2 AIS primarily exposes payment accounts. Do not assume it exposes savings books, PEA/CTO positions, brokerage cash, historical contributions or life-insurance contracts. Verify the live ASPSP catalogue and actual consent response. Treat securities and Macif Vie as separate integration work until proven otherwise.

## Personal-account test checklist

1. Create a production app in Enable Banking Control Panel and upload its public certificate.
2. Add the exact local callback URL to the app configuration.
3. Activate restricted mode by linking only an account belonging to the Control Panel owner.
4. Put the app ID and PEM private key in local `.env.local`.
5. Implement authenticated consent/callback routes before using real account data.
6. Verify account list, balances and transaction pagination against the live response.
7. Revoke consent and confirm local session data is removed.

No live bank connection can be tested from the repository alone: it requires the app ID, private key, registered callback and the account holder's bank consent.
