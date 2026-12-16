# Eventza backend work in progress

The existing `dist/` website includes an initial API connection for discovery, registration and login, enquiries, booking requests, quote transitions, and customer/vendor booking views. Other parts remain prototype demonstrations and the backend is not a production-ready marketplace. Do not deploy it as a finished service.

## Local setup

Install Node.js and PostgreSQL, create an empty database, copy `.env.example` to `.env`, and set `DATABASE_URL`. Run `npm install`, `npm run migrate`, and `DEMO_PASSWORD='a-long-local-password' npm run seed`. Start with `npm start`. The demo accounts are `customer@example.test`, `vendor@example.test`, and `admin@example.test`; all use the locally supplied demo password. Never use those accounts in production. All seeded names and listings are fictional.

Run `npm test` for database-independent security checks and `node --test test/booking.integration.js` for the booking integration test using PGlite, an in-process PostgreSQL-compatible engine. PGlite does not establish real PostgreSQL server concurrency behaviour; run additional tests against a PostgreSQL server before deployment. The migration is an initial idempotent schema, not a versioned migration runner.

## API overview

JSON errors have `{ "error": { "code": "...", "message": "..." } }`. Authenticated calls use an HttpOnly session cookie. Public routes: `GET /api/categories`, `GET /api/listings`, `GET /api/packages`; registration and login: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/me`. Customer routes include `/api/saved`, `/api/enquiries`, `/api/bookings`, `/api/reviews`, and `/api/bookings/:id/simulated-payment`. Vendor routes include `PUT /api/vendor/profile`, `PUT /api/vendor/listings/:id/availability`, and `POST /api/enquiries/:id/respond`. Admin overview is `GET /api/admin/overview`. `POST /api/support` creates a ticket.

Example registration: `POST /api/auth/register` with `{ "name":"Example", "email":"person@example.test", "password":"a-long-password", "role":"customer" }`. Search with `GET /api/listings?city=New%20Delhi&budget=50000&sort=price`. Booking request: `POST /api/bookings` with `{ "listing_id":1, "event_type":"Wedding", "event_date":"2027-05-12", "city":"New Delhi", "guests":150 }`. A successful response contains `{ "booking": { "status": "submitted", ... } }`. A vendor changes submitted → reviewing → quoted, supplying quote and cancellation terms; the customer accepts; the vendor confirms. A unique database index prevents two confirmed bookings for the same listing and date. The sample payment endpoint only records a pending simulation; it does not contact a provider or mark funds received.

## Remaining work

Complete frontend integration for comparison, packages, administrative screens and all existing prototype controls; complete package customisation, dashboard data, notifications and checklist endpoints; add versioned migrations and PostgreSQL server concurrency tests; review security and deployment configuration; implement provider callbacks only when a real payment integration is configured. Vendor listing creation and editing and admin review endpoints exist but do not yet have complete frontend screens. Verify all workflows and perform an independent security review before handling real users or payments. Existing Sites hosting does not run this Express/PostgreSQL application directly; it needs a compatible Node and PostgreSQL host.
