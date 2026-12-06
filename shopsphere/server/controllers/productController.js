const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const { escapeRegex } = require('../utils/regex');

const ensureUniqueSlug = async (baseName, excludeId = null) => {
  const baseSlug = slugify(baseName) || `product-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Product.exists(query);
    if (!exists) return candidate;
    candidate = `${baseSlug}-${counter++}`;
  }
};

// @desc    Get filtered, sorted, paginated products
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    featured,
    trending,
    bestseller,
    newArrival,
    onSale,
    status,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  const isAdmin = req.user?.role === 'admin';

  if (isAdmin && status === 'all') {
    // Allow explicit status=all for admin inventory views
  } else if (isAdmin && status && ['active', 'draft', 'archived'].includes(status)) {
    filter.status = status;
  } else {
    filter.status = 'active';
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { description: regex }];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase().trim() });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        return res.json({
          success: true,
          products: [],
          pagination: { page: 1, limit: Number(limit) || 12, total: 0, totalPages: 0 },
        });
      }
    }
  }

  if (brand && brand !== 'all') {
    const brands = brand
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length === 1) {
      filter.brand = new RegExp(`^${escapeRegex(brands[0])}$`, 'i');
    } else if (brands.length > 1) {
      filter.brand = { $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) };
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    const parsedMin = Number(minPrice);
    const parsedMax = Number(maxPrice);
    if (minPrice !== undefined && minPrice !== '' && Number.isFinite(parsedMin) && parsedMin >= 0) {
      filter.price.$gte = parsedMin;
    }
    if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(parsedMax) && parsedMax >= 0) {
      filter.price.$lte = parsedMax;
    }
    if (Object.keys(filter.price).length === 0) {
      delete filter.price;
    }
  }

  const parsedRating = Number(minRating);
  if (minRating !== undefined && minRating !== '' && Number.isFinite(parsedRating)) {
    filter['ratings.average'] = { $gte: Math.max(0, Math.min(5, parsedRating)) };
  }

  if (featured === 'true') filter.isFeatured = true;
  if (trending === 'true') filter.isTrending = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (onSale === 'true') {
    filter.$expr = { $lt: ['$price', '$originalPrice'] };
  }

  let sortOption = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortOption = { price: 1, createdAt: -1 };
      break;
    case 'price_desc':
      sortOption = { price: -1, createdAt: -1 };
      break;
    case 'popularity':
      sortOption = { soldCount: -1, 'ratings.count': -1 };
      break;
    case 'rating':
      sortOption = { 'ratings.average': -1, 'ratings.count': -1 };
      break;
    case 'newest':
    default:
      sortOption = bestseller === 'true' ? { soldCount: -1 } : { createdAt: -1 };
      break;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// @desc    Get distinct product filter facets (brands, price range)
// @route   GET /api/products/filters
// @access  Public
const getProductFilters = asyncHandler(async (req, res) => {
  const [brands, priceStats] = await Promise.all([
    Product.distinct('brand', { status: 'active' }),
    Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    brands: brands.sort((a, b) => a.localeCompare(b)),
    priceRange: priceStats[0]
      ? { min: Math.floor(priceStats[0].minPrice), max: Math.ceil(priceStats[0].maxPrice) }
      : { min: 0, max: 1000 },
  });
});

// @desc    Get single product by ID or slug plus related products
// @route   GET /api/products/:id
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };

  const product = await Product.findOne(query).populate('category', 'name slug');
  if (!product || (product.status !== 'active' && req.user?.role !== 'admin')) {
    res.status(404);
    throw new Error('Product not found.');
  }

  const relatedProducts = await Product.find({
    category: product.category?._id || product.category,
    _id: { $ne: product._id },
    status: 'active',
  })
    .populate('category', 'name slug')
    .sort({ soldCount: -1 })
    .limit(4);

  res.json({
    success: true,
    product,
    relatedProducts,
  });
});

const sanitizeSizeOptions = (rawList, fallbackPrice, fallbackOrig) => {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((opt) => {
      const label = String(opt?.label || '').trim();
      if (!label) return null;
      const p = Number(opt?.price ?? fallbackPrice ?? 0);
      const safePrice = Number.isFinite(p) && p >= 0 ? p : Number(fallbackPrice || 0);
      const rawOrig = Number(opt?.originalPrice ?? safePrice);
      const safeOrig =
        Number.isFinite(rawOrig) && rawOrig >= safePrice ? rawOrig : safePrice;
      return {
        label: label.slice(0, 60),
        weight: String(opt?.weight || '').trim().slice(0, 40),
        price: safePrice,
        originalPrice: safeOrig,
      };
    })
    .filter(Boolean);
};

const normalizeProductPayload = (body) => {
  const data = { ...body };
  if (typeof data.variants === 'string') {
    try {
      data.variants = JSON.parse(data.variants);
    } catch {
      data.variants = { sizes: [], sizeOptions: [], colors: [] };
    }
  }
  if (typeof data.images === 'string') {
    try {
      data.images = JSON.parse(data.images);
    } catch {
      data.images = data.images
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  if (data.price !== undefined) data.price = Number(data.price);
  if (data.originalPrice !== undefined && data.originalPrice !== '') {
    data.originalPrice = Number(data.originalPrice);
  }
  if (data.stock !== undefined) data.stock = Number(data.stock);
  return data;
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = asyncHandler(async (req, res) => {
  const data = normalizeProductPayload(req.body);

  const categoryExists = await Category.findById(data.category);
  if (!categoryExists) {
    res.status(400);
    throw new Error('Selected category does not exist.');
  }

  const uploadedImages = Array.isArray(req.files)
    ? req.files.map((file) => `/uploads/products/${file.filename}`)
    : [];
  const providedImages = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const finalImages = [...uploadedImages, ...providedImages];

  if (finalImages.length === 0) {
    res.status(400);
    throw new Error('Please upload or provide at least one product image.');
  }

  const slug = await ensureUniqueSlug(data.name);

  const sizeOptions = sanitizeSizeOptions(
    data.variants?.sizeOptions,
    data.price,
    data.originalPrice
  );
  const sizesList =
    sizeOptions.length > 0
      ? sizeOptions.map((o) => o.label)
      : data.variants?.sizes || [];

  const product = await Product.create({
    name: data.name,
    slug,
    description: data.description,
    price: data.price,
    originalPrice:
      data.originalPrice && data.originalPrice >= data.price ? data.originalPrice : data.price,
    images: finalImages,
    category: data.category,
    brand: data.brand,
    stock: data.stock ?? 0,
    variants: {
      sizes: sizesList,
      sizeOptions,
      colors: data.variants?.colors || [],
    },
    isFeatured: Boolean(data.isFeatured === true || data.isFeatured === 'true'),
    isTrending: Boolean(data.isTrending === true || data.isTrending === 'true'),
    isNewArrival: Boolean(data.isNewArrival === true || data.isNewArrival === 'true'),
    status: data.status || 'active',
  });

  const populated = await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }

  const data = normalizeProductPayload(req.body);

  if (data.category) {
    const catExists = await Category.findById(data.category);
    if (!catExists) {
      res.status(400);
      throw new Error('Selected category does not exist.');
    }
    product.category = data.category;
  }

  if (data.name && data.name !== product.name) {
    product.name = data.name;
    product.slug = await ensureUniqueSlug(data.name, product._id);
  }

  if (data.description !== undefined) product.description = data.description;
  if (data.price !== undefined) product.price = data.price;
  if (data.originalPrice !== undefined) product.originalPrice = data.originalPrice;
  if (product.originalPrice < product.price) {
    product.originalPrice = product.price;
  }
  if (data.brand !== undefined) product.brand = data.brand;
  if (data.stock !== undefined) product.stock = data.stock;
  if (data.status !== undefined) product.status = data.status;
  if (data.variants !== undefined) {
    const sizeOptions = sanitizeSizeOptions(
      data.variants.sizeOptions,
      product.price,
      product.originalPrice
    );
    const sizesList =
      sizeOptions.length > 0
        ? sizeOptions.map((o) => o.label)
        : data.variants.sizes || [];
    product.variants = {
      sizes: sizesList,
      sizeOptions,
      colors: data.variants.colors || [],
    };
  }
  if (data.isFeatured !== undefined) {
    product.isFeatured = Boolean(data.isFeatured === true || data.isFeatured === 'true');
  }
  if (data.isTrending !== undefined) {
    product.isTrending = Boolean(data.isTrending === true || data.isTrending === 'true');
  }
  if (data.isNewArrival !== undefined) {
    product.isNewArrival = Boolean(data.isNewArrival === true || data.isNewArrival === 'true');
  }

  const uploadedImages = Array.isArray(req.files)
    ? req.files.map((file) => `/uploads/products/${file.filename}`)
    : [];
  if (uploadedImages.length > 0 || Array.isArray(data.images)) {
    const existingList = Array.isArray(data.images) ? data.images.filter(Boolean) : product.images;
    const merged = [...existingList, ...uploadedImages];
    if (merged.length > 0) {
      product.images = merged;
    }
  }

  await product.save();
  await product.populate('category', 'name slug');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }

  await Product.deleteOne({ _id: product._id });
  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { productId: product._id } } }),
    Wishlist.updateMany({}, { $pull: { productIds: product._id } }),
  ]);

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

module.exports = {
  getProducts,
  getProductFilters,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
