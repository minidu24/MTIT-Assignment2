const express = require('express');
const cors = require('cors');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ─── In-Memory Data Store ───────────────────────────────────────────────────
let books = [
  { id: '1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'Fiction', price: 12.99, isbn: '978-0-7432-7356-5', publishedYear: 1925, description: 'A story of the fabulously wealthy Jay Gatsby.' }
];

// ─── Swagger Config ─────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Book Service API',
      version: '1.0.0',
      description: 'Microservice for managing books in the Online Bookstore',
      contact: { name: 'IT4020 Group - Book Service Member' }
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
 * /books:
 *   get:
 *     summary: Get all books
 *     tags: [Books]
 *     responses:
 *       200:
 *         description: List of all books
 */
app.get('/books', (req, res) => {
  const { genre, author } = req.query;
  let result = [...books];
  if (genre) result = result.filter(b => b.genre.toLowerCase() === genre.toLowerCase());
  if (author) result = result.filter(b => b.author.toLowerCase().includes(author.toLowerCase()));
  res.json({ success: true, count: result.length, data: result });
});

/**
 * @swagger
 * /books/{id}:
 *   get:
 *     summary: Get a book by ID
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Book found
 *       404:
 *         description: Book not found
 */
app.get('/books/:id', (req, res) => {
  const book = books.find(b => b.id === req.params.id);
  if (!book) return res.status(404).json({ success: false, message: 'Book not found' });
  res.json({ success: true, data: book });
});

/**
 * @swagger
 * /books:
 *   post:
 *     summary: Add a new book
 *     tags: [Books]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, author, genre, price, isbn, publishedYear]
 *             properties:
 *               title: { type: string }
 *               author: { type: string }
 *               genre: { type: string }
 *               price: { type: number }
 *               isbn: { type: string }
 *               publishedYear: { type: integer }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Book created
 */
app.post('/books', (req, res) => {
  const { title, author, genre, price, isbn, publishedYear, description } = req.body;
  if (!title || !author || !genre || !price || !isbn) {
    return res.status(400).json({ success: false, message: 'Missing required fields: title, author, genre, price, isbn' });
  }
  const newBook = { id: uuidv4(), title, author, genre, price, isbn, publishedYear, description };
  books.push(newBook);
  res.status(201).json({ success: true, message: 'Book created successfully', data: newBook });
});

/**
 * @swagger
 * /books/{id}:
 *   put:
 *     summary: Update a book
 *     tags: [Books]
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
 *               title: { type: string }
 *               author: { type: string }
 *               genre: { type: string }
 *               price: { type: number }
 *               isbn: { type: string }
 *               publishedYear: { type: integer }
 *               description: { type: string }
 *     responses:
 *       200:
 *         description: Book updated
 *       404:
 *         description: Book not found
 */
app.put('/books/:id', (req, res) => {
  const index = books.findIndex(b => b.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Book not found' });

  const { title, author, genre, price, isbn, publishedYear, description } = req.body;
  const updatedFields = {
    ...(title !== undefined && { title }),
    ...(author !== undefined && { author }),
    ...(genre !== undefined && { genre }),
    ...(price !== undefined && { price }),
    ...(isbn !== undefined && { isbn }),
    ...(publishedYear !== undefined && { publishedYear }),
    ...(description !== undefined && { description })
  };

  books[index] = { ...books[index], ...updatedFields, id: req.params.id };
  res.json({ success: true, message: 'Book updated successfully', data: books[index] });
});

/**
 * @swagger
 * /books/{id}:
 *   delete:
 *     summary: Delete a book
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Book deleted
 *       404:
 *         description: Book not found
 */
app.delete('/books/:id', (req, res) => {
  const index = books.findIndex(b => b.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Book not found' });
  const deleted = books.splice(index, 1);
  res.json({ success: true, message: 'Book deleted successfully', data: deleted[0] });
});

// Health check
app.get('/health', (req, res) => res.json({ service: 'Book Service', status: 'UP', port: PORT }));

app.listen(PORT, () => {
  console.log(` Book Service running on http://localhost:${PORT}`);
  console.log(` Swagger UI: http://localhost:${PORT}/api-docs`);
});
