import {useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {Eye, EyeOff, Pencil, Plus, Star, Trash2, Upload, X} from 'lucide-react';
import type {Category, Product} from '../../types';
import {apiRequest, fileToDataUrl} from '../../lib/api';
import SafeImage from '../../components/SafeImage';
import ConfirmDialog from '../../components/ConfirmDialog';

interface AdminProductsProps {
  onDataChanged: () => void;
}

interface ProductFormState {
  id: number | null;
  category_id: number;
  name: string;
  short_description: string;
  description: string;
  wood_type: string;
  epoxy_color: string;
  materials: string;
  dimensions: string;
  video_url: string;
  is_featured: boolean;
  is_published: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  category_id: 1,
  name: '',
  short_description: '',
  description: '',
  wood_type: '',
  epoxy_color: '',
  materials: '',
  dimensions: '',
  video_url: '',
  is_featured: false,
  is_published: true,
};

export default function AdminProducts({onDataChanged}: AdminProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [editingProductObj, setEditingProductObj] = useState<Product | null>(null);
  const [newImageQueue, setNewImageQueue] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        apiRequest<{products: Product[]}>('/api/admin/products', {isAdmin: true}),
        apiRequest<{categories: Category[]}>('/api/admin/categories', {isAdmin: true}),
      ]);
      setProducts(pRes.products);
      setCategories(cRes.categories);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setError('');
    setNotice('');
    setNewImageQueue([]);
    setEditingProductObj(null);
    setEditing({...EMPTY_FORM, category_id: categories[0]?.id || 1});
  };

  const openEdit = (p: Product) => {
    setError('');
    setNotice('');
    setNewImageQueue([]);
    setEditingProductObj(p);
    setEditing({
      id: p.id,
      category_id: p.category_id,
      name: p.name,
      short_description: p.short_description,
      description: p.description,
      wood_type: p.wood_type,
      epoxy_color: p.epoxy_color,
      materials: p.materials,
      dimensions: p.dimensions,
      video_url: p.video_url || '',
      is_featured: p.is_featured,
      is_published: p.is_published,
    });
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    try {
      const urls = await Promise.all(files.slice(0, 6).map((f) => fileToDataUrl(f)));
      if (editing?.id) {
        setBusy(true);
        const res = await apiRequest<{product: Product}>(
          `/api/admin/products/${editing.id}/images`,
          {
            method: 'POST',
            isAdmin: true,
            isMutation: true,
            body: JSON.stringify({images: urls}),
          }
        );
        setEditingProductObj(res.product);
        await load();
        onDataChanged();
        setNotice('Images uploaded.');
      } else {
        setNewImageQueue((prev) => [...prev, ...urls].slice(0, 8));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSetMainImage = async (productId: number, imageId: number) => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{product: Product}>(
        `/api/admin/products/${productId}/images/${imageId}/main`,
        {method: 'PUT', isAdmin: true, isMutation: true}
      );
      setEditingProductObj(res.product);
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteImage = async (productId: number, imageId: number) => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{product: Product}>(
        `/api/admin/products/${productId}/images/${imageId}`,
        {method: 'DELETE', isAdmin: true, isMutation: true}
      );
      setEditingProductObj(res.product);
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (editing.id) {
        await apiRequest(`/api/admin/products/${editing.id}`, {
          method: 'PUT',
          isAdmin: true,
          isMutation: true,
          body: JSON.stringify(editing),
        });
        setNotice('Product updated.');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          isAdmin: true,
          isMutation: true,
          body: JSON.stringify({...editing, new_images: newImageQueue}),
        });
        setNotice('Product created.');
      }
      setEditing(null);
      setEditingProductObj(null);
      setNewImageQueue([]);
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleFlag = async (p: Product, field: 'is_featured' | 'is_published') => {
    setError('');
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({[field]: !p[field]}),
      });
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/admin/products/${deleteTarget.id}`, {
        method: 'DELETE',
        isAdmin: true,
        isMutation: true,
      });
      setNotice(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
            {editing.id ? 'Edit Product' : 'Add New Product'}
          </h1>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setEditingProductObj(null);
            }}
            className="btn-secondary !py-2 !px-4 !text-sm w-full sm:w-auto"
          >
            <X className="w-4 h-4" />
            <span>Back to List</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSave} className="surface-card p-4 sm:p-8 space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-name" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Product Name *
              </label>
              <input
                id="p-name"
                type="text"
                required
                maxLength={160}
                value={editing.name}
                onChange={(e) => setEditing({...editing, name: e.target.value})}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="p-cat" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Category *
              </label>
              <select
                id="p-cat"
                value={editing.category_id}
                onChange={(e) => setEditing({...editing, category_id: Number(e.target.value)})}
                className="field-input"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="p-short" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Short Description *
            </label>
            <input
              id="p-short"
              type="text"
              required
              maxLength={280}
              value={editing.short_description}
              onChange={(e) => setEditing({...editing, short_description: e.target.value})}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="p-desc" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Full Description *
            </label>
            <textarea
              id="p-desc"
              required
              rows={5}
              maxLength={4000}
              value={editing.description}
              onChange={(e) => setEditing({...editing, description: e.target.value})}
              className="field-input resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="p-wood" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Wood Type
              </label>
              <input
                id="p-wood"
                type="text"
                value={editing.wood_type}
                onChange={(e) => setEditing({...editing, wood_type: e.target.value})}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="p-epoxy" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Epoxy Color
              </label>
              <input
                id="p-epoxy"
                type="text"
                value={editing.epoxy_color}
                onChange={(e) => setEditing({...editing, epoxy_color: e.target.value})}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="p-dims" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Dimensions
              </label>
              <input
                id="p-dims"
                type="text"
                value={editing.dimensions}
                onChange={(e) => setEditing({...editing, dimensions: e.target.value})}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="p-mat" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Materials
              </label>
              <input
                id="p-mat"
                type="text"
                value={editing.materials}
                onChange={(e) => setEditing({...editing, materials: e.target.value})}
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-video" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Social Media Video URL{' '}
              <span className="text-[#8A7666] font-normal">
                (optional — Instagram Reel, TikTok, YouTube, Facebook…)
              </span>
            </label>
            <input
              id="p-video"
              type="url"
              maxLength={500}
              value={editing.video_url}
              onChange={(e) => setEditing({...editing, video_url: e.target.value})}
              placeholder="https://www.instagram.com/reel/…"
              className="field-input"
            />
            <p className="mt-1 text-xs text-[#6B5748]">
              When filled in, visitors will see a direct Watch Video button on this piece&apos;s page and gallery card.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#39291F] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.is_featured}
                onChange={(e) => setEditing({...editing, is_featured: e.target.checked})}
                className="w-4 h-4 accent-[#39291F]"
              />
              <span>Feature on Homepage</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#39291F] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.is_published}
                onChange={(e) => setEditing({...editing, is_published: e.target.checked})}
                className="w-4 h-4 accent-[#39291F]"
              />
              <span>Published (visible publicly)</span>
            </label>
          </div>

          {/* Images Manager */}
          <div className="pt-5 border-t border-[#EFE8DC] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#39291F]">Product Photos</h2>
                <p className="text-xs text-[#6B5748]">JPG, PNG, or WebP · max 5 MB per photo.</p>
              </div>
              <label className="btn-secondary !py-2 !px-4 !text-sm cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Upload Photos</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFilesSelected}
                  className="sr-only"
                />
              </label>
            </div>

            {editing.id && editingProductObj && editingProductObj.images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {editingProductObj.images.map((img) => (
                  <div
                    key={img.id}
                    className={`rounded-2xl overflow-hidden border-2 bg-[#EDE6DA] ${
                      img.is_main ? 'border-[#39291F]' : 'border-[#E3DACB]'
                    }`}
                  >
                    <SafeImage
                      src={img.file_path}
                      alt="Product upload"
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <div className="p-2 bg-[#FFFDF8] flex items-center justify-between gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => handleSetMainImage(editing.id!, img.id)}
                        className={`font-medium cursor-pointer ${
                          img.is_main ? 'text-[#A47750]' : 'text-[#5A483A] hover:text-[#39291F]'
                        }`}
                      >
                        {img.is_main ? 'Main Photo' : 'Set Main'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(editing.id!, img.id)}
                        aria-label="Remove photo"
                        className="p-1 text-[#8E3B2E] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!editing.id && newImageQueue.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {newImageQueue.map((url, idx) => (
                  <div key={idx} className="rounded-2xl overflow-hidden border border-[#E3DACB] bg-[#FFFDF8]">
                    <img src={url} alt={`Queued upload ${idx + 1}`} className="w-full aspect-[4/3] object-cover" />
                    <div className="p-2 flex items-center justify-between text-xs">
                      <span className="text-[#6B5748]">{idx === 0 ? 'Main photo' : `Photo ${idx + 1}`}</span>
                      <button
                        type="button"
                        onClick={() => setNewImageQueue((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#8E3B2E] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving…' : editing.id ? 'Save Changes' : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setEditingProductObj(null);
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#A47750]">Portfolio</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
            Products ({products.length})
          </h1>
        </div>
        <button type="button" onClick={openNew} className="btn-primary !py-2.5 !px-5 !text-sm">
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
          {notice}
        </div>
      )}

      <div className="surface-card divide-y divide-[#EFE8DC]">
        {products.length === 0 ? (
          <p className="p-8 text-sm text-[#6B5748] text-center">No products added yet.</p>
        ) : (
          products.map((p) => (
            <div
              key={p.id}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <SafeImage
                  src={p.main_image}
                  alt={p.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#EDE6DA]"
                />
                <div className="min-w-0">
                  <p className="font-medium text-[#39291F] truncate">{p.name}</p>
                  <p className="text-xs text-[#6B5748] mt-0.5">
                    {p.category_name} · {p.images.length} photo{p.images.length === 1 ? '' : 's'} ·{' '}
                    {p.is_published ? 'Published' : 'Unpublished'}
                    {p.is_featured ? ' · Featured' : ''}
                    {p.video_url ? ' · Video' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFlag(p, 'is_featured')}
                  aria-label={p.is_featured ? 'Remove from featured' : 'Mark as featured'}
                  title={p.is_featured ? 'Featured' : 'Feature'}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    p.is_featured
                      ? 'bg-[#39291F] text-[#FFFDF8] border-[#39291F]'
                      : 'bg-[#FFFDF8] text-[#5A483A] border-[#D9CEBC]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${p.is_featured ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`} />
                  <span>{p.is_featured ? 'Featured' : 'Feature'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFlag(p, 'is_published')}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border border-[#D9CEBC] bg-[#FFFDF8] text-[#5A483A] hover:text-[#39291F] cursor-pointer"
                >
                  {p.is_published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{p.is_published ? 'Published' : 'Draft'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  aria-label={`Edit ${p.name}`}
                  className="w-9 h-9 rounded-full border border-[#D9CEBC] flex items-center justify-center text-[#39291F] hover:border-[#A47750] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  aria-label={`Delete ${p.name}`}
                  className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#8E3B2E] hover:bg-[#F8ECE8] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Its photos and reviews will be removed, while past customer inquiries are preserved.`
            : ''
        }
        confirmLabel="Delete Product"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
