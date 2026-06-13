# Bulwer Tailor and Laundry Services

> **Your clothes deserve nothing less than perfect.**
> Precision tailoring. Spotless laundry. Delivered to your door — no excuses.

🌐 **Live App:** [https://bulwer-tailor-and-laundry.netlify.app/](https://bulwer-tailor-and-laundry.netlify.app/)

---

## About

Bulwer Tailor and Laundry Services is a full-stack web application that digitalises a real tailoring and laundry business based in Bulwer, Berea, Durban, South Africa. The app replaces manual paper-based processes with a modern digital platform that allows customers to place orders online, track their clothes in real time, and pay securely — while giving the business owner and drivers full operational visibility through dedicated dashboards.

---

## Features

### Customer
- Sign up and log in securely
- Choose from 6 services: Washing, Ironing, Tailoring, Repairs, Alterations, Dry Cleaning
- Select clothing type from a dropdown or describe custom items
- Choose from 4 collection options:
  - Pickup from home and deliver back
  - Bring to store and deliver back
  - Pickup from home and collect from store yourself
  - Bring and collect from store yourself
- Automatic area detection — the app detects whether your address is nearby (Berea area, R15 fee) or further away (R26 fee) based on street name recognition
- Tailoring orders require body measurements (height, chest, waist, hips, shoulder, sleeve, inseam), an inspiration image upload, and an expected completion date
- Secure simulated card payment with real-time validation and auto-formatting
- Payment confirmation with invoice reference number
- Real-time order tracking with driver location, status timeline, car photo and driver details
- Leave a review for the driver after delivery

### Driver
- Dedicated driver dashboard showing incoming pickup requests
- Accept or decline orders
- Step-by-step status updates: on the way, arrived, clothes collected, dropped at store, out for delivery, delivered
- GPS location updates sent to customers as the driver moves
- Full profile with photo, licence number, vehicle details and car photo upload
- Delivery history and earnings summary

### Admin
- Live dashboard showing today's revenue, order count, active orders and deliveries
- View and manage all incoming orders in real time
- Assign drivers to pickup orders
- Track driver status and location for every active order
- Invoices generated automatically for every completed payment
- Financial reports showing daily, weekly and monthly revenue, expenses and net profit
- Driver management panel

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Routing | React Router v6 |
| Authentication | Supabase Auth |
| Database | Supabase (PostgreSQL) |
| Realtime tracking | Supabase Realtime |
| File storage | Supabase Storage |
| Maps | Leaflet + React Leaflet |
| Hosting | Netlify |

---

## Database Tables

- `profiles` — user accounts with roles (customer, driver, admin)
- `drivers` — driver vehicle details, photos and ratings
- `orders` — all customer orders with status tracking
- `tailoring_measurements` — body measurements per tailoring order
- `inspo_images` — inspiration image uploads for tailoring
- `driver_locations` — live GPS coordinates updated by drivers
- `reviews` — customer reviews for drivers
- `invoices` — auto-generated invoices per order
- `expenses` — business expense tracking for reports

---

## User Roles

The app has three distinct user roles, each with their own dashboard and navigation:

**Customer** — signs up through the app. Role is automatically set to `customer`.

**Driver** — invited manually by the admin through Supabase. Role is set to `driver` in the profiles table.

**Admin** — invited manually through Supabase. Role is set to `admin` in the profiles table. There is no self-registration for drivers or admins — only the business owner controls who gets these roles.

---

## Getting Started Locally

### Prerequisites
- Node.js 18 or higher
- A Supabase project with the database schema applied
- A `.env` file with your Supabase credentials

### Local environment setup
1. Copy `.env.example` to `.env`
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

### Installation

```bash
# Clone the repository
git clone https://github.com/LilithaMhle/Bulwer-Tailor-and-Laundry-Services.git

# Navigate into the project folder
cd Bulwer-Tailor-and-Laundry-Services

# Install dependencies
npm install

# Start the development server
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.



## Project Structure

```
src/
├── lib/
│   └── supabase.js              # Supabase client
├── context/
│   └── AuthContext.jsx          # Auth state and functions
├── components/
│   ├── BottomNav.jsx            # Role-based bottom navigation
│   └── Logo.jsx                 # Brand logo SVG
├── pages/
│   ├── Splash.jsx               # Loading/brand screen
│   ├── Login.jsx
│   ├── Signup.jsx
│   ├── ForgotPassword.jsx
│   ├── customer/
│   │   ├── CustomerDashboard.jsx
│   │   ├── PlaceOrder.jsx
│   │   ├── TailoringMeasurements.jsx
│   │   ├── Payment.jsx
│   │   ├── TrackOrder.jsx
│   │   └── CustomerOrders.jsx
│   ├── driver/
│   │   ├── DriverDashboard.jsx
│   │   ├── DriverProfile.jsx
│   │   └── DriverDeliveries.jsx
│   └── admin/
│       ├── AdminDashboard.jsx
│       ├── AdminOrders.jsx
│       ├── AdminDrivers.jsx
│       ├── InvoicePage.jsx
│       └── ReportsPage.jsx
└── App.jsx
```

---

## Business Context

This app was built as part of a digital transformation project for a small informal tailoring and laundry business in Durban. The business previously relied entirely on handwritten notebooks, cash-only payments and manual order tracking. The digital platform addresses these pain points by introducing online ordering, digital payments, automated invoicing, real-time driver tracking and business performance reporting — enabling the business to operate more efficiently and serve more customers.

---

## License

This project is proprietary. All rights reserved by the business owner. Not open for redistribution or commercial reuse without permission.

---

*Built with React, Supabase and a lot of care for the clothes.*
