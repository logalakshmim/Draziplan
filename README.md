# DARZIPLAN – Smart Tailoring Shop Management System

**DarziPlan** is a full-stack MERN (MongoDB, Express, React, Node.js) tailoring shop management platform designed to replace traditional paper notebooks with digital customer records, reusable measurements, order progress tracking, multi-installment payments, bilingual English/Tamil support, WhatsApp pickup alerts, and an **intelligent scheduling engine**.

> **Shop Pickup Only:** DarziPlan enforces an in-shop pickup policy (no home delivery). When an order reaches `Ready`, the admin generates a WhatsApp Click-to-Chat message inviting the customer to visit the shop and collect their clothes.

---

## Tech Stack

- **Frontend:** React 18 (Vite), React Router DOM, Tailwind CSS, Axios, React Hook Form, Zod, `react-i18next` (English & Tamil), Lucide React icons
- **Backend:** Node.js, Express.js (MVC architecture), Mongoose, `bcrypt`, `jsonwebtoken`, `cookie-parser`, `zod`, `helmet`, `cors`, `dotenv`
- **Database:** MongoDB (with `mongodb-memory-server` available for zero-setup automated tests)
- **DevOps:** Docker, Docker Compose, Nginx, Render Blueprint (`render.yaml`), Postman Collection

---

## Project Structure

```text
Darziplan/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, customer, measurement, worker, order, payment, scheduling, settings, dashboard
│   │   ├── middleware/      # authMiddleware, roleMiddleware, loggerMiddleware, validateMiddleware, errorMiddleware
│   │   ├── models/          # User, Customer, Worker, Measurement, Order, Payment, ShopSettings
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # schedulingService.js, whatsappService.js
│   │   ├── utils/           # jwt.js, ApiError.js, asyncHandler.js
│   │   ├── scripts/         # seed.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # api.test.js (10 integration tests)
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # layout, auth, common, charts
│   │   ├── context/         # AuthContext.jsx
│   │   ├── i18n/            # English (en.json) & Tamil (ta.json) translations
│   │   ├── pages/           # public, admin (13 pages), worker (3 pages), customer (5 pages)
│   │   ├── services/        # Axios instance & API services
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── postman/DarziPlan.postman_collection.json
├── docker-compose.yml
├── render.yaml
├── .env.example
└── README.md
```

---

## Smart Scheduling Engine (`backend/src/services/schedulingService.js`)

When creating or updating orders, DarziPlan calculates realistic completion dates using:
1. **Default/Admin-configured dress durations** (`Shirt = 2 hrs`, `Pant = 2.5 hrs`, `Blouse = 8 hrs`, `Kurta = 3 hrs`, `Salwar = 4 hrs`, `Other = 3 hrs`)
2. **Existing pending workload** ahead of the order (accounting for partial progress: `Cutting` = 75% left, `Stitching` = 50% left, `Finishing` = 20% left)
3. **Worker daily working hours & working days** (or shop capacity for unassigned orders)
4. **Shop working days** (e.g., skipping Sundays or closed days)
5. **Automatic recalculation** whenever workload, worker assignment, order status, or shop duration settings change
6. **Transparent reasoning** saved in `order.schedulingExplanation`

---

## Getting Started (Local Development)

### 1. Configure Environment Variables
Copy `.env.example` into `backend/.env` and `frontend/.env`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

> **Tip (Learning without local MongoDB):** If you do not have MongoDB installed locally, set `USE_IN_MEMORY_DB=true` in `backend/.env` to run with an automatic in-memory MongoDB seeded with demo users.

### Create the Initial Admin Account

For a persistent MongoDB database, set these values in `backend/.env` before seeding:

```env
ADMIN_NAME=Shop Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PHONE=9876543210
ADMIN_PASSWORD=use-a-unique-password-of-at-least-12-characters
```

Then run:

```bash
cd backend
npm run seed:admin
```

The command creates or updates only the configured admin account and hashes its password with bcrypt. It refuses to run against the in-memory database. The regular `npm run seed` command is for local development demo data only; it is disabled in production.

### 2. Install & Run Backend

```bash
cd backend
npm install
npm run seed   # Optional: seeds demo data into MONGO_URI
npm run dev
```

### 3. Install & Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Demo Accounts (when seeded)
- **Admin:** `admin@darziplan.com` / `password123`
- **Worker:** `worker@darziplan.com` / `password123`
- **Customer:** `customer@darziplan.com` / `password123`

### Role-specific sign-in and booking workflows

- Shop admins sign in at `/admin/login`, workers at `/worker/login`, and customers at `/customer/login`. Customer registration is available from the customer portal; admin and worker accounts must be provisioned by the shop.
- Customers can submit online booking requests with dress-specific measurements, saved measurement profiles, design instructions, and reference images. Requests remain pending until an admin reviews and accepts or rejects them.
- Admins create in-shop orders from **Create Walk-in Order** in the admin dashboard. Email is optional for walk-in customers; when omitted, they sign in with their phone number and a temporary password that the admin hands over securely.
- Online booking acceptance previews Smart Scheduling for the selected worker and all dress items. Admins can confirm the prediction or choose a different completion date.
- Workers see only orders assigned to their worker profile and advance tasks through Cutting, Stitching, Finishing, Ready, and Collected. Workers cannot change payments.
- Worker-wise records can be filtered by worker, customer, date, and status; totals distinguish advances, later customer payments, total collected, and balance. They are customer order payments, not worker earnings.
- Customers can see each order's measurements, design notes, images, payment breakdown, and payment history in **My Orders**, with saved measurement history and all receipts available in their portal.

---

## Running Automated Tests

```bash
cd backend
npm test
```

Runs the full integration test suite covering authentication, bcrypt hashing, HTTP-only JWT cookies, role-based access control, customer & measurement CRUD, smart scheduling & recalculation, WhatsApp ready notifications, payments, and role dashboards.

---

## Docker & Render Deployment

### Run with Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000/api/health`
- MongoDB: `localhost:27017`

### Deploy to Render
1. Push this repository to GitHub.
2. Create a free MongoDB Atlas cluster and copy its `MONGO_URI`.
3. In Render, choose **New -> Blueprint** and select this repository (`render.yaml` configures both the Node backend and React static frontend).
4. Set `MONGO_URI`, `CLIENT_URL` (your Render frontend URL), and `VITE_API_URL` (your Render backend URL + `/api`).
