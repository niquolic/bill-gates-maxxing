# Local single-user development mode

Authentication is deliberately deferred while the application is used by one person.

- Run the app only on the local development server with npm run dev.
- The initial API endpoints reject non-loopback hosts and production mode.
- Do not deploy this mode to a public URL or expose port 3000 to the internet.
- Provider credentials stay in .env.local; never use NEXT_PUBLIC_ variables.
- The next banking-flow step must persist one-time OAuth state in the database, validate it on callback, encrypt the resulting provider session identifier, and sync accounts/transactions.
- Do not assume every savings, PEA, CTO or life-insurance product is available through Enable Banking AIS. Verify actual account coverage.

This is a temporary development boundary, not a substitute for authentication. Before any hosted deployment, implement real authentication and server-side authorization.
