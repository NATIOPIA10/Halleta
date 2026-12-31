import {useEffect, useMemo, useState} from 'react';
import {Eye, EyeOff, Search, Trash2} from 'lucide-react';
import type {ProductReview} from '../../types';
import {apiRequest, formatDate} from '../../lib/api';
import {StarDisplay} from '../../components/StarRating';
import ConfirmDialog from '../../components/ConfirmDialog';

interface AdminReviewsProps {
  onDataChanged: () => void;
}

export default function AdminReviews({onDataChanged}: AdminReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [products, setProducts] = useState<{id: number; name: string}[]>([]);
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<ProductReview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiRequest<{
        reviews: ProductReview[];
        products: {id: number; name: string}[];
      }>('/api/admin/reviews', {isAdmin: true});
      setReviews(res.reviews);
      setProducts(res.products);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (productFilter !== 'all' && String(r.product_id) !== productFilter) return false;
      if (!q) return true;
      return (
        r.customer_name.toLowerCase().includes(q) ||
        r.review_message.toLowerCase().includes(q) ||
        (r.product_name || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, search, productFilter]);

  const visibleReviews = reviews.filter((r) => !r.is_hidden);
  const avgRating =
    visibleReviews.length > 0
      ? visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length
      : 0;

  const breakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: visibleReviews.filter((r) => r.rating === star).length,
  }));

  const toggleHide = async (rev: ProductReview) => {
    setError('');
    try {
      await apiRequest(`/api/admin/reviews/${rev.id}`, {
        method: 'PUT',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({is_hidden: !rev.is_hidden}),
      });
      setReviews((prev) =>
        prev.map((r) => (r.id === rev.id ? {...r, is_hidden: !r.is_hidden} : r))
      );
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/reviews/${deleteTarget.id}`, {
        method: 'DELETE',
        isAdmin: true,
        isMutation: true,
      });
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#A47750]">Feedback</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
          Reviews ({reviews.length})
        </h1>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
          {error}
        </div>
      )}

      {/* Rating Stats */}
      <div className="surface-card p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 text-center md:text-left">
          <p className="text-xs font-medium text-[#6B5748]">Visible Average</p>
          <p className="font-display text-5xl font-medium text-[#39291F] tabular-nums mt-1">
            {avgRating > 0 ? avgRating.toFixed(1) : '—'}
          </p>
          <div className="mt-1 flex justify-center md:justify-start">
            <StarDisplay rating={avgRating} size="md" />
          </div>
          <p className="mt-1 text-xs text-[#6B5748] tabular-nums">
            {visibleReviews.length} visible · {reviews.length - visibleReviews.length} hidden
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {breakdown.map((row) => {
            const pct = visibleReviews.length > 0 ? (row.count / visibleReviews.length) * 100 : 0;
            return (
              <div key={row.star} className="flex items-center gap-3 text-xs">
                <span className="w-12 text-[#5A483A] tabular-nums">{row.star} star{row.star === 1 ? '' : 's'}</span>
                <div className="flex-1 h-2 rounded-full bg-[#EDE6DA] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C5A46D]"
                    style={{width: `${pct}%`}}
                  />
                </div>
                <span className="w-8 text-right text-[#6B5748] tabular-nums">{row.count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8A7666] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer or review text…"
            className="field-input !pl-10 !py-2 !text-sm"
          />
        </div>
        <select
          aria-label="Filter by product"
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="field-input sm:!w-auto !py-2 !text-sm"
        >
          <option value="all">All products</option>
          {products.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="surface-card divide-y divide-[#EFE8DC]">
        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-[#6B5748] text-center">No reviews match your search.</p>
        ) : (
          filtered.map((rev) => (
            <article key={rev.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-medium text-[#39291F]">{rev.customer_name}</span>
                  <StarDisplay rating={rev.rating} size="sm" />
                  <span className="text-xs text-[#6B5748]">
                    {rev.product_name} · {formatDate(rev.created_at)}
                  </span>
                  {rev.is_hidden && (
                    <span className="text-xs font-medium text-[#8E3B2E]">· Hidden</span>
                  )}
                </div>
                <p className="text-sm text-[#4E3E32] leading-relaxed">{rev.review_message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleHide(rev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D9CEBC] px-3 py-1.5 text-xs font-medium text-[#39291F] hover:border-[#A47750] cursor-pointer"
                >
                  {rev.is_hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{rev.is_hidden ? 'Show' : 'Hide'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rev)}
                  aria-label={`Delete review by ${rev.customer_name}`}
                  className="w-8 h-8 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#8E3B2E] hover:bg-[#F8ECE8] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Review"
        message={
          deleteTarget
            ? `Permanently delete the review from ${deleteTarget.customer_name}?`
            : ''
        }
        confirmLabel="Delete Review"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
