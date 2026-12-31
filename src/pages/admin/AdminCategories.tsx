import {useEffect, useState, type FormEvent} from 'react';
import {Check, Pencil, Plus, Trash2, X} from 'lucide-react';
import type {Category, Product} from '../../types';
import {apiRequest} from '../../lib/api';
import ConfirmDialog from '../../components/ConfirmDialog';

interface AdminCategoriesProps {
  onDataChanged: () => void;
}

export default function AdminCategories({onDataChanged}: AdminCategoriesProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        apiRequest<{categories: Category[]}>('/api/admin/categories', {isAdmin: true}),
        apiRequest<{products: Product[]}>('/api/admin/products', {isAdmin: true}),
      ]);
      setCategories(cRes.categories);
      setProducts(pRes.products);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (newName.trim().length < 2) return;
    setBusy(true);
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({name: newName.trim()}),
      });
      setNewName('');
      setNotice('Category added.');
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (id: number) => {
    setError('');
    setNotice('');
    if (editingName.trim().length < 2) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/categories/${id}`, {
        method: 'PUT',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({name: editingName.trim()}),
      });
      setEditingId(null);
      setNotice('Category renamed.');
      await load();
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await apiRequest(`/api/admin/categories/${deleteTarget.id}`, {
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

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#A47750]">Organization</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
          Categories
        </h1>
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

      <form onSubmit={handleAdd} className="surface-card p-5 flex flex-col sm:flex-row gap-3">
        <label htmlFor="new-cat-name" className="sr-only">
          New category name
        </label>
        <input
          id="new-cat-name"
          type="text"
          required
          maxLength={100}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Side Tables)"
          className="field-input flex-1"
        />
        <button type="submit" disabled={busy} className="btn-primary !py-2.5">
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </form>

      <div className="surface-card divide-y divide-[#EFE8DC] overflow-hidden">
        {categories.length === 0 ? (
          <p className="p-6 text-sm text-[#6B5748]">No categories created yet.</p>
        ) : (
          categories.map((cat) => {
            const catProducts = products.filter((p) => p.category_id === cat.id);
            const isExpanded = expandedId === cat.id;
            const isEditing = editingId === cat.id;

            return (
              <div key={cat.id} className="p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="field-input !py-2 flex-1 min-w-0"
                        aria-label="Rename category"
                      />
                      <button
                        type="button"
                        onClick={() => handleRename(cat.id)}
                        disabled={busy}
                        aria-label="Save category name"
                        className="w-9 h-9 rounded-full bg-[#39291F] text-[#FFFDF8] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                        className="w-9 h-9 rounded-full border border-[#D9CEBC] text-[#39291F] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <p className="text-[1.02rem] font-medium text-[#39291F] truncate">{cat.name}</p>
                      <p className="text-xs text-[#6B5748] tabular-nums">
                        /{cat.slug} · {catProducts.length} product{catProducts.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : cat.id)}
                      className="text-xs font-medium text-[#A47750] hover:text-[#39291F] px-3 py-1.5 rounded-full border border-[#E3DACB] cursor-pointer"
                    >
                      {isExpanded ? 'Hide pieces' : 'View pieces'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditingName(cat.name);
                      }}
                      aria-label={`Rename ${cat.name}`}
                      className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#5A483A] hover:text-[#39291F] hover:border-[#A47750] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#8E3B2E] hover:bg-[#F8ECE8] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-3 border-t border-[#EFE8DC]">
                    {catProducts.length === 0 ? (
                      <p className="text-xs text-[#6B5748]">No pieces assigned to this category yet.</p>
                    ) : (
                      <ul className="space-y-1.5 text-sm text-[#4E3E32]">
                        {catProducts.map((p) => (
                          <li key={p.id}>
                            {p.name}
                            <span className="text-xs text-[#8A7666]">
                              {' '}· {p.is_published ? 'Published' : 'Hidden'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Categories that still contain products cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Category"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
