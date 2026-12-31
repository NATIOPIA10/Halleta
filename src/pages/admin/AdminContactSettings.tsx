import {useEffect, useState, type FormEvent} from 'react';
import {ArrowDown, ArrowUp, CheckCircle2} from 'lucide-react';
import type {ContactMethod} from '../../types';
import {apiRequest} from '../../lib/api';
import {channelLabel} from '../../lib/channels';

interface AdminContactSettingsProps {
  onDataChanged: () => void;
}

export default function AdminContactSettings({onDataChanged}: AdminContactSettingsProps) {
  const [methods, setMethods] = useState<ContactMethod[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{contact_methods: ContactMethod[]}>('/api/admin/contact-methods', {isAdmin: true})
      .then((res) => setMethods(res.contact_methods))
      .catch((err: Error) => setError(err.message));
  }, []);

  const updateField = (idx: number, patch: Partial<ContactMethod>) => {
    setSaved(false);
    setMethods((prev) =>
      prev.map((m, i) => {
        if (patch.is_primary) {
          return i === idx ? {...m, ...patch, is_enabled: true, is_primary: true} : {...m, is_primary: false};
        }
        return i === idx ? {...m, ...patch} : m;
      })
    );
  };

  const move = (idx: number, dir: -1 | 1) => {
    setSaved(false);
    setMethods((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((m, i) => ({...m, sort_order: i + 1}));
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const res = await apiRequest<{contact_methods: ContactMethod[]}>(
        '/api/admin/contact-methods',
        {
          method: 'PUT',
          isAdmin: true,
          isMutation: true,
          body: JSON.stringify({contact_methods: methods}),
        }
      );
      setMethods(res.contact_methods);
      setSaved(true);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#A47750]">Channels</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
          Contact Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#6B5748]">
          Only enabled channels appear in the footer, contact page, and Ask About This Product popup.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
          {error}
        </div>
      )}
      {saved && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
          <CheckCircle2 className="w-4 h-4" />
          <span>Contact channels updated.</span>
        </div>
      )}

      <div className="surface-card divide-y divide-[#EFE8DC]">
        {methods.map((m, idx) => (
          <div key={m.id} className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-medium text-[#39291F]">{channelLabel(m.type)}</span>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#5A483A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={m.is_enabled}
                    onChange={(e) => updateField(idx, {is_enabled: e.target.checked})}
                    className="w-4 h-4 accent-[#39291F]"
                  />
                  <span>Enabled</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#5A483A] cursor-pointer">
                  <input
                    type="radio"
                    name="primary_channel"
                    checked={m.is_primary}
                    onChange={() => updateField(idx, {is_primary: true})}
                    className="w-4 h-4 accent-[#39291F]"
                  />
                  <span>Primary</span>
                </label>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label={`Move ${channelLabel(m.type)} up`}
                  className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#39291F] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === methods.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label={`Move ${channelLabel(m.type)} down`}
                  className="w-9 h-9 rounded-full border border-[#E3DACB] flex items-center justify-center text-[#39291F] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor={`contact-val-${m.id}`} className="sr-only">
                {channelLabel(m.type)} address or link
              </label>
              <input
                id={`contact-val-${m.id}`}
                type="text"
                value={m.value}
                onChange={(e) => updateField(idx, {value: e.target.value})}
                placeholder={
                  m.type === 'email'
                    ? 'studio@example.com'
                    : m.type === 'whatsapp' || m.type === 'phone'
                    ? '+251911234567'
                    : 'https://...'
                }
                className="field-input !text-sm"
              />
            </div>
          </div>
        ))}
      </div>

      <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
        {busy ? 'Saving…' : 'Save Contact Channels'}
      </button>
    </form>
  );
}
