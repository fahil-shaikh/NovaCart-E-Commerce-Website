
import { useEffect, useState } from 'react'
import {
  ShoppingBag,
  Search,
  CheckCircle,
  Plus,
  LogOut,
  Package,
  Edit2,
  Trash2,
  X,
  SlidersHorizontal,
} from 'lucide-react'
import './App.css'

const API_URL = 'http://localhost:5000/api'

const emptyProduct = {
  name: '',
  description: '',
  category: '',
  price: '',
  stock: '',
  image_url: '',
}

function App() {
  const [page, setPage] = useState('login')
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('novaUser')) || null
    } catch {
      return null
    }
  })

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [productError, setProductError] = useState('')

  const [showProductForm, setShowProductForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [productForm, setProductForm] = useState(emptyProduct)
  const [savingProduct, setSavingProduct] = useState(false)

const [cartItems, setCartItems] = useState([])
const [showCart, setShowCart] = useState(false)
const [cartLoading, setCartLoading] = useState(false)
const [cartError, setCartError] = useState('')
const [cartMessage, setCartMessage] = useState('')

const [showCheckout, setShowCheckout] = useState(false)
const [placingOrder, setPlacingOrder] = useState(false)
const [orderError, setOrderError] = useState('')
const [orderConfirmation, setOrderConfirmation] = useState(null)

const [showOrders, setShowOrders] = useState(false)
const [orders, setOrders] = useState([])
const [ordersLoading, setOrdersLoading] = useState(false)
const [ordersError, setOrdersError] = useState('')
const [selectedOrder, setSelectedOrder] = useState(null)

const [showAdminOrders, setShowAdminOrders] = useState(false)
const [adminOrders, setAdminOrders] = useState([])
const [adminOrdersLoading, setAdminOrdersLoading] = useState(false)
const [adminOrdersError, setAdminOrdersError] = useState('')
const [updatingOrderId, setUpdatingOrderId] = useState(null)



const [checkoutData, setCheckoutData] = useState({
  phone: '',
  shipping_address: '',
  city: '',
  state: '',
  postal_code: '',
})


const cartCount = cartItems.reduce(
  (total, item) => total + Number(item.quantity),
  0
)

const cartTotal = cartItems.reduce(
  (total, item) => total + Number(item.line_total),
  0
)


  const token = sessionStorage.getItem('novaToken')

  // LOGIN AND REGISTRATION
  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }))
    setError('')
    setMessage('')
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed')
      }

      setMessage('Account created successfully. Please sign in.')

      setForm({
        full_name: '',
        email: form.email,
        password: '',
      })

      setPage('login')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed')
      }

      sessionStorage.setItem('novaToken', data.token)
      sessionStorage.setItem('novaUser', JSON.stringify(data.user))

      setUser(data.user)
      setForm({
        full_name: '',
        email: '',
        password: '',
      })
      setMessage('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('novaToken')
    sessionStorage.removeItem('novaUser')
    setUser(null)
    setPage('login')
    setProducts([])
    setMessage('')
    setError('')
  }

  // FETCH PRODUCTS AND CATEGORIES
  useEffect(() => {
    if (!user || !token) return

    const controller = new AbortController()

    const fetchStoreData = async () => {
      setIsLoadingProducts(true)
      setProductError('')

      try {
        const params = new URLSearchParams({
          search: searchTerm,
          category: categoryFilter,
          sort: sortOrder,
        })

        const [productResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/products?${params}`, {
            signal: controller.signal,
          }),
          fetch(`${API_URL}/products/categories`, {
            signal: controller.signal,
          }),
        ])

        const productData = await productResponse.json()
        const categoryData = await categoryResponse.json()

        if (!productResponse.ok) {
          throw new Error(productData.message || 'Unable to load products')
        }

        if (!categoryResponse.ok) {
          throw new Error(categoryData.message || 'Unable to load categories')
        }

        setProducts(productData)
        setCategories(categoryData)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setProductError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingProducts(false)
        }
      }
    }

    fetchStoreData()

    return () => controller.abort()
  }, [user, token, searchTerm, categoryFilter, sortOrder])

// FETCH CUSTOMER CART
useEffect(() => {
  if (!user || !token) return

  const controller = new AbortController()

  const loadCart = async () => {
    setCartLoading(true)
    setCartError('')

    try {
      const response = await fetch(`${API_URL}/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load cart')
      }

      setCartItems(data)
    } catch (error) {
      if (error.name !== 'AbortError') {
        setCartError(error.message)
      }
    } finally {
      if (!controller.signal.aborted) {
        setCartLoading(false)
      }
    }
  }

  loadCart()

  return () => controller.abort()
}, [user, token])


  // OPEN ADD PRODUCT FORM
  const openAddProduct = () => {
    setEditingProduct(null)
    setProductForm(emptyProduct)
    setProductError('')
    setShowProductForm(true)
  }

  // OPEN EDIT PRODUCT FORM
  const openEditProduct = (product) => {
    setEditingProduct(product)

    setProductForm({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || '',
    })

    setProductError('')
    setShowProductForm(true)
  }

  // SAVE PRODUCT
  const handleSaveProduct = async (e) => {
    e.preventDefault()
    setSavingProduct(true)
    setProductError('')

    try {
      const url = editingProduct
        ? `${API_URL}/products/${editingProduct.id}`
        : `${API_URL}/products`

      const response = await fetch(url, {
        method: editingProduct ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...productForm,
          price: Number(productForm.price),
          stock: Number(productForm.stock),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save product')
      }

      setShowProductForm(false)
      setProductForm(emptyProduct)
      setEditingProduct(null)

      // Refresh product list
      const params = new URLSearchParams({
        search: searchTerm,
        category: categoryFilter,
        sort: sortOrder,
      })

      const refreshResponse = await fetch(
        `${API_URL}/products?${params}`
      )

      const refreshedProducts = await refreshResponse.json()

      if (!refreshResponse.ok) {
        throw new Error('Product saved, but refresh failed. Reload the page.')
      }

      setProducts(refreshedProducts)

      const categoryResponse = await fetch(
        `${API_URL}/products/categories`
      )
      const categoryData = await categoryResponse.json()

      if (categoryResponse.ok) {
        setCategories(categoryData)
      }
    } catch (err) {
      setProductError(err.message)
    } finally {
      setSavingProduct(false)
    }
  }

  // DELETE PRODUCT
  const handleDeleteProduct = async (productId) => {
    const confirmed = window.confirm(
      'Are you sure you want to remove this product from the store?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/products/${productId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to remove product')
      }

      setProducts((previous) =>
        previous.filter((product) => product.id !== productId)
      )
    } catch (err) {
      setProductError(err.message)
    }
  }

 // ADD PRODUCT TO CART
const handleAddToCart = async (productId) => {
  setCartError('')
  setCartMessage('')

  try {
    const response = await fetch(`${API_URL}/cart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        product_id: productId,
        quantity: 1,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to add product')
    }

    const cartResponse = await fetch(`${API_URL}/cart`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const refreshedCart = await cartResponse.json()

    if (!cartResponse.ok) {
      throw new Error('Unable to refresh cart')
    }

    setCartItems(refreshedCart)
    setCartMessage('Product added to your cart!')

  } catch (error) {
    setCartError(error.message)
  }
}

// UPDATE CART QUANTITY
const handleUpdateCart = async (cartItemId, quantity) => {
  setCartError('')
  setCartMessage('')

  try {
    const response = await fetch(
      `${API_URL}/cart/${cartItemId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update quantity')
    }

    const cartResponse = await fetch(`${API_URL}/cart`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const refreshedCart = await cartResponse.json()

    if (!cartResponse.ok) {
      throw new Error('Unable to refresh cart')
    }

    setCartItems(refreshedCart)

  } catch (error) {
    setCartError(error.message)
  }
}

// REMOVE CART ITEM
const handleRemoveFromCart = async (cartItemId) => {
  setCartError('')
  setCartMessage('')

  try {
    const response = await fetch(
      `${API_URL}/cart/${cartItemId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to remove item')
    }

    setCartItems((previous) =>
      previous.filter(
        (item) => item.cart_item_id !== cartItemId
      )
    )

  } catch (error) {
    setCartError(error.message)
  }
}

const handlePlaceOrder = async (e) => {
  e.preventDefault()
  setOrderError('')
  setPlacingOrder(true)

  try {
    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(checkoutData),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to place order')
    }

    setCartItems([])
    setShowCheckout(false)
    setShowCart(false)
    setCheckoutData({
      phone: '',
      shipping_address: '',
      city: '',
      state: '',
      postal_code: '',
    })
    setOrderConfirmation(data.order)

  } catch (error) {
    setOrderError(error.message)
  } finally {
    setPlacingOrder(false)
  }
}



// FETCH CUSTOMER ORDERS
const handleViewOrders = async () => {
  setShowOrders(true)
  setOrdersLoading(true)
  setOrdersError('')
  setSelectedOrder(null)

  try {
    const response = await fetch(`${API_URL}/orders`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to fetch orders')
    }

    setOrders(data)

  } catch (error) {
    setOrdersError(error.message)
  } finally {
    setOrdersLoading(false)
  }
}

// FETCH INDIVIDUAL ORDER DETAILS
const handleViewOrderDetails = async (orderId) => {
  setOrdersError('')
  setSelectedOrder(null)

  try {
    const response = await fetch(
      `${API_URL}/orders/${orderId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to fetch order details')
    }

    setSelectedOrder(data)

  } catch (error) {
    setOrdersError(error.message)
  }
}

 // FETCH ALL CUSTOMER ORDERS (ADMIN)
const handleViewAdminOrders = async () => {
  setShowAdminOrders(true)
  setAdminOrdersLoading(true)
  setAdminOrdersError('')

  try {
    const response = await fetch(`${API_URL}/admin/orders`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load orders')
    }

    setAdminOrders(data)

  } catch (error) {
    setAdminOrdersError(error.message)
  } finally {
    setAdminOrdersLoading(false)
  }
}

// UPDATE CUSTOMER ORDER STATUS
const handleUpdateOrderStatus = async (orderId, status) => {
  setUpdatingOrderId(orderId)
  setAdminOrdersError('')

  try {
    const response = await fetch(
      `${API_URL}/admin/orders/${orderId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update order')
    }

    setAdminOrders((previous) =>
      previous.map((order) =>
        order.id === orderId
          ? { ...order, order_status: status }
          : order
      )
    )

  } catch (error) {
    setAdminOrdersError(error.message)
  } finally {
    setUpdatingOrderId(null)
  }
}


  // AUTHENTICATION SCREEN
  if (!user) {
    return (
      <main className="auth-page">
        <nav className="store-nav">
          <div className="brand">
            <ShoppingBag size={23} />
            <span>nova<span className="brand-accent">cart.</span></span>
          </div>
          <span className="nav-note">Everyday tech, carefully picked.</span>
        </nav>

        <section className="auth-layout">
          <div className="auth-story">
            <p className="eyebrow">WELCOME TO NOVACART</p>
            <h1>Good tech.<br />Better choices.</h1>

            <p className="story-description">
              Discover useful technology, thoughtfully selected
              for everyday life.
            </p>

            <div className="story-points">
              <span>✓ Curated electronics</span>
              <span>✓ Straightforward shopping</span>
              <span>✓ Your orders in one place</span>
            </div>

            <div className="story-decoration">
              <ShoppingBag size={70} strokeWidth={1} />
            </div>
          </div>

          <div className="auth-card">
            <div className="auth-tabs">
              <button
                type="button"
                className={page === 'login' ? 'active' : ''}
                onClick={() => {
                  setPage('login')
                  setError('')
                }}
              >
                Sign in
              </button>

              <button
                type="button"
                className={page === 'register' ? 'active' : ''}
                onClick={() => {
                  setPage('register')
                  setError('')
                }}
              >
                Create account
              </button>
            </div>

            <div className="auth-heading">
              <h2>
                {page === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p>
                {page === 'login'
                  ? 'Sign in to continue to your account.'
                  : 'Join NovaCart and start shopping.'}
              </p>
            </div>

            {message && <div className="success-message">{message}</div>}
            {error && <div className="error-message">{error}</div>}

            <form
              onSubmit={page === 'login' ? handleLogin : handleRegister}
            >
              {page === 'register' && (
                <div className="form-field">
                  <label htmlFor="full_name">Full name</label>
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    placeholder="Enter your full name"
                    value={form.full_name}
                    onChange={handleChange}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="password">Password</label>
                <div className="password-input">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    minLength={page === 'register' ? 8 : undefined}
                    maxLength={72}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading
                  ? 'Please wait...'
                  : page === 'login'
                    ? 'Sign in to account'
                    : 'Create my account'}
                <span>→</span>
              </button>
            </form>

            <p className="auth-footer">
              {page === 'login'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  setPage(page === 'login' ? 'register' : 'login')
                  setError('')
                }}
              >
                {page === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </p>
          </div>
        </section>

        <footer className="site-footer">
          © {new Date().getFullYear()} NovaCart. Thoughtful technology shopping.
        </footer>
      </main>
    )
  }

  // MAIN SHOPPING STORE
  return (
    <main className="shop-page">
      <nav className="shop-navbar">
        <div className="brand">
          <ShoppingBag size={23} />
          <span>nova<span className="brand-accent">cart.</span></span>
        </div>

        <div className="nav-right">
          <span className="nav-welcome">
            Hello, {user.full_name}
          </span>

{user.is_admin && (
  <button
    type="button"
    className="orders-nav-button"
    onClick={handleViewAdminOrders}
  >
    <Package size={17} />
    Manage Orders
  </button>
)}

<button
  type="button"
  className="orders-nav-button"
  onClick={handleViewOrders}
>
  <Package size={17} />
  My Orders
</button>

<button
  type="button"
  className="cart-nav-button"
  onClick={() => {
    setShowCart(true)
    setCartMessage('')
    setCartError('')
  }}
>
  <ShoppingBag size={17} />
  Cart
  <span className="cart-count">{cartCount}</span>
</button>


          {user.is_admin && (
  <button
    type="button"
    className="admin-badge"
    style={{ border: 'none', cursor: 'pointer' }}
    onClick={() => {
      document.getElementById('products')?.scrollIntoView({
        behavior: 'smooth',
      })
    }}
  >
    Store Admin
  </button>
)}

          <button
            type="button"
            className="logout-link"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </nav>

      <section className="shop-hero">
        <div className="hero-copy">
          <p className="eyebrow">TECHNOLOGY, SIMPLIFIED</p>
          <h1>Good tech.<br />Better prices.</h1>
          <p>
            Everyday technology, carefully picked for work,
            creativity and everything in between.
          </p>
          <a href="#products" className="hero-link">
            Explore collection ↓
          </a>
        </div>

        <div className="hero-art">
          <div className="art-ring ring-one"></div>
          <div className="art-ring ring-two"></div>
          <ShoppingBag size={105} strokeWidth={0.8} />
        </div>
      </section>

      <section className="catalog-section" id="products">
        <div className="catalog-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>Explore products</h2>
            <p className="catalog-subtitle">
              Find the right technology for your everyday needs.
            </p>
          </div>

          {user.is_admin && (
            <button
              type="button"
              className="primary-button"
              onClick={openAddProduct}
            >
              <Plus size={18} />
              Add product
            </button>
          )}
        </div>

        <div className="catalog-toolbar">
          <div className="search-box">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-box">
            <SlidersHorizontal size={17} />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <select
            className="sort-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort products"
          >
            <option value="newest">Newest first</option>
            <option value="price_low">Price: Low to high</option>
            <option value="price_high">Price: High to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {productError && (
          <div className="error-message">{productError}</div>
        )}

        {isLoadingProducts ? (
          <div className="catalog-message">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-products">
            <Package size={42} strokeWidth={1.2} />
            <h3>No products found</h3>
            <p>
              {user.is_admin
                ? 'Add your first product to start building the store.'
                : 'There are no products available in this category yet.'}
            </p>
            {user.is_admin && (
              <button
                className="primary-button"
                type="button"
                onClick={openAddProduct}
              >
                <Plus size={17} />
                Add your first product
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="product-count">
              {products.length} {products.length === 1 ? 'product' : 'products'}
            </div>

            <div className="product-grid">
              {products.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-image">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <Package size={48} strokeWidth={1} />
                    )}

                    <span className="product-category">
                      {product.category}
                    </span>
                  </div>

                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p className="product-description">
                      {product.description || 'A carefully selected NovaCart product.'}
                    </p>

                    <div className="product-price-row">
                      <strong>
                        ₹{Number(product.price).toLocaleString('en-IN')}
                      </strong>
                      <span>
                        {product.stock > 0
                          ? `${product.stock} in stock`
                          : 'Out of stock'}
                      </span>
                    </div>

<button
  type="button"
  className="add-cart-button"
  disabled={Number(product.stock) <= 0}
  onClick={() => handleAddToCart(product.id)}
>
  <ShoppingBag size={15} />
  {Number(product.stock) > 0 ? 'Add to cart' : 'Out of stock'}
</button>


                    {user.is_admin && (
                      <div className="product-admin-actions">
                        <button
                          type="button"
                          className="edit-product"
                          onClick={() => openEditProduct(product)}
                        >
                          <Edit2 size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-product"
                          onClick={() => handleDeleteProduct(product.id)}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <footer className="shop-footer">
        <strong>novacart.</strong>
        <span>Thoughtful technology shopping.</span>
        <span>© {new Date().getFullYear()} NovaCart</span>
      </footer>

      {/* ADMIN PRODUCT FORM */}
      {showProductForm && (
        <div
          className="product-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowProductForm(false)
            }
          }}
        >
          <div className="product-modal">
            <div className="modal-title-row">
              <div>
                <p className="eyebrow">STORE MANAGEMENT</p>
                <h2>{editingProduct ? 'Edit product' : 'Add new product'}</h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowProductForm(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="product-form-grid">
                <div className="form-field">
                  <label>Product name</label>
                  <input
                    value={productForm.name}
                    onChange={(e) => setProductForm({
                      ...productForm,
                      name: e.target.value,
                    })}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Category</label>
                  <input
                    value={productForm.category}
                    onChange={(e) => setProductForm({
                      ...productForm,
                      category: e.target.value,
                    })}
                    placeholder="e.g. Headphones"
                    maxLength={80}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Price (₹)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => setProductForm({
                      ...productForm,
                      price: e.target.value,
                    })}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Available stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({
                      ...productForm,
                      stock: e.target.value,
                    })}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Description</label>
                <textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm({
                    ...productForm,
                    description: e.target.value,
                  })}
                  rows="3"
                />
              </div>

              <div className="form-field">
                <label>Product image URL (optional)</label>
                <input
                  type="url"
                  value={productForm.image_url}
                  onChange={(e) => setProductForm({
                    ...productForm,
                    image_url: e.target.value,
                  })}
                  placeholder="https://example.com/product-image.jpg"
                />
              </div>

              {productError && (
                <div className="error-message">{productError}</div>
              )}

              <button
                type="submit"
                className="submit-button"
                disabled={savingProduct}
              >
                {savingProduct
                  ? 'Saving...'
                  : editingProduct
                    ? 'Update product'
                    : 'Save product'}
              </button>
            </form>
          </div>
        </div>
      )}

{/* SHOPPING CART MODAL */}
{showCart && (
  <div
    className="cart-modal-overlay"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) {
        setShowCart(false)
      }
    }}
  >
    <div className="cart-modal">

      <div className="cart-modal-header">
        <div>
          <p className="eyebrow">YOUR SELECTION</p>
          <h2>Shopping bag ({cartCount})</h2>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => setShowCart(false)}
          aria-label="Close cart"
        >
          <X size={20} />
        </button>
      </div>

      {cartMessage && (
        <div className="success-message">{cartMessage}</div>
      )}

      {cartError && (
        <div className="error-message">{cartError}</div>
      )}

      {cartLoading ? (
        <p className="cart-empty">Loading your cart...</p>
      ) : cartItems.length === 0 ? (
        <div className="cart-empty">
          <ShoppingBag size={42} />
          <h3>Your cart is empty</h3>
          <p>Explore our collection and add something you like.</p>

          <button
            type="button"
            className="primary-button"
            onClick={() => setShowCart(false)}
          >
            Continue shopping
          </button>
        </div>
      ) : (
        <>
          <div className="cart-items-list">
            {cartItems.map((item) => (
              <div className="cart-item" key={item.cart_item_id}>

                <div className="cart-product-image">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} />
                  ) : (
                    <Package size={28} />
                  )}
                </div>

                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>{item.category}</p>

                  <strong>
                    ₹{Number(item.price).toLocaleString('en-IN')}
                  </strong>

                  <div className="quantity-control">
                    <button
                      type="button"
                      onClick={() =>
                        item.quantity > 1
                          ? handleUpdateCart(
                              item.cart_item_id,
                              Number(item.quantity) - 1
                            )
                          : handleRemoveFromCart(item.cart_item_id)
                      }
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      disabled={
                        Number(item.quantity) >= Number(item.stock)
                      }
                      onClick={() =>
                        handleUpdateCart(
                          item.cart_item_id,
                          Number(item.quantity) + 1
                        )
                      }
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="cart-item-side">
                  <strong>
                    ₹{Number(item.line_total).toLocaleString('en-IN')}
                  </strong>

                  <button
                    type="button"
                    className="remove-cart-item"
                    onClick={() =>
                      handleRemoveFromCart(item.cart_item_id)
                    }
                  >
                    Remove
                  </button>
                </div>

              </div>
            ))}
          </div>


<div className="cart-summary">
  <div>
    <span>Subtotal</span>
    <strong>
      ₹{cartTotal.toLocaleString('en-IN')}
    </strong>
  </div>

  <p>Shipping is free on this order.</p>

  <button
    type="button"
    className="checkout-button"
    onClick={() => {
      setShowCart(false)
      setShowCheckout(true)
      setOrderError('')
    }}
  >
    Proceed to checkout
  </button>
</div>

        </>
      )}

    </div>
  </div>
)}

{/* CHECKOUT MODAL */}
{showCheckout && (
  <div className="cart-modal-overlay">
    <div className="product-modal">

      <div className="cart-modal-header">
        <div>
          <p className="eyebrow">NOVA CART CHECKOUT</p>
          <h2>Delivery details</h2>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => setShowCheckout(false)}
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handlePlaceOrder}>

        <div className="form-field">
          <label>Customer name</label>
          <input value={user.full_name} readOnly />
        </div>

        <div className="form-field">
          <label>Email address</label>
          <input value={user.email} readOnly />
        </div>

        <div className="form-field">
          <label>Phone number</label>
          <input
            type="tel"
            placeholder="Enter your phone number"
            value={checkoutData.phone}
            onChange={(e) => setCheckoutData({
              ...checkoutData,
              phone: e.target.value,
            })}
            required
          />
        </div>

        <div className="form-field">
          <label>Delivery address</label>
          <textarea
            placeholder="House number, street and area"
            rows="3"
            value={checkoutData.shipping_address}
            onChange={(e) => setCheckoutData({
              ...checkoutData,
              shipping_address: e.target.value,
            })}
            required
          />
        </div>

        <div className="product-form-grid">
          <div className="form-field">
            <label>City</label>
            <input
              value={checkoutData.city}
              onChange={(e) => setCheckoutData({
                ...checkoutData,
                city: e.target.value,
              })}
              required
            />
          </div>

          <div className="form-field">
            <label>State</label>
            <input
              value={checkoutData.state}
              onChange={(e) => setCheckoutData({
                ...checkoutData,
                state: e.target.value,
              })}
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label>Postal code</label>
          <input
            value={checkoutData.postal_code}
            onChange={(e) => setCheckoutData({
              ...checkoutData,
              postal_code: e.target.value,
            })}
            maxLength={15}
            required
          />
        </div>

        <div className="checkout-payment">
          <span>Payment method</span>
          <strong>Cash on Delivery (COD)</strong>
        </div>

        <div className="checkout-total">
          <span>Order total</span>
          <strong>₹{cartTotal.toLocaleString('en-IN')}</strong>
        </div>

        {orderError && (
          <div className="error-message">{orderError}</div>
        )}

        <button
          type="submit"
          className="submit-button"
          disabled={placingOrder || cartItems.length === 0}
        >
          {placingOrder ? 'Placing order...' : 'Place order'}
        </button>

      </form>
    </div>
  </div>
)}

{/* ORDER SUCCESS MESSAGE */}
{orderConfirmation && (
  <div className="cart-modal-overlay">
    <div className="welcome-card">
      <div className="success-icon">
        <CheckCircle size={35} />
      </div>

      <p className="eyebrow">ORDER CONFIRMED</p>
      <h1>Thank you for shopping!</h1>

      <p>Your order has been placed successfully.</p>

      <div className="account-detail">
        <span>Order number</span>
        <strong>{orderConfirmation.order_number}</strong>
      </div>

      <div className="account-detail">
        <span>Order total</span>
        <strong>
          ₹{Number(orderConfirmation.total_amount).toLocaleString('en-IN')}
        </strong>
      </div>

      <div className="account-detail">
        <span>Payment</span>
        <strong>Cash on Delivery</strong>
      </div>

      <button
        type="button"
        className="submit-button"
        onClick={() => setOrderConfirmation(null)}
      >
        Continue shopping
      </button>
    </div>
  </div>
)}


{/* MY ORDERS MODAL */}
{showOrders && (
  <div className="cart-modal-overlay">
    <div className="orders-modal">

      <div className="cart-modal-header">
        <div>
          <p className="eyebrow">YOUR PURCHASES</p>
          <h2>{selectedOrder ? 'Order details' : 'My Orders'}</h2>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => {
            setShowOrders(false)
            setSelectedOrder(null)
            setOrdersError('')
          }}
        >
          <X size={20} />
        </button>
      </div>

      {ordersError && (
        <div className="error-message">{ordersError}</div>
      )}

      {ordersLoading ? (
        <div className="cart-empty">
          Loading your orders...
        </div>
      ) : selectedOrder ? (
        <div className="order-detail-view">

          <button
            type="button"
            className="back-orders-button"
            onClick={() => setSelectedOrder(null)}
          >
            ← Back to My Orders
          </button>

          <div className="order-detail-card">
            <span>Order number</span>
            <strong>{selectedOrder.order_number}</strong>
          </div>

          <div className="order-detail-card">
            <span>Order date</span>
            <strong>
              {new Date(selectedOrder.created_at).toLocaleDateString(
                'en-IN',
                { day: '2-digit', month: 'short', year: 'numeric' }
              )}
            </strong>
          </div>

          <div className="order-detail-card">
            <span>Order status</span>
            <strong className="order-status">
              {selectedOrder.order_status}
            </strong>
          </div>

          <div className="order-detail-card">
            <span>Payment method</span>
            <strong>{selectedOrder.payment_method}</strong>
          </div>

          <h3>Items purchased</h3>

          {selectedOrder.items.map((item, index) => (
            <div className="order-product-row" key={index}>
              <div>
                <strong>{item.product_name}</strong>
                <p>
                  ₹{Number(item.unit_price).toLocaleString('en-IN')}
                  {' × '}{item.quantity}
                </p>
              </div>

              <strong>
                ₹{Number(item.line_total).toLocaleString('en-IN')}
              </strong>
            </div>
          ))}

          <div className="order-total-row">
            <span>Total paid at delivery</span>
            <strong>
              ₹{Number(selectedOrder.total_amount).toLocaleString('en-IN')}
            </strong>
          </div>

          <h3>Delivery address</h3>

          <p className="order-address">
            {selectedOrder.customer_name}<br />
            {selectedOrder.shipping_address}<br />
            {selectedOrder.city}, {selectedOrder.state}<br />
            {selectedOrder.postal_code}<br />
            Phone: {selectedOrder.phone}
          </p>

          <button
            type="button"
            className="submit-button"
            onClick={() => setSelectedOrder(null)}
          >
            Back to order history
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="cart-empty">
          <Package size={42} />
          <h3>No orders yet</h3>
          <p>Your completed purchases will appear here.</p>
        </div>
      ) : (
        <div className="orders-list">

          {orders.map((order) => (
            <div className="order-history-card" key={order.id}>

              <div className="order-history-top">
                <div>
                  <span>Order number</span>
                  <strong>{order.order_number}</strong>
                </div>

                <span className="order-status">
                  {order.order_status}
                </span>
              </div>

              <div className="order-history-bottom">
                <div>
                  <span>Order date</span>
                  <strong>
                    {new Date(order.created_at).toLocaleDateString(
                      'en-IN',
                      { day: '2-digit', month: 'short', year: 'numeric' }
                    )}
                  </strong>
                </div>

                <div>
                  <span>Items</span>
                  <strong>{order.item_count}</strong>
                </div>

                <div>
                  <span>Total</span>
                  <strong>
                    ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                className="view-order-button"
                onClick={() => handleViewOrderDetails(order.id)}
              >
                View order details →
              </button>

            </div>
          ))}

        </div>
      )}

    </div>
  </div>
)}

{/* ADMIN ORDER MANAGEMENT */}
{showAdminOrders && user.is_admin && (
  <div className="cart-modal-overlay">
    <div className="admin-orders-modal">

      <div className="cart-modal-header">
        <div>
          <p className="eyebrow">STORE MANAGEMENT</p>
          <h2>Customer Orders</h2>
          <p className="catalog-subtitle">
            Review and manage incoming purchases.
          </p>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => setShowAdminOrders(false)}
        >
          <X size={20} />
        </button>
      </div>

      {adminOrdersError && (
        <div className="error-message">{adminOrdersError}</div>
      )}

      {adminOrdersLoading ? (
        <div className="cart-empty">Loading customer orders...</div>
      ) : adminOrders.length === 0 ? (
        <div className="cart-empty">
          <Package size={42} />
          <h3>No customer orders yet</h3>
          <p>New purchases will appear here.</p>
        </div>
      ) : (
        <div className="admin-orders-list">

          {adminOrders.map((order) => (
            <article className="admin-order-card" key={order.id}>

              <div className="admin-order-heading">
                <div>
                  <span className="order-muted">Order number</span>
                  <strong>{order.order_number}</strong>
                </div>

                <span className="order-status">
                  {order.order_status}
                </span>
              </div>

              <div className="admin-order-customer">
                <strong>{order.customer_name}</strong>
                <span>{order.email}</span>
                <span>{order.phone}</span>
              </div>

              <div className="admin-order-summary">
                <div>
                  <span>Order date</span>
                  <strong>
                    {new Date(order.created_at).toLocaleDateString('en-IN')}
                  </strong>
                </div>

                <div>
                  <span>Items</span>
                  <strong>{order.item_count}</strong>
                </div>

                <div>
                  <span>Total</span>
                  <strong>
                    ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              <div className="admin-order-address">
                <strong>Delivery address</strong>
                <p>
                  {order.shipping_address}, {order.city},
                  {' '}{order.state} - {order.postal_code}
                </p>
              </div>

              <div className="admin-order-footer">
                <div>
                  <span className="order-muted">Payment</span>
                  <strong>{order.payment_method}</strong>
                  <span className="order-muted">
                    {order.payment_status}
                  </span>
                </div>

                <div className="status-control">
                  <label htmlFor={`status-${order.id}`}>
                    Update status
                  </label>

                  <select
                    id={`status-${order.id}`}
                    value={order.order_status}
                    disabled={
                      updatingOrderId === order.id ||
                      order.order_status === 'CANCELLED'
                    }
                    onChange={(e) =>
                      handleUpdateOrderStatus(
                        order.id,
                        e.target.value
                      )
                    }
                  >
                    {[
                      'PENDING',
                      'CONFIRMED',
                      'PROCESSING',
                      'SHIPPED',
                      'DELIVERED',
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  {updatingOrderId === order.id && (
                    <span>Updating...</span>
                  )}
                </div>
              </div>

            </article>
          ))}

        </div>
      )}

      <button
        type="button"
        className="submit-button"
        onClick={handleViewAdminOrders}
      >
        Refresh orders
      </button>

    </div>
  </div>
)}

    </main>
  )
}

export default App
