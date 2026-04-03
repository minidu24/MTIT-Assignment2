const express = require('express');
const cors = require('cors');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

// ─── In-Memory Data Store ───────────────────────────────────────────────────
let customers = [
  { id: '1', firstName: 'Alice', lastName: 'Johnson', email: 'alice@example.com', phone: '+94771234567', address: '12 Main St, Colombo', membershipType: 'Premium', joinedDate: '2024-01-15' }
  
];

// ─── Swagger Config ─────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Customer Service API',
      version: '1.0.0',
      description: 'Microservice for managing customers in the Online Bookstore',
      contact: { name: 'IT4020 Group - Customer Service Member' }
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
 * /customers:
 *   get:
 *     summary: Get all customers
 *     tags: [Customers]
 *     responses:
 *       200:
 *         description: List of all customers
 */
app.get('/customers', (req, res) => {
  const { membershipType } = req.query;
  let result = [...customers];
  if (membershipType) result = result.filter(c => c.membershipType.toLowerCase() === membershipType.toLowerCase());
  res.json({ success: true, count: result.length, data: result });
});

/**
 * @swagger
 * /customers/{id}:
 *   get:
 *     summary: Get a customer by ID
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer found
 *       404:
 *         description: Customer not found
 */
app.get('/customers/:id', (req, res) => {
  const customer = customers.find(c => c.id === req.params.id);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
  res.json({ success: true, data: customer });
});

/**
 * @swagger
 * /customers:
 *   post:
 *     summary: Register a new customer
 *     tags: [Customers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, phone, address]
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               membershipType: { type: string, enum: [Standard, Premium] }
 *     responses:
 *       201:
 *         description: Customer registered
 */
app.post('/customers', (req, res) => {
  const { firstName, lastName, email, phone, address, membershipType } = req.body;
  if (!firstName || !lastName || !email || !phone) {
    return res.status(400).json({ success: false, message: 'Missing required fields: firstName, lastName, email, phone' });
  }
  if (customers.find(c => c.email === email)) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }
  const newCustomer = {
    id: uuidv4(), firstName, lastName, email, phone,
    address: address || '',
    membershipType: membershipType || 'Standard',
    joinedDate: new Date().toISOString().split('T')[0]
  };
  customers.push(newCustomer);
  res.status(201).json({ success: true, message: 'Customer registered successfully', data: newCustomer });
});

/**
 * @swagger
 * /customers/{id}:
 *   put:
 *     summary: Update customer details
 *     tags: [Customers]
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
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               membershipType: { type: string, enum: [Standard, Premium] }
 *     responses:
 *       200:
 *         description: Customer updated
 */
app.put('/customers/:id', (req, res) => {
  const index = customers.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Customer not found' });

  const { firstName, lastName, email, phone, address, membershipType } = req.body;
  const updatedFields = {
    ...(firstName !== undefined && { firstName }),
    ...(lastName !== undefined && { lastName }),
    ...(email !== undefined && { email }),
    ...(phone !== undefined && { phone }),
    ...(address !== undefined && { address }),
    ...(membershipType !== undefined && { membershipType })
  };

  customers[index] = { ...customers[index], ...updatedFields, id: req.params.id };
  res.json({ success: true, message: 'Customer updated successfully', data: customers[index] });
});

/**
 * @swagger
 * /customers/{id}:
 *   delete:
 *     summary: Delete a customer
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer deleted
 */
app.delete('/customers/:id', (req, res) => {
  const index = customers.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Customer not found' });
  const deleted = customers.splice(index, 1);
  res.json({ success: true, message: 'Customer deleted successfully', data: deleted[0] });
});

// Health check
app.get('/health', (req, res) => res.json({ service: 'Customer Service', status: 'UP', port: PORT }));

app.listen(PORT, () => {
  console.log(` Customer Service running on http://localhost:${PORT}`);
  console.log(` Swagger UI: http://localhost:${PORT}/api-docs`);
});
