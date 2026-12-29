# CaterPro – Backend API

CaterPro is a full-stack catering management platform that connects customers with catering service providers. This repository contains the backend REST API, authentication system, database integration, booking management, payment processing, and administrative functionality.

## Technologies Used

- Node.js
- Express.js 5
- MongoDB
- Mongoose
- Better Auth
- JWT (JSON Web Token)
- SSLCommerz (Payment Gateway)
- Gemini AI (AI Integration)

## Core Features

### Authentication and Authorization
- User registration and login.
- Customer, Catering Manager, and Admin roles.
- JWT-based authentication.
- Role-based route protection.
- Manager application and administrator approval.
- Account activation and deactivation.

### Category Management
- Create, update, and deactivate catering categories.
- Retrieve active categories.
- Administrator-only category management.

### Package Management
- Create and manage catering packages.
- Associate packages with categories and managers.
- Search and filter packages.
- Price sorting and pagination.
- Package activation and deactivation.
- Manager ownership protection.

### Booking Management
- Create catering bookings.
- Manage customer and manager bookings.
- Update booking status.
- Track event details, guest counts, and booking amounts.

### Payment Management
- Payment records and transaction tracking.
- Payment gateway integration.
- Payment status management.

### Admin Management
- Dashboard overview statistics.
- Customer management.
- Catering manager management.
- Manager application approval and rejection.
- Package, category, booking, and transaction management.

### AI Integration
- AI-powered catering assistance through the AI API.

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

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/Aysha014/caterpro-server.git
```

### 2. Navigate to the project

```bash
cd caterpro-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory.

```env
PORT=8000

MONGO_URI=your_mongodb_connection_string

BETTER_AUTH_URL=http://localhost:8000
BETTER_AUTH_SECRET=your_secure_auth_secret

CLIENT_URL=http://localhost:3000

SSL
