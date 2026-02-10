# 🍽️ JustInTime Restaurant - Online Food Ordering System

A full-stack web application for online restaurant food ordering with customer-facing menu browsing, cart management, secure payments, and a comprehensive owner dashboard for restaurant management.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![React](https://img.shields.io/badge/react-18.2-blue)

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [User Roles](#-user-roles)
- [Security](#-security)
- [Screenshots](#-screenshots)

## ✨ Features

### Customer Features
- 🍕 **Browse Menus** - View categorized menu items with filters (vegetarian, vegan, gluten-free)
- 🔍 **Search** - Search menu items by name or description
- 🛒 **Cart Management** - Add items, customize options, adjust quantities
- 💳 **Secure Checkout** - Multiple payment options (Credit Card, Debit Card, PayPal, Cash)
- 📦 **Order Tracking** - Real-time order status updates
- 📱 **Responsive Design** - Optimized for desktop and mobile devices

### Restaurant Owner Features
- 📊 **Dashboard** - Overview of sales, orders, and key metrics
- 🍽️ **Menu Management** - Add, edit, delete items and categories
- 📋 **Order Management** - View and update order statuses in real-time
- 📈 **Analytics** - Sales reports, popular items, revenue by category
- 👥 **Customer Data** - Track order history and customer preferences

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (via better-sqlite3)
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Helmet, Rate Limiting, CORS, bcrypt

### Frontend
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS
- **State Management**: React Context
- **HTTP Client**: Axios
- **Charts**: Recharts
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd JustInTimeRestaurant
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```
   Or manually:
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   ```

3. **Configure environment** (optional)
   
   Edit `server/.env` to customize:
   ```env
   PORT=5000
   JWT_SECRET=your-secret-key-change-in-production
   JWT_EXPIRES_IN=24h
   NODE_ENV=development
   ```

4. **Seed the database** (optional but recommended)
   ```bash
   npm run seed
   ```

5. **Start the application**
   ```bash
   npm run dev
   ```
   
   This starts both the backend (http://localhost:5000) and frontend (http://localhost:5173)

### Demo Accounts

After seeding the database:

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@justintime.com | Owner123! |
| Customer | customer@example.com | Customer123! |

## 📁 Project Structure

```
JustInTimeRestaurant/
├── client/                   # React frontend
│   ├── src/
│   │   ├── api/              # API client and endpoints
│   │   ├── components/       # Reusable UI components
│   │   │   └── layout/       # Layout components
│   │   ├── context/          # React Context providers
│   │   ├── pages/            # Page components
│   │   │   └── owner/        # Owner dashboard pages
│   │   ├── App.jsx           # Main app with routing
│   │   ├── main.jsx          # Entry point
│   │   └── index.css         # Global styles
│   ├── public/               # Static assets
│   ├── index.html
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/                   # Express backend
│   ├── db/
│   │   └── database.js       # SQLite database setup
│   ├── middleware/
│   │   ├── auth.js           # JWT authentication
│   │   └── validators.js     # Input validation
│   ├── routes/
│   │   ├── auth.js           # Authentication endpoints
│   │   ├── menu.js           # Menu management
│   │   ├── orders.js         # Order management
│   │   ├── payments.js       # Payment processing
│   │   └── analytics.js      # Analytics & reporting
│   ├── data/                 # SQLite database files
│   ├── server.js             # Express app entry
│   ├── seed.js               # Database seeder
│   └── .env                  # Environment variables
│
├── package.json              # Root package.json
└── README.md
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### Endpoints

#### Auth
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login user | Public |
| GET | `/auth/me` | Get current user profile | Auth |
| PUT | `/auth/profile` | Update user profile | Auth |

#### Menu
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/menu/categories` | Get all categories | Public |
| POST | `/menu/categories` | Create category | Owner |
| PUT | `/menu/categories/:id` | Update category | Owner |
| DELETE | `/menu/categories/:id` | Delete category | Owner |
| GET | `/menu/items` | Get available items | Public |
| GET | `/menu/items/all` | Get all items (inc. hidden) | Owner |
| GET | `/menu/items/:id` | Get item details | Public |
| POST | `/menu/items` | Create menu item | Owner |
| PUT | `/menu/items/:id` | Update menu item | Owner |
| DELETE | `/menu/items/:id` | Delete menu item | Owner |

#### Orders
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/orders` | Create new order | Auth |
| GET | `/orders` | Get user's orders | Auth |
| GET | `/orders/:id` | Get order details | Auth |
| PUT | `/orders/:id/status` | Update order status | Owner |
| PUT | `/orders/:id/cancel` | Cancel order | Auth |

#### Payments
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/payments` | Process payment | Auth |
| GET | `/payments/:orderId` | Get payment details | Auth |

#### Analytics (Owner only)
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/analytics/overview` | Dashboard overview | Owner |
| GET | `/analytics/sales` | Daily sales data | Owner |
| GET | `/analytics/popular-items` | Top selling items | Owner |
| GET | `/analytics/revenue-by-category` | Category revenue | Owner |

## 👥 User Roles

### Customer
- Browse and search menu items
- Add items to cart with customizations
- Place orders (delivery or pickup)
- Track order status
- View order history
- Cancel pending orders

### Owner/Admin
- All customer capabilities
- Manage menu items and categories
- Update order statuses
- View sales analytics
- Access dashboard with KPIs

## 🔒 Security

This application follows [OWASP Secure Coding Practices](https://owasp.org/www-project-secure-coding-practices/):

### Implemented Security Measures

1. **Authentication & Authorization**
   - JWT-based authentication with secure token storage
   - Role-based access control (RBAC)
   - Password hashing with bcrypt (12 rounds)

2. **Input Validation**
   - Server-side validation with express-validator
   - SQL injection prevention (parameterized queries)
   - XSS protection via Helmet

3. **Rate Limiting**
   - General API: 100 requests/15 min
   - Auth endpoints: 20 requests/15 min

4. **HTTP Security Headers**
   - Helmet.js for security headers
   - CORS configuration
   - Content Security Policy

5. **Data Protection**
   - Sensitive data encryption
   - Never exposing full card numbers
   - Secure session management

### Production Recommendations

For production deployment, additionally implement:

- [ ] HTTPS/TLS encryption
- [ ] Environment-specific secrets management
- [ ] Database encryption at rest
- [ ] PCI DSS compliance for real payment processing
- [ ] Web Application Firewall (WAF)
- [ ] Security logging and monitoring
- [ ] Regular security audits

## 📸 Screenshots

### Customer Interface
- Home page with featured items
- Menu page with category filters
- Shopping cart
- Checkout with payment options
- Order tracking

### Owner Dashboard
- Analytics overview
- Menu management
- Order management
- Sales reports

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📧 Support

For support, please open an issue in the repository or contact the development team.

---

Built with ❤️ for JustInTime Restaurant
