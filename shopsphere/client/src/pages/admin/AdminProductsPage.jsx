import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, Upload } from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableRowSkeleton } from '../../components/Skeletons';

const INITIAL_FORM = {
  name: '',
  brand: '',
  category: '',
  price: '',
  originalPrice: '',
  stock: '',
  status: 'active',
  description: '',
  sizesText: 'One Size',
  sizeOptions: [{ label: 'One Size', weight: '', price: '', originalPrice: '' }],
  colorsText: 'Matte Black:#111111',
  images: [],
  imageUrlInput: '',
  isFeatured: false,
  isTrending: false,
  isNewArrival: false,
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', {
          params: {
            status: 'all',
            limit: 100,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
          },
        }),
        api.get('/categories'),
      ]);
      setProducts(prodRes.data.products || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load products.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      category: categories[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      brand: product.brand,
      category: product.category?._id || product.category || '',
      price: String(product.price),
      originalPrice: String(product.originalPrice ?? product.price),
      stock: String(product.stock),
      status: product.status || 'active',
      description: product.description,
      sizesText: (product.variants?.sizes || []).join(', '),
      sizeOptions:
        product.variants?.sizeOptions?.length > 0
          ? product.variants.sizeOptions.map((o) => ({
              label: o.label || '',
              weight: o.weight || '',
              price: String(o.price ?? product.price),
              originalPrice: String(o.originalPrice ?? o.price ?? product.price),
            }))
          : (product.variants?.sizes || []).map((s) => ({
              label: s,
              weight: '',
              price: String(product.price),
              originalPrice: String(product.originalPrice ?? product.price),
            })),
      colorsText: (product.variants?.colors || [])
        .map((c) => `${c.name}:${c.hex}`)
        .join(', '),
      images: product.images || [],
      imageUrlInput: '',
      isFeatured: Boolean(product.isFeatured),
      isTrending: Boolean(product.isTrending),
      isNewArrival: Boolean(product.isNewArrival),
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append('images', f));

    setUploading(true);
    try {
      const { data } = await api.post('/upload?folder=products', formData, {
        headers: { 'Content-Type': undefined },
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, ...(data.urls || [])] }));
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, url],
      imageUrlInput: '',
    }));
  };

  const removeImageAt = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const parseColors = (text) =>
    text
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [name, hex] = entry.split(':').map((s) => s.trim());
        return { name: name || 'Default', hex: hex || '#111111' };
      });

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (form.images.length === 0) {
      showToast('Please upload or add at least one product image.', 'error');
      return;
    }

    const cleanSizeOptions = (form.sizeOptions || [])
      .map((opt) => ({
        label: String(opt.label || '').trim(),
        weight: String(opt.weight || '').trim(),
        price: opt.price !== '' ? Number(opt.price) : Number(form.price),
        originalPrice:
          opt.originalPrice !== ''
            ? Number(opt.originalPrice)
            : opt.price !== ''
              ? Number(opt.price)
              : Number(form.originalPrice || form.price),
      }))
      .filter((opt) => opt.label);

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : Number(form.price),
      stock: Number(form.stock),
      status: form.status,
      description: form.description.trim(),
      images: form.images,
      variants: {
        sizes:
          cleanSizeOptions.length > 0
            ? cleanSizeOptions.map((o) => o.label)
            : form.sizesText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        sizeOptions: cleanSizeOptions,
        colors: parseColors(form.colorsText),
      },
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
      isNewArrival: form.isNewArrival,
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated.');
      } else {
        await api.post('/products', payload);
        showToast('Product added to catalog.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      showToast('Product deleted.', 'info');
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not delete product.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
            Product Inventory
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Create, edit, discount, upload imagery, and control stock levels.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or brand..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Product</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Price</th>
                <th className="py-3.5 px-4 font-semibold">Stock</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <TableRowSkeleton cols={6} rows={6} />
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-neutral-500">
                    No products matched your criteria.
                  </td>
                </tr>
              ) : (
                products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveAssetUrl(prod.images?.[0])}
                          alt={prod.name}
                          className="w-11 h-11 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-neutral-950 truncate max-w-[230px]">
                            {prod.name}
                          </p>
                          <p className="text-xs text-neutral-500">{prod.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-700">
                      {prod.category?.name || 'Uncategorized'}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums">
                      <span className="font-semibold text-neutral-950">
                        {formatCurrency(prod.price)}
                      </span>
                      {prod.originalPrice > prod.price && (
                        <span className="ml-1.5 text-xs text-neutral-400 line-through">
                          {formatCurrency(prod.originalPrice)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                          prod.stock === 0
                            ? 'bg-red-50 text-red-700'
                            : prod.stock <= 10
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {prod.stock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-neutral-100 text-xs font-medium capitalize text-neutral-800">
                        {prod.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(prod)}
                          className="p-2 rounded-lg border border-neutral-200 text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
                          aria-label={`Edit ${prod.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod)}
                          className="p-2 rounded-lg border border-neutral-200 text-neutral-600 hover:border-red-300 hover:text-red-600"
                          aria-label={`Delete ${prod.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-neutral-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-neutral-200 flex items-center justify-between z-10">
              <h2 className="font-display text-lg font-bold text-neutral-950">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm bg-white"
                  >
                    <option value="active">Active (Visible)</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Original Price / MRP (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    placeholder="Same as price if no discount"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Sizes (auto-synced or quick-edit)
                  </label>
                  <input
                    type="text"
                    value={form.sizesText}
                    onChange={(e) => {
                      const val = e.target.value;
                      const labels = val
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setForm((prev) => ({
                        ...prev,
                        sizesText: val,
                        sizeOptions: labels.map((lbl) => {
                          const existing = (prev.sizeOptions || []).find(
                            (o) => String(o.label || '').trim().toLowerCase() === lbl.toLowerCase()
                          );
                          return (
                            existing || {
                              label: lbl,
                              weight: '',
                              price: prev.price || '',
                              originalPrice: prev.originalPrice || prev.price || '',
                            }
                          );
                        }),
                      }));
                    }}
                    placeholder="S, M, L, XL"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                    Size / Weight Variant Pricing (₹)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        sizeOptions: [
                          ...(prev.sizeOptions || []),
                          {
                            label: '',
                            weight: '',
                            price: prev.price || '',
                            originalPrice: prev.originalPrice || prev.price || '',
                          },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-md border border-neutral-300 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-100"
                  >
                    + Add Size / Weight Tier
                  </button>
                </div>
                <div className="space-y-2">
                  {(form.sizeOptions || []).map((opt, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Size (e.g. L / 256GB / 100 ml)"
                        value={opt.label}
                        onChange={(e) =>
                          setForm((prev) => {
                            const nextOpts = prev.sizeOptions.map((row, i) =>
                              i === idx ? { ...row, label: e.target.value } : row
                            );
                            return {
                              ...prev,
                              sizeOptions: nextOpts,
                              sizesText: nextOpts.map((o) => o.label).filter(Boolean).join(', '),
                            };
                          })
                        }
                        className="col-span-4 h-9 px-2.5 rounded-lg border border-neutral-200 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Weight (e.g. 420 g)"
                        value={opt.weight}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            sizeOptions: prev.sizeOptions.map((row, i) =>
                              i === idx ? { ...row, weight: e.target.value } : row
                            ),
                          }))
                        }
                        className="col-span-3 h-9 px-2.5 rounded-lg border border-neutral-200 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Price ₹"
                        value={opt.price}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            sizeOptions: prev.sizeOptions.map((row, i) =>
                              i === idx ? { ...row, price: e.target.value } : row
                            ),
                          }))
                        }
                        className="col-span-2 h-9 px-2 rounded-lg border border-neutral-200 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="MRP ₹"
                        value={opt.originalPrice}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            sizeOptions: prev.sizeOptions.map((row, i) =>
                              i === idx ? { ...row, originalPrice: e.target.value } : row
                            ),
                          }))
                        }
                        className="col-span-2 h-9 px-2 rounded-lg border border-neutral-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => {
                            const nextOpts = prev.sizeOptions.filter((_, i) => i !== idx);
                            return {
                              ...prev,
                              sizeOptions: nextOpts,
                              sizesText: nextOpts.map((o) => o.label).filter(Boolean).join(', '),
                            };
                          })
                        }
                        className="col-span-1 h-9 flex items-center justify-center text-neutral-400 hover:text-red-600"
                        aria-label="Remove variant tier"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Colors (Name:#HEX, comma-separated)
                </label>
                <input
                  type="text"
                  value={form.colorsText}
                  onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                  placeholder="Obsidian:#111111, Stone:#D6D3CD"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              {/* Product Images & Multer Upload */}
              <div className="space-y-3 pt-2 border-t border-neutral-200">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-800">
                  Product Images *
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-neutral-400 hover:border-neutral-950 cursor-pointer text-xs font-semibold text-neutral-800 bg-neutral-50">
                    <Upload className="w-4 h-4" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image File(s)'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <div className="flex-1 flex gap-2 min-w-[220px]">
                    <input
                      type="text"
                      value={form.imageUrlInput}
                      onChange={(e) => setForm({ ...form, imageUrlInput: e.target.value })}
                      placeholder="Or paste /uploads/... or https:// URL"
                      className="flex-1 h-9 px-3 rounded-lg border border-neutral-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3 h-9 rounded-lg border border-neutral-300 text-xs font-semibold hover:bg-neutral-100"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {form.images.map((img, idx) => (
                      <div key={`${img}-${idx}`} className="relative group w-20 h-20">
                        <img
                          src={resolveAssetUrl(img)}
                          alt="Preview"
                          className="w-full h-full object-cover rounded-lg border border-neutral-200 bg-neutral-100"
                        />
                        <button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-neutral-950 text-white flex items-center justify-center text-xs"
                          aria-label="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800">
                  <input
                    type="checkbox"
                    checked={form.isTrending}
                    onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
                  />
                  <span>Trending</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800">
                  <input
                    type="checkbox"
                    checked={form.isNewArrival}
                    onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                  />
                  <span>New Arrival</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-6 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
