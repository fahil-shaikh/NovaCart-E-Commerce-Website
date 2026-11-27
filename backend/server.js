
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('./db')

const app = express()

app.use(cors({
  origin: 'http://localhost:5173',
}))

app.use(express.json())

// AUTHENTICATION MIDDLEWARE
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(403).json({ message: 'Invalid or expired token' })
  }
}

// ADMIN PERMISSION MIDDLEWARE
function requireAdmin(req, res, next) {
  if (!req.user || req.user.isAdmin !== true) {
    return res.status(403).json({
      message: 'Administrator access required',
    })
  }

  next()
}

// DATABASE HEALTH CHECK
app.get('/api/health', async (req, res) => {
  try {
    const [result] = await db.query(
      'SELECT DATABASE() AS database_name'
    )

    res.json({
      status: 'success',
      message: 'NovaCart backend connected successfully',
      database: result[0].database_name,
    })
  } catch (error) {
    console.error('Database error:', error.message)
    res.status(500).json({ message: 'Database connection failed' })
  }
})

// CUSTOMER REGISTRATION
app.post('/api/auth/register', async (req, res) => {
  try {
    const { full_name, email, password } = req.body

    if (
      typeof full_name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please provide valid registration details',
      })
    }

    const name = full_name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        message: 'Name must contain 2 to 100 characters',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address',
      })
    }

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        message: 'Password must contain 8 to 72 characters',
      })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const [result] = await db.execute(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES (?, ?, ?)`,
      [name, normalizedEmail, passwordHash]
    )

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: result.insertId,
        full_name: name,
        email: normalizedEmail,
      },
    })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'An account with this email already exists',
      })
    }

    console.error('Registration error:', error.message)
    res.status(500).json({ message: 'Registration failed' })
  }
})

// CUSTOMER LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email and password are required',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const [users] = await db.execute(
      `SELECT id, full_name, email, password_hash, is_admin
       FROM users
       WHERE email = ?`,
      [normalizedEmail]
    )

    if (users.length === 0) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    const user = users[0]

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    )

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    const token = jwt.sign(
      {
        id: user.id,
        isAdmin: Boolean(user.is_admin),
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        is_admin: Boolean(user.is_admin),
      },
    })
  } catch (error) {
    console.error('Login error:', error.message)
    res.status(500).json({ message: 'Login failed' })
  }
})

// GET PRODUCT CATEGORIES
app.get('/api/products/categories', async (req, res) => {
  try {
    const [categories] = await db.execute(
      `SELECT DISTINCT category
       FROM products
       WHERE is_active = TRUE
       ORDER BY category`
    )

    res.json(categories.map((item) => item.category))
  } catch (error) {
    console.error('Category error:', error.message)
    res.status(500).json({ message: 'Unable to fetch categories' })
  }
})

// GET ALL ACTIVE PRODUCTS WITH SEARCH AND FILTERS
app.get('/api/products', async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      sort = 'newest',
    } = req.query

    let sql = `
      SELECT id, name, description, category,
             price, stock, image_url, created_at
      FROM products
      WHERE is_active = TRUE
    `

    const params = []

    if (search.trim()) {
      sql += ' AND (name LIKE ? OR description LIKE ?)'
      params.push(`%${search.trim()}%`, `%${search.trim()}%`)
    }

    if (category.trim()) {
      sql += ' AND category = ?'
      params.push(category.trim())
    }

    const sortOptions = {
      newest: 'created_at DESC',
      price_low: 'price ASC',
      price_high: 'price DESC',
      name: 'name ASC',
    }

    sql += ` ORDER BY ${sortOptions[sort] || sortOptions.newest}`

    const [products] = await db.execute(sql, params)
    res.json(products)
  } catch (error) {
    console.error('Product list error:', error.message)
    res.status(500).json({ message: 'Unable to fetch products' })
  }
})

// GET ONE PRODUCT
app.get('/api/products/:id', async (req, res) => {
  try {
    const [products] = await db.execute(
      `SELECT id, name, description, category,
              price, stock, image_url
       FROM products
       WHERE id = ? AND is_active = TRUE`,
      [req.params.id]
    )

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }

    res.json(products[0])
  } catch (error) {
    console.error('Product detail error:', error.message)
    res.status(500).json({ message: 'Unable to fetch product' })
  }
})

// VALIDATE PRODUCT FIELDS
function validateProduct(body) {
  const { name, category, price, stock, image_url } = body

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim().length > 150 ||
    typeof category !== 'string' ||
    !category.trim() ||
    category.trim().length > 80
  ) {
    return 'Valid product name and category are required'
  }

  if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
    return 'Product price must be greater than zero'
  }

  if (
    !Number.isInteger(Number(stock)) ||
    Number(stock) < 0
  ) {
    return 'Stock must be a non-negative whole number'
  }

  if (image_url) {
    try {
      const parsed = new URL(image_url)

      if (
        !['http:', 'https:'].includes(parsed.protocol) ||
        image_url.length > 1000
      ) {
        return 'Please provide a valid image URL'
      }
    } catch {
      return 'Please provide a valid image URL'
    }
  }

  return null
}

// ADMIN: ADD PRODUCT
app.post(
  '/api/products',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const validationError = validateProduct(req.body)

      if (validationError) {
        return res.status(400).json({ message: validationError })
      }

      const {
        name,
        description = '',
        category,
        price,
        stock,
        image_url = null,
      } = req.body

      const [result] = await db.execute(
        `INSERT INTO products
         (name, description, category, price, stock, image_url)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          name.trim(),
          description,
          category.trim(),
          Number(price),
          Number(stock),
          image_url || null,
        ]
      )

      res.status(201).json({
        message: 'Product added successfully',
        productId: result.insertId,
      })
    } catch (error) {
      console.error('Add product error:', error.message)
      res.status(500).json({ message: 'Unable to add product' })
    }
  }
)

// ADMIN: UPDATE PRODUCT
app.put(
  '/api/products/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const validationError = validateProduct(req.body)

      if (validationError) {
        return res.status(400).json({ message: validationError })
      }

      const {
        name,
        description = '',
        category,
        price,
        stock,
        image_url = null,
      } = req.body

      const [result] = await db.execute(
        `UPDATE products
         SET name = ?, description = ?, category = ?,
             price = ?, stock = ?, image_url = ?
         WHERE id = ? AND is_active = TRUE`,
        [
          name.trim(),
          description,
          category.trim(),
          Number(price),
          Number(stock),
          image_url || null,
          req.params.id,
        ]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Product not found' })
      }

      res.json({ message: 'Product updated successfully' })
    } catch (error) {
      console.error('Update product error:', error.message)
      res.status(500).json({ message: 'Unable to update product' })
    }
  }
)

// ADMIN: REMOVE PRODUCT (SOFT DELETE)
app.delete(
  '/api/products/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [result] = await db.execute(
        `UPDATE products
         SET is_active = FALSE
         WHERE id = ? AND is_active = TRUE`,
        [req.params.id]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Product not found' })
      }

      res.json({ message: 'Product removed successfully' })
    } catch (error) {
      console.error('Delete product error:', error.message)
      res.status(500).json({ message: 'Unable to remove product' })
    }
  }
)

// ====================================
// SHOPPING CART APIs
// ====================================

// GET CUSTOMER CART
app.get('/api/cart', authenticateToken, async (req, res) => {
  try {
    const [items] = await db.execute(
      `SELECT
        ci.id AS cart_item_id,
        p.id AS product_id,
        p.name,
        p.category,
        p.price,
        p.image_url,
        p.stock,
        ci.quantity,
        (p.price * ci.quantity) AS line_total
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.user_id = ?
       ORDER BY ci.created_at DESC`,
      [req.user.id]
    )

    res.json(items)
  } catch (error) {
    console.error('Cart fetch error:', error.message)
    res.status(500).json({ message: 'Unable to fetch cart' })
  }
})

// ADD PRODUCT TO CART
app.post('/api/cart', authenticateToken, async (req, res) => {
  const productId = Number(req.body.product_id)
  const quantity = Number(req.body.quantity ?? 1)

  if (
    !Number.isSafeInteger(productId) ||
    productId <= 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({
      message: 'Please provide a valid product and quantity',
    })
  }

  let connection

  try {
    connection = await db.getConnection()
    await connection.beginTransaction()

    const [products] = await connection.execute(
      `SELECT id, name, stock
       FROM products
       WHERE id = ? AND is_active = TRUE
       FOR UPDATE`,
      [productId]
    )

    if (products.length === 0) {
      await connection.rollback()
      return res.status(404).json({ message: 'Product not found' })
    }

    const [existing] = await connection.execute(
      `SELECT id, quantity
       FROM cart_items
       WHERE user_id = ? AND product_id = ?
       FOR UPDATE`,
      [req.user.id, productId]
    )

    const newQuantity =
      (existing[0]?.quantity || 0) + quantity

    if (newQuantity > products[0].stock) {
      await connection.rollback()
      return res.status(400).json({
        message: `Only ${products[0].stock} units are available`,
      })
    }

    if (existing.length > 0) {
      await connection.execute(
        'UPDATE cart_items SET quantity = ? WHERE id = ?',
        [newQuantity, existing[0].id]
      )
    } else {
      await connection.execute(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES (?, ?, ?)`,
        [req.user.id, productId, quantity]
      )
    }

    await connection.commit()

    res.status(200).json({
      message: 'Product added to cart successfully',
    })
  } catch (error) {
    if (connection) await connection.rollback()

    console.error('Add cart error:', error.message)
    res.status(500).json({ message: 'Unable to add product to cart' })
  } finally {
    if (connection) connection.release()
  }
})

// UPDATE CART QUANTITY
app.put('/api/cart/:id', authenticateToken, async (req, res) => {
  const quantity = Number(req.body.quantity)

  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return res.status(400).json({
      message: 'Quantity must be a positive whole number',
    })
  }

  let connection

  try {
    connection = await db.getConnection()
    await connection.beginTransaction()

    const [items] = await connection.execute(
      `SELECT ci.id, p.stock
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.id = ? AND ci.user_id = ?
       FOR UPDATE`,
      [req.params.id, req.user.id]
    )

    if (items.length === 0) {
      await connection.rollback()
      return res.status(404).json({ message: 'Cart item not found' })
    }

    if (quantity > items[0].stock) {
      await connection.rollback()
      return res.status(400).json({
        message: `Only ${items[0].stock} units are available`,
      })
    }

    await connection.execute(
      'UPDATE cart_items SET quantity = ? WHERE id = ?',
      [quantity, req.params.id]
    )

    await connection.commit()

    res.json({ message: 'Cart quantity updated successfully' })
  } catch (error) {
    if (connection) await connection.rollback()

    console.error('Cart update error:', error.message)
    res.status(500).json({ message: 'Unable to update cart' })
  } finally {
    if (connection) connection.release()
  }
})

// REMOVE ITEM FROM CART
app.delete('/api/cart/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cart item not found' })
    }

    res.json({ message: 'Product removed from cart' })
  } catch (error) {
    console.error('Cart delete error:', error.message)
    res.status(500).json({ message: 'Unable to remove cart item' })
  }
})

 // ====================================
 // CHECKOUT AND ORDER MANAGEMENT APIs
 // ====================================

// CREATE ORDER - CASH ON DELIVERY
app.post('/api/orders', authenticateToken, async (req, res) => {
  const {
    phone,
    shipping_address,
    city,
    state,
    postal_code,
  } = req.body

  if (
    typeof phone !== 'string' ||
    !/^[0-9+\-\s()]{7,20}$/.test(phone.trim()) ||
    typeof shipping_address !== 'string' ||
    shipping_address.trim().length < 5 ||
    typeof city !== 'string' ||
    !city.trim() ||
    typeof state !== 'string' ||
    !state.trim() ||
    typeof postal_code !== 'string' ||
    !/^[A-Za-z0-9 -]{3,15}$/.test(postal_code.trim())
  ) {
    return res.status(400).json({
      message: 'Please provide valid delivery details',
    })
  }

  let connection

  try {
    connection = await db.getConnection()
    await connection.beginTransaction()

    // Get the genuine customer account
    const [users] = await connection.execute(
      `SELECT id, full_name, email
       FROM users
       WHERE id = ?`,
      [req.user.id]
    )

    if (users.length === 0) {
      await connection.rollback()
      return res.status(404).json({ message: 'Customer account not found' })
    }

    const customer = users[0]

    // Lock cart products while checking stock
    const [items] = await connection.execute(
      `SELECT
         ci.product_id,
         ci.quantity,
         p.name,
         p.price,
         p.stock
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.user_id = ? AND p.is_active = TRUE
       FOR UPDATE`,
      [req.user.id]
    )

    if (items.length === 0) {
      await connection.rollback()
      return res.status(400).json({
        message: 'Your cart is empty',
      })
    }

    let subtotalPaise = 0

    for (const item of items) {
      if (Number(item.quantity) > Number(item.stock)) {
        await connection.rollback()
        return res.status(400).json({
          message: `${item.name} does not have enough stock`,
        })
      }

      const pricePaise = Math.round(Number(item.price) * 100)
      subtotalPaise += pricePaise * Number(item.quantity)
    }

    const subtotal = subtotalPaise / 100
    const shippingFee = 0
    const totalAmount = subtotal + shippingFee

    const orderNumber =
      `NC-${Date.now()}-${require('crypto').randomBytes(3).toString('hex').toUpperCase()}`

    // Save order
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        order_number,
        user_id,
        customer_name,
        email,
        phone,
        shipping_address,
        city,
        state,
        postal_code,
        subtotal,
        shipping_fee,
        total_amount,
        payment_method,
        payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'PENDING')`,
      [
        orderNumber,
        customer.id,
        customer.full_name,
        customer.email,
        phone.trim(),
        shipping_address.trim(),
        city.trim(),
        state.trim(),
        postal_code.trim(),
        subtotal,
        shippingFee,
        totalAmount,
      ]
    )

    const orderId = orderResult.insertId

    // Save order items and reduce stock
    for (const item of items) {
      const price = Number(item.price)
      const lineTotal = Math.round(price * 100) * Number(item.quantity) / 100

      const [stockResult] = await connection.execute(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ? AND stock >= ?`,
        [item.quantity, item.product_id, item.quantity]
      )

      if (stockResult.affectedRows !== 1) {
        throw new Error(`Insufficient stock for ${item.name}`)
      }

      await connection.execute(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          unit_price,
          quantity,
          line_total
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.name,
          price,
          item.quantity,
          lineTotal,
        ]
      )
    }

    // Empty the customer's cart only after order is saved
    await connection.execute(
      'DELETE FROM cart_items WHERE user_id = ?',
      [req.user.id]
    )

    await connection.commit()

    res.status(201).json({
      message: 'Order placed successfully',
      order: {
        id: orderId,
        order_number: orderNumber,
        total_amount: totalAmount,
        payment_method: 'COD',
        order_status: 'PENDING',
      },
    })

  } catch (error) {
    if (connection) await connection.rollback()

    console.error('Checkout error:', error.message)

    res.status(500).json({
      message: 'Unable to place your order. Please try again.',
    })
  } finally {
    if (connection) connection.release()
  }
})

// GET CUSTOMER ORDER HISTORY
app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT
         o.id,
         o.order_number,
         o.subtotal,
         o.shipping_fee,
         o.total_amount,
         o.order_status,
         o.payment_method,
         o.payment_status,
         o.created_at,
         COUNT(oi.id) AS item_count
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.user.id]
    )

    res.json(orders)
  } catch (error) {
    console.error('Order history error:', error.message)
    res.status(500).json({ message: 'Unable to fetch orders' })
  }
})

// GET SINGLE CUSTOMER ORDER WITH ITEMS
app.get('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT *
       FROM orders
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    )

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }

    const [items] = await db.execute(
      `SELECT product_name, unit_price, quantity, line_total
       FROM order_items
       WHERE order_id = ?`,
      [orders[0].id]
    )

    res.json({
      ...orders[0],
      items,
    })
  } catch (error) {
    console.error('Order detail error:', error.message)
    res.status(500).json({ message: 'Unable to fetch order details' })
  }
})



 // ====================================
 // ADMIN ORDER MANAGEMENT APIs
 // ====================================

// GET ALL CUSTOMER ORDERS (ADMIN ONLY)
app.get(
  '/api/admin/orders',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [orders] = await db.execute(
        `SELECT
          o.id,
          o.order_number,
          o.user_id,
          o.customer_name,
          o.email,
          o.phone,
          o.shipping_address,
          o.city,
          o.state,
          o.postal_code,
          o.subtotal,
          o.shipping_fee,
          o.total_amount,
          o.order_status,
          o.payment_method,
          o.payment_status,
          o.created_at,
          COUNT(oi.id) AS item_count
         FROM orders o
         LEFT JOIN order_items oi ON o.id = oi.order_id
         GROUP BY o.id
         ORDER BY o.created_at DESC`
      )

      res.json(orders)
    } catch (error) {
      console.error('Admin orders error:', error.message)
      res.status(500).json({
        message: 'Unable to fetch customer orders',
      })
    }
  }
)

// UPDATE ORDER STATUS (ADMIN ONLY)
app.patch(
  '/api/admin/orders/:id/status',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const orderId = Number(req.params.id)
      const { status } = req.body

      const allowedStatuses = [
        'PENDING',
        'CONFIRMED',
        'PROCESSING',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
      ]

      if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          message: 'Invalid order ID',
        })
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid order status',
        })
      }

      const [existingOrders] = await db.execute(
        'SELECT id FROM orders WHERE id = ?',
        [orderId]
      )

      if (existingOrders.length === 0) {
        return res.status(404).json({
          message: 'Order not found',
        })
      }

      const [result] = await db.execute(
        'UPDATE orders SET order_status = ? WHERE id = ?',
        [status, orderId]
      )

      res.json({
        message: 'Order status updated successfully',
        order_id: orderId,
        order_status: status,
      })
    } catch (error) {
      console.error('Order status error:', error.message)
      res.status(500).json({
        message: 'Unable to update order status',
      })
    }
  }
)

// START SERVER
const PORT = process.env.PORT || 5000

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing from backend/.env')
}

app.listen(PORT, () => {
  console.log(`NovaCart server running at http://localhost:${PORT}`)
})
