#  Online Bookstore - Microservices Architecture
**IT4020: Modern Topics in IT | Assignment 2 | 2026**

---

##  Architecture Overview

```
                         ┌─────────────────────────────────────────┐
                         │         API GATEWAY  :3000               │
                         │   Single entry point for all services    │
                         │   • Swagger UI: localhost:3000/api-docs  │
                         │   • Health:    localhost:3000/gateway/health │
                         └────────────┬────────────────────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                            │
          ▼                           ▼                            ▼                           ▼
┌──────────────────┐     ┌───────────────────┐     ┌──────────────────┐     ┌───────────────────┐
│  Book Service    │     │ Customer Service  │     │  Order Service   │     │ Inventory Service │
│    :3001         │     │     :3002         │     │     :3003        │     │     :3004         │
│                  │     │                   │     │                  │     │                   │
│ GET  /books      │     │ GET  /customers   │     │ GET  /orders     │     │ GET  /inventory   │
│ POST /books      │     │ POST /customers   │     │ POST /orders     │     │ POST /inventory   │
│ PUT  /books/:id  │     │ PUT  /customers/: │     │ PATCH .../status │     │ PATCH .../restock │
│ DEL  /books/:id  │     │ DEL  /customers/: │     │ DEL  /orders/:id │     │ PATCH .../deduct  │
└──────────────────┘     └───────────────────┘     └──────────────────┘     └───────────────────┘
```

---

## Folder Structure

```
online-bookstore/
├── api-gateway/
│   ├── package.json
│   └── src/
│       └── index.js           ← API Gateway (port 3000)
├── services/
│   ├── book-service/
│   │   ├── package.json
│   │   └── src/
│   │       └── index.js       ← Book Service (port 3001)
│   ├── customer-service/
│   │   ├── package.json
│   │   └── src/
│   │       └── index.js       ← Customer Service (port 3002)
│   ├── order-service/
│   │   ├── package.json
│   │   └── src/
│   │       └── index.js       ← Order Service (port 3003)
│   └── inventory-service/
│       ├── package.json
│       └── src/
│           └── index.js       ← Inventory Service (port 3004)
├── package.json
└── README.md
```

---

## Setup & Running

### Step 1 — Install all dependencies

```bash
# Install for each service
cd api-gateway && npm install && cd ..
cd services/book-service && npm install && cd ../..
cd services/customer-service && npm install && cd ../..
cd services/order-service && npm install && cd ../..
cd services/inventory-service && npm install && cd ../..
```

### Step 2 — Start all services (open 5 separate terminals)

```bash
# Terminal 1 - Book Service (port 3001)
cd services/book-service && npm start

# Terminal 2 - Customer Service (port 3002)
cd services/customer-service && npm start

# Terminal 3 - Order Service (port 3003)
cd services/order-service && npm start

# Terminal 4 - Inventory Service (port 3004)
cd services/inventory-service && npm start

# Terminal 5 - API Gateway (port 3000)
cd api-gateway && npm start
```

---

## Access URLs

### Via API Gateway (Single Port - port 3000)
| Endpoint                              | Description              |
|---------------------------------------|--------------------------|
| `GET  localhost:3000/api/books`       | Get all books            |
| `POST localhost:3000/api/books`       | Add a book               |
| `GET  localhost:3000/api/customers`   | Get all customers        |
| `POST localhost:3000/api/customers`   | Register a customer      |
| `GET  localhost:3000/api/orders`      | Get all orders           |
| `POST localhost:3000/api/orders`      | Place an order           |
| `GET  localhost:3000/api/inventory`   | Get inventory            |
| `PATCH localhost:3000/api/inventory/:id/restock` | Restock books |
| `GET  localhost:3000/api-docs`        | **Swagger UI (Gateway)** |
| `GET  localhost:3000/gateway/health`  | Health check all services|

### Direct Access (Separate Ports)
| Service           | Swagger UI                          |
|-------------------|-------------------------------------|
| Book Service      | `http://localhost:3001/api-docs`    |
| Customer Service  | `http://localhost:3002/api-docs`    |
| Order Service     | `http://localhost:3003/api-docs`    |
| Inventory Service | `http://localhost:3004/api-docs`    |

---

##  Group Members & Contributions

| Member | Service Owned         | Port |
|--------|-----------------------|------|
| Member 1 | Book Service        | 3001 |
| Member 2 | Customer Service    | 3002 |
| Member 3 | Order Service       | 3003 |
| Member 4 | Inventory Service   | 3004 |

---

## Key Concepts Demonstrated

1. **Microservice per Domain** — Each business domain (Books, Customers, Orders, Inventory) is an independent service
2. **API Gateway** — Single entry point on port 3000 eliminates the need to know individual ports
3. **Swagger/OpenAPI** — Each service has auto-generated documentation; accessible both directly and via gateway
4. **Independent Deployment** — Each service can be started/stopped independently
5. **Health Checks** — Gateway can probe all services to check availability

---
*IT4020 Modern Topics in IT | SLIIT | 2026*
