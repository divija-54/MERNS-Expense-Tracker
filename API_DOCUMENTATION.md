# SmartSpend – API Documentation

## 1. Project Overview

SmartSpend is a personal finance management application built using the MERN stack.

The backend provides APIs for:

- User authentication
- Expense management
- Income management
- Recurring payment management
- Financial planning
- Savings goal management
- Savings contributions

## 2. Technology Stack

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Helmet
- express-rate-limit

## 3. Installation and Setup

Navigate to the server directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the server directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the development server:

```bash
npm run dev
```

Base URL:

```text
http://localhost:5000
```

## 4. Authentication

Authentication uses JSON Web Tokens.

For protected endpoints, include this header:

```text
Authorization: Bearer YOUR_TOKEN
```

### Register

POST `/api/auth/register`

Request body:

```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Password123"
}
```

### Login

POST `/api/auth/login`

Request body:

```json
{
  "email": "test@example.com",
  "password": "Password123"
}
```

### Get Current User

GET `/api/auth/me`

Authentication required.

## 5. Expense Management

Base route: `/api/expenses`

| Method | Endpoint   | Description         |
| ------ | ---------- | ------------------- |
| POST   | `/`        | Create expense      |
| GET    | `/`        | Get all expenses    |
| GET    | `/summary` | Get expense summary |
| PUT    | `/:id`     | Update expense      |
| DELETE | `/:id`     | Delete expense      |

Request body for creating an expense:

```json
{
  "title": "Groceries",
  "amount": 1500,
  "category": "Food",
  "date": "2026-12-17",
  "description": "Monthly groceries"
}
```

All expense endpoints require authentication.

## 6. Income Management

Base route: `/api/income`

| Method | Endpoint | Description            |
| ------ | -------- | ---------------------- |
| POST   | `/`      | Create income          |
| GET    | `/`      | Get all income records |
| PUT    | `/:id`   | Update income          |
| DELETE | `/:id`   | Delete income          |

Request body:

```json
{
  "title": "Monthly Salary",
  "amount": 30000,
  "source": "Salary",
  "date": "2026-12-01",
  "description": "December salary"
}
```

All income endpoints require authentication.

## 7. Recurring Payment Management

Base route: `/api/recurring-payments`

| Method | Endpoint         | Description              |
| ------ | ---------------- | ------------------------ |
| POST   | `/`              | Create recurring payment |
| GET    | `/`              | Get recurring payments   |
| PUT    | `/:id`           | Update recurring payment |
| DELETE | `/:id`           | Delete recurring payment |
| POST   | `/:id/mark-paid` | Mark payment as paid     |

Request body:

```json
{
  "title": "Netflix Subscription",
  "amount": 649,
  "category": "Entertainment",
  "frequency": "monthly",
  "nextDueDate": "2027-01-15",
  "isActive": true,
  "description": "Monthly subscription"
}
```

Supported frequencies:

- weekly
- monthly
- quarterly
- yearly

Mark-paid creates an expense and advances the next due date.

All endpoints require authentication.

## 8. Financial Planner

Base route: `/api/financial-planner`

| Method | Endpoint               | Description             |
| ------ | ---------------------- | ----------------------- |
| GET    | `/`                    | Get financial plan      |
| GET    | `/purchase-prediction` | Get purchase prediction |

Both endpoints require authentication.

Use the query parameters supported by your financial planner controller when requesting a selected month or purchase prediction.

## 9. Savings Goals

Base route: `/api/savings-goals`

| Method | Endpoint | Description           |
| ------ | -------- | --------------------- |
| POST   | `/`      | Create savings goal   |
| GET    | `/`      | Get all savings goals |
| PUT    | `/:id`   | Update savings goal   |
| DELETE | `/:id`   | Delete savings goal   |

Example request body:

```json
{
  "title": "New Laptop",
  "targetAmount": 60000,
  "currentAmount": 5000,
  "targetDate": "2027-06-30",
  "category": "Technology",
  "description": "Savings for a laptop"
}
```

All endpoints require authentication.

## 10. Savings Contributions

Base route: `/api/savings-contributions`

| Method | Endpoint   | Description                  |
| ------ | ---------- | ---------------------------- |
| POST   | `/:goalId` | Add contribution             |
| GET    | `/:goalId` | Get contributions for a goal |

Example request body:

```json
{
  "amount": 2000,
  "date": "2026-12-17",
  "note": "Monthly savings"
}
```

All endpoints require authentication.

## 11. Common HTTP Status Codes

| Status | Meaning                            |
| ------ | ---------------------------------- |
| 200    | Request successful                 |
| 201    | Resource created                   |
| 400    | Invalid request                    |
| 401    | Authentication required or invalid |
| 403    | Access forbidden                   |
| 404    | Resource not found                 |
| 429    | Too many requests                  |
| 500    | Internal server error              |

## 12. Security Features

SmartSpend backend includes:

- Password hashing with bcryptjs
- JWT authentication
- Protected API routes
- User-specific database queries
- Request validation
- Helmet security headers
- Authentication rate limiting
- Environment-based secrets
- MongoDB transactions for related financial operations

## 13. Notes

- Use your own MongoDB connection string.
- Never commit `.env` files.
- Use a valid JWT for protected APIs.
- Resource IDs must be valid MongoDB ObjectIds.
- Users can access only their own financial records.
