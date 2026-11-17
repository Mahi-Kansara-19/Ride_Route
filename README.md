# RideRoute

A **full‑stack MERN** application for searching buses, booking seats and managing tickets.

---

## 1. Architecture overview

```
RideRoute (root)
│
├─ backend/                # Express + Node.js API
│   ├─ src/
│   │   ├─ config/          # env config, DB connection
│   │   ├─ models/          # Mongoose schemas (User, Bus, Booking)
│   │   ├─ routes/          # Express routers (auth, users, buses, bookings)
│   │   ├─ controllers/     # Request handling logic
│   │   ├─ middleware/      # auth JWT, validation, error handling
│   │   └─ seed/            # Sample data script
│   └─ package.json
│
├─ frontend/               # React SPA (CRA or Vite)
│   ├─ src/
│   │   ├─ api/            # thin wrappers around backend endpoints
│   │   ├─ components/     # UI components – split between contributors
│   │   │   ├─ auth/        # Registration, login, logout
│   │   │   ├─ dashboard/   # User profile & booking list
│   │   │   ├─ bus-search/  # Search form & results list
│   │   │   ├─ booking/     # Seat map, passenger form, payment UI
│   │   │   └─ common/      # Layout, loaders, error displays
│   │   ├─ pages/          # React‑Router pages that compose components
│   │   ├─ hooks/          # Custom hooks (useAuth, useFetch, etc.)
│   │   └─ App.js
│   └─ package.json
│
├─ .env.example            # Keys used by both back‑ and front‑end
├─ docker-compose.yml       # Optional – spin up Mongo & app containers
└─ README.md               # (this file)
```

- **Backend** exposes a REST API secured by JWT.  It validates all input and enforces that a user can only access/modify its own bookings.
- **Frontend** is a single‑page React app that talks to the API via fetch/XHR.  All UI state (loading, empty, error) is handled locally.
- **Environment variables** keep secrets out of source control (Mongo URI, JWT secret, port numbers, etc.).

---

## 2. Folder structure (real files)

```
RideRoute/
│   .env.example
│   README.md
│   docker‑compose.yml
│
├─ backend/
│   │   package.json
│   │   tsconfig.json   (optional)
│   └─ src/
│       ├─ config/
│       │   └─ db.js
│       ├─ models/
│       │   ├─ User.js
│       │   ├─ Bus.js
│       │   └─ Booking.js
│       ├─ routes/
│       │   ├─ auth.js
│       │   ├─ users.js
│       │   ├─ buses.js
│       │   └─ bookings.js
│       ├─ controllers/
│       │   ├─ authController.js
│       │   ├─ userController.js
│       │   ├─ busController.js
│       │   └─ bookingController.js
│       ├─ middleware/
│       │   ├─ authMiddleware.js
│       │   └─ errorHandler.js
│       └─ seed/
│           └─ seedData.js
│
└─ frontend/
    │   package.json
    └─ src/
        ├─ api/
        │   └─ index.js
        ├─ components/
        │   ├─ auth/
        │   │   ├─ Register.jsx
        │   │   └─ Login.jsx
        │   ├─ dashboard/
        │   │   └─ Dashboard.jsx
        │   ├─ bus-search/
        │   │   ├─ SearchForm.jsx
        │   │   └─ SearchResults.jsx
        │   ├─ booking/
        │   │   ├─ SeatMap.jsx
        │   │   ├─ PassengerForm.jsx
        │   │   └─ PaymentMock.jsx
        │   └─ common/
        │       ├─ Layout.jsx
        │       ├─ Loader.jsx
        │       └─ ErrorMessage.jsx
        ├─ pages/
        │   ├─ HomePage.jsx
        │   ├─ LoginPage.jsx
        │   ├─ RegisterPage.jsx
        │   ├─ SearchPage.jsx
        │   └─ BookingPage.jsx
        ├─ hooks/
        │   ├─ useAuth.js
        │   └─ useFetch.js
        └─ App.js
```

---

## 3. MongoDB models & API contracts

### 3.1. Data models (Mongoose)

| Model | Fields | Description |
|-------|--------|-------------|
| **User** | `name: String`<br>`email: { type: String, unique: true }`<br>`passwordHash: String`<br>`createdAt: Date` | Stores authentication data. Passwords are **bcrypt‑hashed**. |
| **Bus** | `busNumber: String`<br>`source: String`<br>`destination: String`<br>`departureTime: Date`<br>`arrivalTime: Date`<br>`totalSeats: Number`<br>`availableSeats: [Number]` (array of seat numbers still free) <br>`fare: Number` | Represents a scheduled bus on a given date. The `availableSeats` array is refreshed by the seed script. |
| **Booking** | `user: { type: ObjectId, ref: 'User' }`<br>`bus: { type: ObjectId, ref: 'Bus' }`<br>`seats: [Number]`<br>`passengers: [{ name: String, age: Number, gender: String }]`<br>`totalFare: Number`<br>`transactionId: String` (unique UUID) <br>`createdAt: Date`<br>`status: { type: String, enum: ['CONFIRMED','CANCELLED'] }` | One booking belongs to a user and a bus. Seats are locked at creation time. |

### 3.2. API endpoints (JSON ↔ JSON)

| Method | Path | Private? | Body / Query | Response | Owner |
|--------|------|----------|--------------|----------|-------|
| **Auth** | | | | |
| POST | `/api/auth/register` | No | `{ name, email, password }` | `{ token, user }` | Rishika |
| POST | `/api/auth/login` | No | `{ email, password }` | `{ token, user }` | Rishika |
| POST | `/api/auth/logout` | Yes (JWT) | – | `{ message: "Logged out" }` | Rishika |
| **User** | | | | |
| GET | `/api/users/me` | Yes | – | User profile (no password) | Rishika |
| **Bus search** | | | | |
| GET | `/api/buses/search` | Yes | `source=&destination=&date=` (query) | `[{ busId, busNumber, times, fare, seatsAvailable }]` | Rishika |
| **Booking** | | | | |
| POST | `/api/bookings` | Yes | `{ busId, seats, passengers }` | `{ booking, transactionId }` | Mahi |
| GET | `/api/bookings` | Yes | – | `[booking,…]` (only this user) | Mahi |
| GET | `/api/bookings/:id` | Yes | – | Single booking details | Mahi |
| DELETE | `/api/bookings/:id` | Yes | – | `{ message }` (cancels, frees seats) | Mahi |

All private routes require an `Authorization: Bearer <jwt>` header.  Middleware checks the token, attaches `req.userId`, and validates ownership for `/bookings/*`.

---

## 4. Task split (who owns which files)

| Contributor | Area | Backend files | Frontend files |
|-------------|------|---------------|----------------|
| **Rishika Shah** | Authentication & user profile, bus search | `src/models/User.js`<br>`src/routes/auth.js`<br>`src/controllers/authController.js`<br>`src/routes/users.js`<br>`src/controllers/userController.js`<br>`src/routes/buses.js`<br>`src/controllers/busController.js`<br>`src/middleware/authMiddleware.js` | `src/components/auth/Register.jsx`<br>`src/components/auth/Login.jsx`<br>`src/components/dashboard/Dashboard.jsx` (profile view) <br>`src/components/bus-search/SearchForm.jsx`<br>`src/components/bus-search/SearchResults.jsx` |
| **Mahi** | Seat selection, passenger details, fare calc, payment mock, ticket generation, booking management | `src/models/Bus.js`<br>`src/models/Booking.js`<br>`src/routes/bookings.js`<br>`src/controllers/bookingController.js`<br>`src/seed/seedData.js` (sample buses) | `src/components/booking/SeatMap.jsx`<br>`src/components/booking/PassengerForm.jsx`<br>`src/components/booking/PaymentMock.jsx`<br>`src/pages/BookingPage.jsx` (orchestrates seat map → passenger → payment) <br>`src/components/dashboard/BookingList.jsx` (view & cancel) |

Both contributors share the common UI/layout components and utility hooks.

---

## 5. Running the project locally

1. **Clone / create the repo** (already in your workspace).
2. **Create a `.env` file** from the example:
   ```bash
   cp .env.example .env
   # edit .env with your own values
   ```
3. **Backend**
   ```bash
   cd backend
   npm install                # installs Express, Mongoose, bcrypt, jsonwebtoken …
   npm run seed               # inserts sample bus data
   npm start                  # runs on PORT (default 5000)
   ```
4. **Frontend**
   ```bash
   cd ../frontend
   npm install                # React, react‑router, axios, etc.
   npm start                  # starts dev server on http://localhost:3000
   ```
5. Open `http://localhost:3000` in a browser.  Register a new user, log in, search for a bus, choose seats, fill passenger details and finish the mock payment.  The *My Bookings* page shows the generated ticket with a transaction ID.

---

## 6. Manual testing checklist

| Feature | Steps | Expected result |
|---------|-------|-----------------|
| Registration | POST `/api/auth/register` via UI | New user stored, JWT returned |
| Login | POST `/api/auth/login` | JWT returned, stored in localStorage |
| Bus search | Fill source/dest/date → submit | List of matching buses appears |
| Seat map | Click a bus → open seat map → select seats | Seats become highlighted and are disabled for other users |
| Booking creation | Submit passenger form → mock payment → confirm | Booking document created, transactionId shown, seats removed from bus.availableSeats |
| Booking list | Go to Dashboard → *My Bookings* | Only bookings belonging to logged‑in user are listed |
| Cancellation | Press *Cancel* on a future booking | Booking status changes, seats are re‑added to bus.availableSeats |

---

### Next steps
We will now start coding the skeleton – `package.json` files, DB connection, model definitions and the first two routes (register & login).  Afterwards we will expand the bus search API, then the booking flow.

Feel free to ask for any clarification or to start a specific implementation step.
