import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Upload } from 'lucide-react';
import api, { resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const INITIAL_CAT = {
  name: '',
  description: '',
  image: '',
};

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_CAT);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_CAT);
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingId(cat._id);
    setForm({
      name: cat.name,
      description: cat.description || '',
      image: cat.image || '',
    });
    setModalOpen(true);
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    setUploading(true);
    try {
      const { data } = await api.post('/upload?folder=categories', fd, {
        headers: { 'Content-Type': undefined },
      });
      if (data.urls?.[0]) {
        setForm((prev) => ({ ...prev, image: data.urls[0] }));
        showToast('Category image uploaded.');
      }
    } catch (err) {
      showToast(err.friendlyMessage || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.image.trim()) {
      showToast('Please upload or provide a category image URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, form);
        showToast('Category updated.');
      } else {
        await api.post('/categories', form);
        showToast('Category created.');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      showToast('Category deleted.', 'info');
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not delete category.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
            Category Management
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Organize storefront departments and featured navigation categories.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="rounded-xl border border-neutral-200 bg-white overflow-hidden flex flex-col shadow-soft"
            >
              <div className="aspect-[4/3] bg-[#F2EFE8] p-4 flex items-center justify-center">
                <img
                  src={resolveAssetUrl(cat.image)}
                  alt={cat.name}
                  className="max-h-32 w-auto object-contain"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h2 className="text-base font-semibold text-neutral-950">{cat.name}</h2>
                  <span className="text-xs font-semibold text-neutral-500 tabular-nums shrink-0">
                    {cat.productCount} items
                  </span>
                </div>
                <p className="text-xs text-neutral-500 line-clamp-2 mb-4">{cat.description}</p>

                <div className="mt-auto pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-neutral-400">/{cat.slug}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      className="p-1.5 rounded-md border border-neutral-200 text-neutral-700 hover:border-neutral-950"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="p-1.5 rounded-md border border-neutral-200 text-neutral-600 hover:border-red-300 hover:text-red-600"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 w-full max-w-md shadow-2xl">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-neutral-950">
                {editingId ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Category Name *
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
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-700">
                  Category Image *
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-neutral-400 text-xs font-semibold cursor-pointer hover:border-neutral-950">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="/uploads/products/..."
                    className="flex-1 h-9 px-3 rounded-lg border border-neutral-200 text-xs"
                  />
                </div>
                {form.image && (
                  <img
                    src={resolveAssetUrl(form.image)}
                    alt="Category preview"
                    className="w-20 h-20 object-cover rounded-lg border border-neutral-200 bg-neutral-100"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
