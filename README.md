# VAULT — Local-First Encrypted Expense Tracker

VAULT is a personal finance dashboard for INR that runs entirely in the browser. Accounts, wallets, and transactions live in IndexedDB on the current device. Sensitive financial fields are encrypted with AES-GCM using a key derived from the user's password with PBKDF2; the key exists in memory only and is never written to storage.

There is no backend, cloud database, or network synchronization. The pastel Neo-Brutalist interface, Framer Motion transitions, charts, filters, and responsive layouts remain intact.

## Features

- Local signup, login, lock-on-refresh, and logout
- Optional "Keep me signed in" that reopens the vault on this device without re-entering the password
- One-time onboarding for an initial savings balance in INR
- Branded app-opening animation before the dashboard appears
- Encrypted wallet and transaction records, isolated per local account
- Add Money and Add Expense flows backed by the real database
- Dashboard balance, monthly totals, category chart, recent activity, and insights
- Transactions search, category/type/date filters, running balances, confirmed deletion
- Savings goal editing, progress, and derived insights
- Password-encrypted backup export, validated restore, and account-scoped reset
- Responsive desktop sidebar and mobile bottom navigation
- Zod validation, integer-paise arithmetic, and accessible dialogs/toasts

## Tech Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4 and Framer Motion
- Dexie 4 (IndexedDB)
- Zustand 5
- Zod 4
- Web Crypto API: PBKDF2-SHA-256 + AES-GCM-256
- Vitest and Playwright for verification

## Getting Started

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Create a local account, enter the initial savings, and start adding transactions.

Production build:

```bash
npm run build
npm start
```

## Install VAULT as an app

The production build generates a versioned service worker that precaches the
public application shell, hashed static assets, fonts, and icons. It does not
cache runtime navigation or financial records. Each phone, tablet, or computer
keeps its own encrypted IndexedDB database; VAULT does not sync accounts or
transactions between devices.

- **Android (Chrome or Edge):** open VAULT, then use the in-app **Install
  VAULT** prompt or the browser menu's **Install app** / **Add to Home screen**.
- **iPhone or iPad (Safari):** tap **Show installation steps**, or open Safari's
  Share menu, choose **Add to Home Screen**, confirm **Add**, then launch VAULT
  from its Home Screen icon.
- **Desktop (Chrome or Edge):** open VAULT and select the install icon in the
  address bar, or choose **Install VAULT** from the browser menu.

Service workers and browser installation require a secure context. `localhost`
works for development on that computer; installing on other devices requires
deploying VAULT to an HTTPS origin. The first online visit must finish loading
the app shell before offline use is available. Offline login and local records
work only on a device where the account was created or restored.

## Security Model

### Local accounts

An account is scoped to one browser profile and origin. Creating the same email on another device creates an unrelated account.

For every account VAULT stores a random 16-byte salt and a password verifier. The password is processed with PBKDF2-SHA-256 using 250,000 iterations to derive 512 bits:

- the first 256 bits become a **non-extractable** AES-GCM-256 `CryptoKey`
- the second 256 bits become the stored password verifier

The verifier only checks credentials. It cannot decrypt records without the AES key.

### Encryption

- AES-GCM-256 with a fresh random 12-byte IV for every encryption
- Wallet and transaction sensitive data are stored as `{ iv, ciphertext }` Base64 payloads
- The encryption key lives in the Zustand store in memory only
- The key is never written to IndexedDB, localStorage, sessionStorage, cookies, or the backup file unless the user opts into **Keep me signed in**
- With **Keep me signed in**, the non-extractable AES key is stored in this browser's `vault_device_session_db` IndexedDB database so the vault can reopen without the password; logging out, or signing in without the option, removes it
- `sessionStorage` holds only a session indicator (`userId`, `email`, `fullName`) so a same-tab refresh can show the unlock screen
- Reloading with **Keep me signed in** enabled restores the device key and reopens the dashboard; otherwise the vault locks and the password is required
- Logging out clears the session indicator, the remembered device key, and all in-memory decrypted data
- Opening a new tab or reopening a closed tab starts at login

### What is not encrypted

Account metadata (`fullName`, normalized `email`, salt, verifier, IDs, timestamps), record ownership/timestamps, and the wallet's currency label remain readable in IndexedDB. The backup envelope also exposes `userEmail`, `exportedAt`, and format metadata in plaintext; the financial bundle itself is encrypted.

### Password responsibility

There is no password reset or recovery service. If the password is forgotten, the encrypted data cannot be recovered. Clearing site data, using private browsing, changing browser profiles, or losing the device also removes the local vault. Export an encrypted backup and keep its password safe.

## Database Schema

Database name: `vault_personal_finance_db` (Dexie version 1).

| Table | Indexes | Encrypted fields |
| --- | --- | --- |
| `users` | `id`, `&email`, `createdAt` | none — local account credentials/metadata |
| `wallets` | `id`, `&userId`, `updatedAt` | initial savings, savings goal, theme accent, hide-balance flag, hidden categories |
| `transactions` | `id`, `userId`, `[userId+createdAt]`, `createdAt` | type, title, amount in paise, category, date, note, source |

Only one wallet can exist per user (`&userId`). Transactions always carry `userId`, and every read/write path filters by the authenticated user.

## Authentication Flow

1. **Signup** validates names/email/password, creates a salted password verifier, derives the in-memory AES key, and stores the user record.
2. **Onboarding** accepts a non-negative initial savings amount and writes the encrypted wallet. The default savings goal is the greater of ₹75,000 or 125% of the initial savings.
3. **Login** looks up the normalized email, re-derives the key, compares the verifier in constant time, then decrypts the wallet and transactions.
4. **Refresh** finds the session indicator. If **Keep me signed in** was enabled, the device key is restored from IndexedDB and the vault reopens; otherwise it opens the lock screen and requires the password again.
5. **Logout** clears the session indicator, the remembered device key, and the store. It does not delete the account or data.
6. **Route guard** sends unauthenticated users to `/login`, users with no wallet to `/onboarding`, authenticated users away from `/login` and `/signup`, and locked users to the unlock screen.

## Financial Rules

All persisted amounts are integer paise. Currency inputs accept at most two decimal places and reject values finer than one paise.

- Available balance = initial savings + all income − all expenses
- Monthly added / expenses = transactions whose `date` falls in the current calendar month
- Monthly saved = monthly added − monthly expenses
- Savings rate = monthly saved / monthly added, displayed as a non-negative integer percentage; 0% when nothing was added
- Running balances are computed chronologically, then displayed newest-first
- Category breakdown, month-over-month comparison, and insights derive from the same transaction set

## Backup and Restore

**Export** asks for a separate backup password (minimum 8 characters), derives a new key from a fresh salt, encrypts the wallet plus all transactions, and downloads a JSON file. The file's payload is encrypted; its envelope identifies the VAULT format and source account email.

**Import** validates the envelope, decrypts with the backup password, validates the decrypted bundle (including duplicate transaction IDs), then:

1. encrypts all imported records with the currently signed-in account's key,
2. remaps every transaction ID to a new local ID,
3. replaces only the current user's wallet and transactions in one Dexie transaction.

A wrong password or corrupt file leaves existing data untouched. Importing a backup into a different local account restores the data under that account; it does not copy another account's login credentials.

**Reset** deletes the current account's wallet and transactions and creates a fresh zero-balance wallet. The local account and password remain.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard; `/dashboard` is an alias |
| `/transactions` | Search, filters, running balance, delete |
| `/savings` | Goal progress and savings insights |
| `/settings` | Account, backup export/import, reset, sign out |
| `/login` | Local sign-in / unlock |
| `/signup` | Create a local account |
| `/onboarding` | One-time initial savings setup |

## Verification

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

End-to-end tests use a real Chromium browser against a running production server:

```bash
npm run build
npm start
# in another terminal (PowerShell)
$env:BASE_URL="http://127.0.0.1:3000"; npm run test:e2e
```

The E2E script uses Playwright's installed Chromium by default. If it is unavailable, set `CHROMIUM_EXECUTABLE_PATH` or install the browser with `npx playwright install chromium`. On Windows it automatically falls back to a system Chrome installation when present.

The flow covers signup/onboarding, income, expense, deletion confirmation, encrypted export, reset, wrong backup password, restore, refresh locking, wrong unlock password, logout, second-account isolation, mobile overflow, and tab-close/reopen behavior. Screenshots and the generated backup are written to `test-results/`.

Latest verification in this workspace:

- TypeScript: passed
- ESLint: passed
- Unit tests: 32 passed across 5 files
- Production build and service-worker generation: passed
- Vault Playwright flow: signup, onboarding, ledger, backup/restore, refresh locking, logout, account isolation, mobile overflow, and tab-close behavior passed
- PWA Playwright flow: manifest, icons, headers, Apple metadata, iPhone Safari guide, offline shell, offline sign-in, cache privacy, update consent, standalone mode, and mobile layout passed
- Keep me signed in: verified across reload, a new tab, a browser restart, unlock-screen opt-in, and sign-out; the app-opening animation is skipped with reduced motion
- Real-device Android/iOS checks: not available in this environment

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Lint `src` with ESLint |
| `npm test` | Run Vitest unit/integration tests |
| `npm run test:e2e` | Run the Playwright browser flow |

## Project Structure

```text
src/
  app/                     routes: dashboard, transactions, savings, settings, auth, onboarding
  components/auth/         route guard and vault unlock screen
  components/vault/        dashboard, charts, sheets, navigation, glass UI
  components/ui/           buttons, inputs, dialogs, toast, skeleton
  context/                 vault provider wiring
  lib/calculations/        paise-safe finance calculations
  lib/crypto/              PBKDF2 and AES-GCM helpers
  lib/database/            Dexie schema, encrypted CRUD, restore
  lib/validation/          Zod schemas
  lib/__tests__/           finance, crypto, validation, database tests
  stores/                  Zustand vault and toast stores, store tests
e2e/                       Playwright browser flow
```

## Known Limitations

- Accounts and data are local to one browser profile/device; there is no sync, cloud recovery, or account export beyond the encrypted backup.
- Forgetting the password makes encrypted records unrecoverable.
- Clearing IndexedDB/site data deletes accounts, financial records, and any remembered device session.
- **Keep me signed in** deliberately stores the non-extractable encryption key in this browser's IndexedDB. Anyone who can open this browser profile can unlock the vault without the password until the session is signed out or the site data is cleared.
- The backup envelope reveals the source account email and timing metadata.
- There is no live cross-tab synchronization; each tab authenticates independently.
- This is a client-side security model. Malicious scripts running on the same origin while the vault is unlocked could access decrypted data, so the app should be served over HTTPS and without untrusted third-party scripts in production.
- `npm audit --omit=dev` reports 0 vulnerabilities. The full audit reports advisories in the development-only Vitest/tinypool toolchain; they are not shipped in the production bundle.
