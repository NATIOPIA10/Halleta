import {useEffect, useMemo, useState} from 'react';
import {Trash2, X} from 'lucide-react';
import type {Inquiry, InquiryStatus} from '../../types';
import {apiRequest, formatDate} from '../../lib/api';
import {channelLabel} from '../../lib/channels';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Inquiry | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiRequest<{inquiries: Inquiry[]}>('/api/admin/inquiries', {isAdmin: true});
      setInquiries(res.inquiries);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return inquiries.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (typeFilter !== 'all' && i.inquiry_type !== typeFilter) return false;
      return true;
    });
  }, [inquiries, statusFilter, typeFilter]);

  const updateStatus = async (id: number, status: InquiryStatus) => {
    setError('');
    try {
      await apiRequest(`/api/admin/inquiries/${id}`, {
        method: 'PUT',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({status}),
      });
      setInquiries((prev) => prev.map((i) => (i.id === id ? {...i, status} : i)));
      if (selected?.id === id) setSelected({...selected, status});
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/inquiries/${deleteTarget.id}`, {
        method: 'DELETE',
        isAdmin: true,
        isMutation: true,
      });
      setInquiries((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#A47750]">Messages</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
          Inquiries ({inquiries.length})
        </h1>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="field-input !py-2 text-xs sm:text-sm sm:!w-auto"
        >
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="field-input !py-2 text-xs sm:text-sm sm:!w-auto"
        >
          <option value="all">All types</option>
          <option value="custom_order">Custom orders</option>
          <option value="contact">General contact</option>
        </select>
      </div>

      <div className="surface-card divide-y divide-[#EFE8DC]">
        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-[#6B5748] text-center">No inquiries match your filters.</p>
        ) : (
          filtered.map((inq) => (
            <div
              key={inq.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
            >
              <button
                type="button"
                onClick={() => setSelected(inq)}
                className="text-left min-w-0 flex-1 cursor-pointer"
              >
                <p className="font-medium text-[#39291F] truncate">{inq.customer_name}</p>
                <p className="text-xs text-[#6B5748] mt-0.5 truncate">
                  {inq.inquiry_type === 'custom_order' ? 'Custom order' : 'Contact'} ·{' '}
                  {inq.product_type || inq.subject || 'Inquiry'} · {formatDate(inq.created_at)}
                </p>
              </button>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label={`Status for ${inq.customer_name}`}
                  value={inq.status}
                  onChange={(e) => updateStatus(inq.id, e.target.value as InquiryStatus)}
                  className="field-input !w-auto !py-1.5 !px-3 !text-xs capitalize"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSelected(inq)}
                  className="btn-secondary !min-h-[36px] !py-1.5 !px-3.5 !text-xs"
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(inq)}
                  aria-label={`Delete inquiry from ${inq.customer_name}`}
                  className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#8E3B2E] hover:bg-[#F8ECE8] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A1E16]/55"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-[#FFFDF8] border border-[#E3DACB] p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFE8DC]">
              <div>
                <p className="text-xs font-medium text-[#A47750]">
                  {selected.inquiry_type === 'custom_order' ? 'Custom Order Request' : 'Contact Inquiry'} ·{' '}
                  {formatDate(selected.created_at)}
                </p>
                <h2 className="font-display text-3xl font-medium text-[#39291F] mt-1">
                  {selected.customer_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close inquiry details"
                className="w-9 h-9 rounded-full border border-[#D9CEBC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {selected.phone && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Phone</dt>
                  <dd className="text-[#39291F]">{selected.phone}</dd>
                </div>
              )}
              {selected.email && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Email</dt>
                  <dd className="text-[#39291F]">{selected.email}</dd>
                </div>
              )}
              {selected.preferred_channel && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Preferred Channel</dt>
                  <dd className="text-[#39291F]">{channelLabel(selected.preferred_channel)}</dd>
                </div>
              )}
              {selected.product_name && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Related Product</dt>
                  <dd className="text-[#39291F]">{selected.product_name}</dd>
                </div>
              )}
              {selected.product_type && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Piece Type</dt>
                  <dd className="text-[#39291F]">{selected.product_type}</dd>
                </div>
              )}
              {selected.wood_type && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Wood Type</dt>
                  <dd className="text-[#39291F]">{selected.wood_type}</dd>
                </div>
              )}
              {selected.epoxy_color && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Epoxy Color</dt>
                  <dd className="text-[#39291F]">{selected.epoxy_color}</dd>
                </div>
              )}
              {selected.dimensions && (
                <div>
                  <dt className="text-xs text-[#6B5748]">Dimensions</dt>
                  <dd className="text-[#39291F]">{selected.dimensions}</dd>
                </div>
              )}
            </dl>

            <div className="pt-3 border-t border-[#EFE8DC]">
              <p className="text-xs text-[#6B5748] mb-1">Message</p>
              <p className="text-sm text-[#39291F] whitespace-pre-line leading-relaxed">
                {selected.message}
              </p>
            </div>

            {selected.reference_image && (
              <div className="pt-3 border-t border-[#EFE8DC]">
                <p className="text-xs text-[#6B5748] mb-2">Reference Image</p>
                <img
                  src={selected.reference_image}
                  alt="Customer reference attachment"
                  className="max-h-72 rounded-2xl border border-[#E3DACB] object-contain"
                />
              </div>
            )}

            <div className="pt-4 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="modal-status" className="text-xs font-medium text-[#6B5748]">
                  Status
                </label>
                <select
                  id="modal-status"
                  value={selected.status}
                  onChange={(e) => updateStatus(selected.id, e.target.value as InquiryStatus)}
                  className="field-input !w-auto !py-1.5 text-sm capitalize"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="btn-primary !py-2 !px-5 !text-sm">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Inquiry"
        message={
          deleteTarget
            ? `Permanently delete the inquiry from ${deleteTarget.customer_name}?`
            : ''
        }
        confirmLabel="Delete Inquiry"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
