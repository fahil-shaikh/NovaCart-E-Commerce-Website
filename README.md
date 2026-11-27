
# NovaCart – E-Commerce Website

NovaCart is a full-stack e-commerce web application developed as part of the Auspify Technologies Full Stack Development Internship (Task 4).

It provides a platform where customers can register, browse electronics, manage shopping carts, place orders and view their purchase history.

## Technology Stack

### Frontend
- React.js
- HTML5
- CSS3
- JavaScript
- React Router
- Lucide React

### Backend
- Node.js
- Express.js
- REST APIs
- JWT Authentication
- bcryptjs

### Database
- MySQL 8.0
- mysql2

## Main Features

### Customer Features
- Customer registration and login
- Secure password hashing
- Product browsing
- Product search and category filtering
- Price sorting
- Shopping cart management
- Quantity updates
- Cash on Delivery checkout
- Order history
- Individual order details

### Administrator Features
- Administrator authentication
- Add products
- Update product information
- Remove products from the active catalog
- View customer orders
- Update order status
- Monitor product inventory

## Project Structure

```text
NovaCart/
├── backend/
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/fahil-shaikh/NovaCart-E-Commerce-Website.git
cd NovaCart
```

Replace USERNAME and the repository URL with the actual GitHub repository details.

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the backend folder:

```env
PORT=5000
DB_HOST=localhost
DB_USER=novacart_app
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=novacart_db
JWT_SECRET=YOUR_SECURE_SECRET
```

Never upload the `.env` file to GitHub.

### 4. Set up MySQL

Create the `novacart_db` database and configure the following tables:

- users
- products
- cart_items
- orders
- order_items

Configure a MySQL user with appropriate database permissions.

### 5. Start the backend

```bash
npm run dev
```

Backend address:

http://localhost:5000

### 6. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
npm install react-router-dom lucide-react
```

### 7. Start the frontend

```bash
npm run dev
```

Frontend address:

http://localhost:5173

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Customer registration |
| POST | /api/auth/login | Customer login |
| GET | /api/health | Backend and database check |
| GET | /api/products | List products |
| GET | /api/products/:id | Product details |
| POST | /api/products | Add product (admin) |
| PUT | /api/products/:id | Update product (admin) |
| DELETE | /api/products/:id | Remove product (admin) |
| GET | /api/cart | Retrieve customer cart |
| POST | /api/cart | Add item to cart |
| PUT | /api/cart/:id | Update cart quantity |
| DELETE | /api/cart/:id | Remove cart item |
| POST | /api/orders | Place an order |
| GET | /api/orders | Customer order history |
| GET | /api/orders/:id | Individual order details |
| GET | /api/admin/orders | View all orders (admin) |
| PATCH | /api/admin/orders/:id/status | Update order status (admin) |

## Security

- Passwords are hashed using bcryptjs.
- JWT authentication protects private APIs.
- Administrator APIs require administrator permissions.
- SQL queries use parameterized statements.
- Environment variables store database credentials and secrets.
- Customers can access only their own carts and orders.

## Payment Information

The application currently supports Cash on Delivery (COD) as its checkout payment method. It does not integrate a live payment gateway.

## Testing

The frontend production build can be checked using:

```bash
cd frontend
npm run build
```

The backend syntax can be checked using:

```bash
cd backend
node --check server.js
```

## Internship Project

**Organization:** Auspify Technologies

**Program:** Full Stack Development Internship

**Task:** Task 4 – E-Commerce Website

**Project:** NovaCart

## Project Screenshots

### 1. Homepage
![Homepage](screenshots/01-homepage.png)

### 2. Shopping Cart
![Shopping Cart](screenshots/02-shopping-cart.png)

### 3. Checkout
![Checkout](screenshots/03-checkout.png)

### 4. My Orders
![My Orders](screenshots/04-my-orders.png)

### 5. Admin Order Management
![Admin Order Management](screenshots/05-admin-order-management.png)

### 6. Admin Product Management
![Admin Product Management](screenshots/06-admin-product-management.png)
