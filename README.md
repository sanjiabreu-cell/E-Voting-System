# UEP E-Voting System — Presentation Demo

A local, blue-and-white demonstration prototype for the UEP E-Voting System. This build includes the requested classroom presentation improvements and uses sample records stored in the browser. It is **not connected to the official UEP student database or election infrastructure**.

## Run locally

1. Install Node.js 18 or newer.
2. Copy `.env.example` to `.env`.
3. In `.env`, set `JWT_SECRET` to a random string of at least 32 characters. Keep `.env` private and never commit it.
4. Open this folder in VS Code and run `npm install`.
5. Run `npm.cmd run dev` in Windows PowerShell (or `npm run dev` in a terminal that allows npm scripts).
6. Open `http://localhost:3000`.

The student demo login currently uses the local sample masterlist. The API-based student verification route remains available as a future integration adapter, but it is not configured until UEP IT provides an authorized API URL, endpoint, credentials, and response format.

## Presentation demo accounts

- Student: `244828` / `220806` (birthday format `DDMMYY`)
- COMELEC: `comelec` / `vote123`
- Admin: `admin` / `admin123`

These are demonstration-only credentials. Replace them before any real deployment.

## Included requested improvements

- Student masterlist with ACTIVE / INACTIVE status and activation controls.
- Student sign-in with automatically detected role; no role selector.
- Local demo student password uses birthday in six-digit `DDMMYY` format.
- COMELEC voting schedule page with exact start and end date/time.
- Voting automatically remains unavailable before the start time and closes after the end time.
- Election tallies are restricted to COMELEC and remain locked until the election is closed; Admin has no tally screen.
- Voter participation view shows whether a student has voted while masking the Student ID in that view.
- Submitted ballot records use a SHA-256 hashed voter reference, separate from the candidate selections in the demo tally data.
- Admin dashboard and activity logs support monitoring of system actions and participation.

## Important prototype limitations

This is for demonstration and classroom presentation only. Browser `localStorage` can be inspected or modified by a user, and demo credentials are not suitable for real elections. The browser-side hash is illustrative, not a secure production anonymity architecture. A production system must move election state, voter eligibility, password hashing, ballot storage, audit logs, tally release controls, and cryptographic key management to a secured server/database with independent authorization and audit controls. Student birthday is sensitive and should not be used as the only real-world password factor. The official UEP API must be integrated only using documentation and credentials authorized by UEP IT.

## Additional presentation rules in this build
- Dropped/inactive student records are blocked from sign-in and ballot submission.
- CSC candidate choices are checked against the student's enrolled college at ballot submission; USC all-college candidates remain available.
- Schedule start/end hours are restricted to 7:00 AM through 5:00 PM.
- Abstentions are recorded in demo tally data and shown as a separate total after the tally is unlocked.
- Admin has a User Creation page for local demo COMELEC/Admin accounts; login role is detected from the saved account.
- The demo uses a fresh localStorage namespace. Existing older demo data is not reused.

## Privacy and security note
Student names remain readable in this local browser prototype for display and are not encrypted at rest. Do not enter real student personal information. Real encryption, password hashing, eligibility checks, ballot secrecy, locked tally controls, and staff account management must be implemented server-side with a database and audited authorization before real elections. The browser demo is not a secure election system.


## UEP campus, college, and course catalogue update

The interface now includes a UEP Main Campus academic reference catalogue for the UEP Main Campus only. Candidate college assignment and the Admin/COMELEC college filters now use the full catalogue rather than only colleges found in the sample student records. The Student Masterlist page displays the campus-by-campus program reference without changing the existing blue-and-white design.

The catalogue is based on UEP's public undergraduate degree-program pages and should be confirmed with the UEP Registrar before use for official enrollment or elections. This build remains a local demonstration using browser localStorage; it does not automatically connect to MySQL or the official UEP student masterlist/API.
