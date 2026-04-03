const express = require('express');
const cors = require('cors');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = 3004;

app.use(cors());
app.use(express.json());

// ─── In-Memory Data Store ───────────────────────────────────────────────────
let inventory = [
  { bookId: '1', title: 'The Great Gatsby', stockQuantity: 45, warehouseLocation: 'A-12', reorderLevel: 10, lastRestocked: '2026-01-20' },
 
];

// ─── Swagger Config ─────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Inventory Service API',
      version: '1.0.0',
      description: 'Microservice for managing book inventory in the Online Bookstore',
      contact: { name: 'IT4020 Group - Inventory Service Member' }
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
 * /inventory:
 *   get:
 *     summary: Get full inventory
 *     tags: [Inventory]
 *     responses:
 *       200:
 *         description: Full inventory list
 */
app.get('/inventory', (req, res) => {
  res.json({ success: true, count: inventory.length, data: inventory });
});

/**
 * @swagger
 * /inventory/{bookId}:
 *   get:
 *     summary: Get inventory for a specific book
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Inventory record found
 *       404:
 *         description: Book not found in inventory
 */
app.get('/inventory/:bookId', (req, res) => {
  const item = inventory.find(i => i.bookId === req.params.bookId);
  if (!item) return res.status(404).json({ success: false, message: 'Book not found in inventory' });
  res.json({ success: true, data: item });
});

/**
 * @swagger
 * /inventory:
 *   post:
 *     summary: Add a new book to inventory
 *     tags: [Inventory]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bookId, title, stockQuantity, warehouseLocation]
 *             properties:
 *               bookId: { type: string }
 *               title: { type: string }
 *               stockQuantity: { type: integer }
 *               warehouseLocation: { type: string }
 *               reorderLevel: { type: integer }
 *     responses:
 *       201:
 *         description: Added to inventory
 */
app.post('/inventory', (req, res) => {
  const { bookId, title, stockQuantity, warehouseLocation, reorderLevel } = req.body;
  if (!bookId || !title || stockQuantity === undefined || !warehouseLocation) {
    return res.status(400).json({ success: false, message: 'Missing required fields: bookId, title, stockQuantity, warehouseLocation' });
  }
  if (inventory.find(i => i.bookId === bookId)) {
    return res.status(409).json({ success: false, message: 'Book already exists in inventory. Use PATCH to update stock.' });
  }
  const newItem = {
    bookId, title,
    stockQuantity: parseInt(stockQuantity),
    warehouseLocation,
    reorderLevel: reorderLevel || 10,
    lastRestocked: new Date().toISOString().split('T')[0]
  };
  inventory.push(newItem);
  res.status(201).json({ success: true, message: 'Book added to inventory', data: newItem });
});

/**
 * @swagger
 * /inventory/{bookId}/restock:
 *   patch:
 *     summary: Restock a book
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: integer, description: "Amount to add to existing stock" }
 *     responses:
 *       200:
 *         description: Stock updated
 */
app.patch('/inventory/:bookId/restock', (req, res) => {
  const index = inventory.findIndex(i => i.bookId === req.params.bookId);
  if (index === -1) return res.status(404).json({ success: false, message: 'Book not found in inventory' });
  const qty = parseInt(req.body.quantity);
  if (!qty || qty <= 0) return res.status(400).json({ success: false, message: 'Quantity must be a positive number' });
  inventory[index].stockQuantity += qty;
  inventory[index].lastRestocked = new Date().toISOString().split('T')[0];
  res.json({ success: true, message: `Restocked ${qty} units. New stock: ${inventory[index].stockQuantity}`, data: inventory[index] });
});



/**
 * @swagger
 * /inventory/{bookId}:
 *   delete:
 *     summary: Remove a book from inventory
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Removed from inventory
 */
app.delete('/inventory/:bookId', (req, res) => {
  const index = inventory.findIndex(i => i.bookId === req.params.bookId);
  if (index === -1) return res.status(404).json({ success: false, message: 'Book not found in inventory' });
  const deleted = inventory.splice(index, 1);
  res.json({ success: true, message: 'Book removed from inventory', data: deleted[0] });
});

// Health check
app.get('/health', (req, res) => res.json({ service: 'Inventory Service', status: 'UP', port: PORT }));

app.listen(PORT, () => {
  console.log(` Inventory Service running on http://localhost:${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
