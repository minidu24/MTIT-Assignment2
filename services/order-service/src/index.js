const express = require('express');
const cors = require('cors');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());

// ─── In-Memory Data Store ───────────────────────────────────────────────────
let orders = [
  {
    id: 'ORD-001',
    customerId: '1',
    items: [{ bookId: '1', title: 'The Great Gatsby', quantity: 1, unitPrice: 12.99 }, { bookId: '3', title: 'Clean Code', quantity: 2, unitPrice: 34.99 }],
    totalAmount: 82.97,
    status: 'Delivered',
    paymentStatus: 'Paid',
    shippingAddress: '12 Main St, Colombo',
    createdAt: '2026-02-10T08:30:00Z',
    updatedAt: '2026-02-13T14:00:00Z'
  }
];

// ─── Swagger Config ─────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Order Service API',
      version: '1.0.0',
      description: 'Microservice for managing orders in the Online Bookstore',
      contact: { name: 'IT4020 Group - Order Service Member' }
    },
    servers: [{ url: `http://localhost:${PORT}`, description: 'Direct Access' }]
  },
  apis: ['./src/index.js']
};
const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── Routes ─────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get all orders
 *     tags: [Orders]
 *     responses:
 *       200:
 *         description: List of orders
 */
app.get('/orders', (req, res) => {
  res.json({ success: true, count: orders.length, data: orders });
});

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get an order by ID
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order found
 *       404:
 *         description: Order not found
 */
app.get('/orders/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, data: order });
});

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Place a new order
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customerId, items, shippingAddress]
 *             properties:
 *               customerId: { type: string }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     bookId: { type: string }
 *                     title: { type: string }
 *                     quantity: { type: integer }
 *                     unitPrice: { type: number }
 *               shippingAddress: { type: string }
 *     responses:
 *       201:
 *         description: Order placed
 */
app.post('/orders', (req, res) => {
  const { customerId, items, shippingAddress } = req.body;
  if (!customerId || !items || !items.length || !shippingAddress) {
    return res.status(400).json({ success: false, message: 'Missing required fields: customerId, items, shippingAddress' });
  }
  const totalAmount = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const newOrder = {
    id: `ORD-${String(orders.length + 1).padStart(3, '0')}`,
    customerId,
    items,
    totalAmount: Math.round(totalAmount * 100) / 100,
    status: 'Pending',
    paymentStatus: 'Pending',
    shippingAddress,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  orders.push(newOrder);
  res.status(201).json({ success: true, message: 'Order placed successfully', data: newOrder });
});

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Processing, Shipped, Delivered, Cancelled]
 *     responses:
 *       200:
 *         description: Status updated
 */
app.patch('/orders/:id/status', (req, res) => {
  const index = orders.findIndex(o => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Order not found' });
  const validStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!validStatuses.includes(req.body.status)) {
    return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }
  orders[index].status = req.body.status;
  orders[index].updatedAt = new Date().toISOString();
  res.json({ success: true, message: 'Order status updated', data: orders[index] });
});

/**
 * @swagger
 * /orders/{id}:
 *   delete:
 *     summary: Cancel/delete an order
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order cancelled
 */
app.delete('/orders/:id', (req, res) => {
  const index = orders.findIndex(o => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Order not found' });
  orders[index].status = 'Cancelled';
  orders[index].updatedAt = new Date().toISOString();
  res.json({ success: true, message: 'Order cancelled', data: orders[index] });
});

// Health check
app.get('/health', (req, res) => res.json({ service: 'Order Service', status: 'UP', port: PORT }));

app.listen(PORT, () => {
  console.log(` Order Service running on http://localhost:${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
