const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const morgan = require('morgan');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const GATEWAY_PORT = 3000;

// ─── Service Registry ────────────────────────────────────────────────────────
const SERVICE_REGISTRY = {
  books:     { url: 'http://localhost:3001', prefix: '/api/books',     name: 'Book Service' },
  customers: { url: 'http://localhost:3002', prefix: '/api/customers', name: 'Customer Service' },
  orders:    { url: 'http://localhost:3003', prefix: '/api/orders',    name: 'Order Service' },
  inventory: { url: 'http://localhost:3004', prefix: '/api/inventory', name: 'Inventory Service' }
};

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// ─── Request Logger ──────────────────────────────────────────────────────────
app.use((req, res, next) => {
  console.log(`[GATEWAY] ${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ─── Rate Limiting (Simple) ──────────────────────────────────────────────────
const requestCounts = {};
app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  if (!requestCounts[ip]) requestCounts[ip] = { count: 0, resetTime: now + 60000 };
  if (now > requestCounts[ip].resetTime) {
    requestCounts[ip] = { count: 0, resetTime: now + 60000 };
  }
  requestCounts[ip].count++;
  if (requestCounts[ip].count > 100) {
    return res.status(429).json({ success: false, message: 'Too many requests. Please try again later.' });
  }
  next();
});

// ─── Swagger Config ──────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Online Bookstore - API Gateway',
      version: '1.0.0',
      description: `
## API Gateway for Online Bookstore Microservices

This gateway provides a **single unified entry point** (port ${GATEWAY_PORT}) to all microservices.

### Microservices Routed:
| Service          | Gateway Path         | Direct Port |
|-----------------|----------------------|-------------|
| Book Service     | /api/books           | :3001       |
| Customer Service | /api/customers       | :3002       |
| Order Service    | /api/orders          | :3003       |
| Inventory Service| /api/inventory       | :3004       |

### Benefits of API Gateway:
- ✅ Single port for all services (no need to remember 3001, 3002, 3003, 3004)
- ✅ Centralized logging and monitoring
- ✅ Rate limiting and security
- ✅ CORS management
      `,
      contact: { name: 'IT4020 - Online Bookstore Group' }
    },
    servers: [{ url: `http://localhost:${GATEWAY_PORT}`, description: 'API Gateway (Single Entry Point)' }],
    tags: [
      { name: 'Books', description: 'Book management - proxied to Book Service (:3001)' },
      { name: 'Customers', description: 'Customer management - proxied to Customer Service (:3002)' },
      { name: 'Orders', description: 'Order management - proxied to Order Service (:3003)' },
      { name: 'Inventory', description: 'Inventory management - proxied to Inventory Service (:3004)' }
    ]
  },
  apis: ['./src/routes/*.js', './src/index.js']
};
const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background-color: #1a1a2e; } .swagger-ui .topbar-wrapper img { content: url(""); } ',
  customSiteTitle: 'Online Bookstore - API Gateway'
}));

// ─── Gateway Status & Health ──────────────────────────────────────────────────

/**
 * @swagger
 * /gateway/status:
 *   get:
 *     summary: Get API Gateway status and service registry
 *     tags: [Gateway]
 *     responses:
 *       200:
 *         description: Gateway status
 */
app.get('/gateway/status', (req, res) => {
  res.json({
    gateway: 'Online Bookstore API Gateway',
    status: 'UP',
    port: GATEWAY_PORT,
    timestamp: new Date().toISOString(),
    services: Object.entries(SERVICE_REGISTRY).map(([key, svc]) => ({
      name: svc.name,
      gatewayPath: svc.prefix,
      directUrl: svc.url,
      swaggerDirect: `${svc.url}/api-docs`,
      swaggerViaGateway: `http://localhost:${GATEWAY_PORT}/api-docs`
    }))
  });
});

/**
 * @swagger
 * /gateway/health:
 *   get:
 *     summary: Health check for all services via gateway
 *     tags: [Gateway]
 *     responses:
 *       200:
 *         description: Health status of all services
 */
app.get('/gateway/health', async (req, res) => {
  const http = require('http');
  const checks = Object.entries(SERVICE_REGISTRY).map(([key, svc]) => {
    return new Promise((resolve) => {
      const req = http.get(`${svc.url}/health`, (response) => {
        let data = '';
        response.on('data', chunk => data += chunk);
        response.on('end', () => resolve({ service: svc.name, status: 'UP', port: svc.url.split(':')[2] }));
      });
      req.on('error', () => resolve({ service: svc.name, status: 'DOWN', port: svc.url.split(':')[2] }));
      req.setTimeout(2000, () => { req.destroy(); resolve({ service: svc.name, status: 'TIMEOUT', port: svc.url.split(':')[2] }); });
    });
  });
  const results = await Promise.all(checks);
  const allUp = results.every(r => r.status === 'UP');
  res.status(allUp ? 200 : 207).json({
    gateway: 'UP',
    overallStatus: allUp ? 'ALL_SERVICES_UP' : 'SOME_SERVICES_DOWN',
    services: results
  });
});

// ─── Proxy Routes ─────────────────────────────────────────────────────────────

// Book Service Proxy → strips /api prefix, forwards to :3001
app.use('/api/books', createProxyMiddleware({
  target: SERVICE_REGISTRY.books.url,
  changeOrigin: true,
  pathRewrite: { '^/api/books': '/books' },
  on: {
    error: (err, req, res) => res.status(503).json({ success: false, message: 'Book Service unavailable', error: err.message })
  }
}));

// Customer Service Proxy → strips /api prefix, forwards to :3002
app.use('/api/customers', createProxyMiddleware({
  target: SERVICE_REGISTRY.customers.url,
  changeOrigin: true,
  pathRewrite: { '^/api/customers': '/customers' },
  on: {
    error: (err, req, res) => res.status(503).json({ success: false, message: 'Customer Service unavailable', error: err.message })
  }
}));

// Order Service Proxy → strips /api prefix, forwards to :3003
app.use('/api/orders', createProxyMiddleware({
  target: SERVICE_REGISTRY.orders.url,
  changeOrigin: true,
  pathRewrite: { '^/api/orders': '/orders' },
  on: {
    error: (err, req, res) => res.status(503).json({ success: false, message: 'Order Service unavailable', error: err.message })
  }
}));

// Inventory Service Proxy → strips /api prefix, forwards to :3004
app.use('/api/inventory', createProxyMiddleware({
  target: SERVICE_REGISTRY.inventory.url,
  changeOrigin: true,
  pathRewrite: { '^/api/inventory': '/inventory' },
  on: {
    error: (err, req, res) => res.status(503).json({ success: false, message: 'Inventory Service unavailable', error: err.message })
  }
}));

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found in API Gateway',
    availableRoutes: Object.values(SERVICE_REGISTRY).map(s => s.prefix),
    hint: 'Access Swagger UI at /api-docs'
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(GATEWAY_PORT, () => {
  console.log('\n================================================');
  console.log(`   Online Bookstore - API Gateway`);
  console.log('   ================================================');
  console.log(`\n Gateway running on:  http://localhost:${GATEWAY_PORT}`);
  console.log(`Swagger UI:          http://localhost:${GATEWAY_PORT}/api-docs`);
  console.log(` Health Check:        http://localhost:${GATEWAY_PORT}/gateway/health`);
  console.log('\nService Routes (via Gateway):');
  Object.values(SERVICE_REGISTRY).forEach(svc => {
    console.log(`   ${svc.name.padEnd(20)} → http://localhost:${GATEWAY_PORT}${svc.prefix}`);
  });
  console.log('\n Direct Service URLs:');
  Object.values(SERVICE_REGISTRY).forEach(svc => {
    console.log(`   ${svc.name.padEnd(20)} → ${svc.url}/api-docs`);
  });
  console.log('\n================================================\n');
});
