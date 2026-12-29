# CaterPro – Backend API

CaterPro is a full-stack catering management platform that connects customers with catering service providers. It simplifies catering package management, event bookings, payments, and administrative operations.

This repository contains the backend REST API, authentication system, database integration, business logic, and administrative functionality.

## Live Deployment

- **Backend API:** https://caterpro-server-theta.vercel.app/
- **Frontend Application:** https://caterpro-client-beige.vercel.app/
- **API Health Check:** https://caterpro-server-theta.vercel.app/health

## Technologies Used

- Node.js
- Express.js 5
- MongoDB
- Mongoose
- Better Auth
- JWT (JSON Web Token)
- SSLCommerz Payment Gateway
- Gemini AI

## Core Features

### 1. Authentication and Authorization
- User registration and login.
- Customer, Catering Manager, and Admin roles.
- JWT-based authentication.
- Role-based access control.
- Manager application and administrator approval.
- Account activation and deactivation.

### 2. Category Management
- Create, update, and deactivate catering categories.
- Retrieve available categories.
- Administrator-only category management.

### 3. Catering Package Management
- Create and manage catering packages.
- Associate packages with categories and managers.
- Search and filter packages.
- Price sorting and pagination.
- Activate and deactivate packages.
- Manager ownership protection.

### 4. Booking Management
- Create catering bookings.
- Manage customer and manager bookings.
- Update booking status.
- Track event dates, locations, guest counts, and booking amounts.

### 5. Payment Management
- Payment transaction records.
- SSLCommerz payment gateway integration.
- Payment status tracking.
- Customer and manager payment management.

### 6. Admin Management
- Dashboard overview statistics.
- Customer management.
- Catering manager management.
- Manager application approval and rejection.
- Package and category management.
- Booking and transaction monitoring.

### 7. AI Integration
- AI-powered catering assistance.
- Gemini AI integration for catering-related functionality.

## Project Structure

```text
caterpro-server/
├── config/
│   ├── auth.js
│   ├── db.js
│   └── mongoClient.js
├── controllers/
├── middleware/
├── models/
├── routes/
├── utils/
├── .env
├── .gitignore
├── package.json
└── server.js
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB database

### 1. Clone the repository

```bash
git clone https://github.com/Aysha014/caterpro-server.git
```

### 2. Navigate to the project directory

```bash
cd caterpro-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

```env
PORT=8000

MONGO_URI=your_mongodb_connection_string

BETTER
