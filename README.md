# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Roll Number:** `2601040029`

SkillSwap is a responsive peer-to-peer skill exchange and time-credit web application where students teach what they know, learn what they need, and pay each other in time credits instead of money. Every credit is tracked in an immutable ledger so member balances always reconcile.

---

## Core Modules

1. **Skill Marketplace**
   - Displays 14 pre-seeded peer skill offers with title, mentor name, category, level (`Beginner`, `Intermediate`, `Advanced`), duration (`30` or `60` minutes), credit cost (`1–5` credits), dynamic average rating, and live open slot count.
   - Real-time search by skill title or mentor name, independent and combined category/level filters, and sorting by rating, credit cost (low/high), or open slots.
   - Offers with `0` future open slots display **Fully Booked** with booking disabled.
   - Personalized category recommendations based on a member's past bookings.

2. **Credit Wallet**
   - Every member starts with **10 credits**.
   - Live balance always equals `startingCredits + sum(ledgerEntries)`.
   - Complete transaction ledger (`booking`, `refund`, `earning`) displaying date, type, booking ID, session details, and credit delta.
   - Built-in system ledger integrity check, transaction type filter, and sanitized CSV export (`Export CSV`).

3. **Session Booking & Validation**
   - Time slots span the next 7 days, with 1 learner per slot.
   - Booking deducts credits immediately, generates a unique booking ID (`BK-XXXX`), decrements open slots, and appends a ledger entry.
   - Strictly blocks invalid bookings with zero credit deduction and clear error feedback for:
     - Insufficient credits
     - Already booked or past time slots
     - Maximum **3 active bookings** reached
     - Overlapping session times
     - Self-booking one's own skill offer

4. **My Sessions**
   - Lists learner sessions (`Booked`, `Completed`, `Cancelled`) with status filters and an upcoming schedule agenda view.
   - Enforces the **2-hour cancellation rule**:
     - `>= 2 hours` before start: **100% full refund**
     - `< 2 hours` before start: **50% refund, rounded down** (`Math.floor(creditsPaid * 0.5)`)
   - Cancelling releases the time slot back to the marketplace and records a refund ledger entry.
   - Allows rating each `Completed` session **once** (1–5 stars + optional note), updating the offer's average rating.

5. **Mentor Desk**
   - Create and publish new skill offers with validation (title, description, category, level, `30`/`60` min duration, `1–5` credit cost, and at least one non-overlapping future slot within 7 days).
   - View incoming bookings sorted by start time.
   - Mark `Booked` sessions as `Completed` **only after start time**, transferring credits to the mentor's wallet with an `earning` ledger entry. `Cancelled` sessions cannot be completed.
   - Includes a Top Mentors Leaderboard ranked by completed sessions.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **State & Persistence:** Single-source-of-truth domain engine (`src/engine/skillswapEngine.ts`) synced to browser `localStorage` (`skillswap_platform_state_v1`) so all balances, bookings, offers, ratings, and ledger entries survive page refreshes.
- **No Sign-In Required:** Switch seamlessly between 5 demo members (`Aarav Mehta`, `Maya Lin`, `Rohan Kulkarni`, `Elena Vance`, `Kabir Sharma`) from the header dropdown, plus a **Reset Demo** button to restore initial seed data.

---

## Project Structure

```text
src/
├── components/
│   ├── AcidMotifs.tsx        # Ambient backdrop, marquee, and spiky vector accents
│   ├── Header.tsx            # Sticky navigation, responsive mobile/tablet nav, member switcher
│   ├── LandingBanner.tsx     # Hero banner, editable roll number (2601040029), wallet summary, Reset Demo
│   ├── MarketplaceView.tsx   # Search, filters, sorting, recommendations, and booking modal
│   ├── WalletView.tsx        # Balance reconciliation, ledger filters, responsive ledger, CSV export
│   ├── MySessionsView.tsx    # Learner session list, schedule view, 2-hour cancel rule, 1-time rating
│   ├── MentorDeskView.tsx    # Offer creator, booking completion controls, mentor leaderboard
│   └── ToastBanner.tsx       # Action confirmation and error notifications
├── data/
│   └── seedData.ts           # Pre-seeded members, 14 offers, bookings, and ledger entries
├── engine/
│   └── skillswapEngine.ts    # Pure validation, booking, refund, completion, rating, and ledger rules
├── hooks/
│   └── useSkillSwapStore.ts  # Synchronous ref-guarded state store and localStorage persistence
├── types/
│   └── skillswap.ts          # Domain TypeScript types
├── App.tsx
├── index.css
└── main.tsx
```

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Install & Run Locally

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

### Build & Type Check

```bash
npm run lint    # Runs tsc --noEmit
npm run build   # Builds production bundle into dist/
npm run preview # Previews the production build
```

---

## Pre-Seeded Demo Scenarios

The seed dataset is ready to demonstrate every core rule immediately (and can be restored anytime via **Reset Demo**):

- **Complete after start time:** Switch to **Aarav Mehta** (`m1`) -> **Mentor Desk** -> mark `BK-1001` Completed (`+3 CR`).
- **Block completion before start time:** As **Aarav Mehta** (`m1`) -> **Mentor Desk** -> try completing `BK-1006` (blocked).
- **50% refund (`< 2h` rule):** Switch to **Maya Lin** (`m2`) -> **My Sessions** -> cancel `BK-1002` (3 CR paid -> refunds `1 CR`).
- **Rate once (`Completed` session):** As **Maya Lin** (`m2`) -> **My Sessions** -> rate `BK-1003` (`1–5`).
- **Full refund (`>= 2h` rule):** Switch to **Rohan Kulkarni** (`m3`) -> **My Sessions** -> cancel `BK-1004` (`2 CR` refunded, slot reopens).
- **Insufficient credits block:** Switch to **Elena Vance** (`m4`, `4 CR`) -> try booking a `5 CR` offer in **Marketplace**.
- **Fully Booked offer:** View **Public Speaking & Demo Pitching** (`offer-14`) in **Marketplace**.
