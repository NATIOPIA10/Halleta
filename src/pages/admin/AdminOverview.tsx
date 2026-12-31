import {useEffect, useState} from 'react';
import {ArrowRight, Plus} from 'lucide-react';
import type {Inquiry, OverviewStats, Product} from '../../types';
import {apiRequest, formatDate} from '../../lib/api';
import SafeImage from '../../components/SafeImage';

interface AdminOverviewProps {
  onSelectSection: (section: string) => void;
}

export default function AdminOverview({onSelectSection}: AdminOverviewProps) {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{
      stats: OverviewStats;
      recent_products: Product[];
      recent_inquiries: Inquiry[];
    }>('/api/admin/overview', {isAdmin: true})
      .then((res) => {
        setStats(res.stats);
        setRecentProducts(res.recent_products);
        setRecentInquiries(res.recent_inquiries);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-4 text-sm text-[#8E3B2E]">
        {error}
      </div>
    );
  }

  if (!stats) {
    return <p className="text-sm text-[#6B5748]">Loading dashboard overview…</p>;
  }

  const statItems = [
    {label: 'Total Products', value: stats.products_total, note: `${stats.products_published} published`},
    {label: 'Categories', value: stats.categories_total, note: 'Portfolio groups'},
    {label: 'Featured Pieces', value: stats.featured_total, note: 'Shown on homepage'},
    {label: 'Inquiries', value: stats.inquiries_total, note: `${stats.inquiries_new} new`},
    {label: 'Reviews', value: stats.reviews_total, note: `${stats.reviews_visible} visible`},
    {
      label: 'Average Rating',
      value: stats.average_rating > 0 ? stats.average_rating.toFixed(1) : '—',
      note: 'From visible reviews',
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#A47750]">Dashboard</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
            Workshop Overview
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelectSection('products')}
            className="btn-primary !py-2.5 !px-5 !text-sm w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Manage Products</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('inquiries')}
            className="btn-secondary !py-2.5 !px-5 !text-sm w-full sm:w-auto"
          >
            View Inquiries
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
        {statItems.map((item) => (
          <div key={item.label} className="surface-card p-3 sm:p-5">
            <p className="text-[11px] sm:text-xs font-medium text-[#6B5748] truncate">{item.label}</p>
            <p className="mt-1 sm:mt-2 font-display text-2xl sm:text-4xl font-medium text-[#39291F] tabular-nums">
              {item.value}
            </p>
            <p className="mt-0.5 text-[11px] sm:text-xs text-[#A47750] truncate">{item.note}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 no-scrollbar">
        {[
          {label: 'Categories', id: 'categories'},
          {label: 'Reviews', id: 'reviews'},
          {label: 'Contact Channels', id: 'contact'},
          {label: 'Website Settings', id: 'settings'},
        ].map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={() => onSelectSection(action.id)}
            className="rounded-full border border-[#D9CEBC] bg-[#FFFDF8] px-3.5 sm:px-4 py-2 min-h-[38px] text-xs sm:text-sm font-medium text-[#39291F] hover:border-[#A47750] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Recent Products & Inquiries */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <section className="surface-card p-4 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE8DC]">
            <h2 className="font-display text-2xl font-medium text-[#39291F]">Recent Products</h2>
            <button
              type="button"
              onClick={() => onSelectSection('products')}
              className="text-xs font-medium text-[#A47750] hover:text-[#39291F] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentProducts.length === 0 ? (
            <p className="text-sm text-[#6B5748]">No products yet.</p>
          ) : (
            <ul className="divide-y divide-[#EFE8DC]">
              {recentProducts.map((p) => (
                <li key={p.id} className="py-3 flex items-center gap-3">
                  <SafeImage
                    src={p.main_image}
                    alt={p.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#EDE6DA]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#39291F] truncate">{p.name}</p>
                    <p className="text-xs text-[#6B5748]">
                      {p.category_name} · {p.is_published ? 'Published' : 'Draft'}
                      {p.is_featured ? ' · Featured' : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE8DC]">
            <h2 className="font-display text-2xl font-medium text-[#39291F]">Recent Inquiries</h2>
            <button
              type="button"
              onClick={() => onSelectSection('inquiries')}
              className="text-xs font-medium text-[#A47750] hover:text-[#39291F] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentInquiries.length === 0 ? (
            <p className="text-sm text-[#6B5748]">No inquiries received yet.</p>
          ) : (
            <ul className="divide-y divide-[#EFE8DC]">
              {recentInquiries.map((inq) => (
                <li key={inq.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#39291F] truncate">
                      {inq.customer_name}
                    </p>
                    <p className="text-xs text-[#6B5748] truncate">
                      {inq.inquiry_type === 'custom_order' ? 'Custom order' : 'Contact'} ·{' '}
                      {inq.product_type || inq.subject || 'Inquiry'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-[#A47750] capitalize">{inq.status}</p>
                    <p className="text-[11px] text-[#8A7666]">{formatDate(inq.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
