const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');

// @desc    Get all categories with active product counts
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const enriched = categories.map((cat) => ({
    ...cat.toObject(),
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = asyncHandler(async (req, res) => {
  const { name, description = '', image } = req.body;
  const slug = slugify(name);

  const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
  if (existing) {
    res.status(409);
    throw new Error('A category with this name already exists.');
  }

  const uploadedImage = req.file ? `/uploads/categories/${req.file.filename}` : null;
  const finalImage = uploadedImage || image;

  if (!finalImage) {
    res.status(400);
    throw new Error('Category image is required.');
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    description: description.trim(),
    image: finalImage,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found.');
  }

  const { name, description, image } = req.body;
  if (name && name.trim() !== category.name) {
    const nextSlug = slugify(name);
    const conflict = await Category.findOne({
      _id: { $ne: category._id },
      $or: [{ name: name.trim() }, { slug: nextSlug }],
    });
    if (conflict) {
      res.status(409);
      throw new Error('Another category with that name already exists.');
    }
    category.name = name.trim();
    category.slug = nextSlug;
  }

  if (description !== undefined) category.description = description.trim();
  if (req.file) {
    category.image = `/uploads/categories/${req.file.filename}`;
  } else if (image) {
    category.image = image;
  }

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found.');
  }

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    res.status(400);
    throw new Error(
      `Cannot delete category while ${productCount} product(s) are assigned to it. Reassign or delete those products first.`
    );
  }

  await Category.deleteOne({ _id: category._id });

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
