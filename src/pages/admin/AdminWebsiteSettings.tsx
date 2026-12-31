import {useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {CheckCircle2, Upload} from 'lucide-react';
import type {WebsiteSettings} from '../../types';
import {apiRequest, fileToDataUrl} from '../../lib/api';

interface AdminWebsiteSettingsProps {
  onDataChanged: () => void;
}

export default function AdminWebsiteSettings({onDataChanged}: AdminWebsiteSettingsProps) {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{settings: WebsiteSettings}>('/api/admin/settings', {isAdmin: true})
      .then((res) => setSettings(res.settings))
      .catch((err: Error) => setError(err.message));
  }, []);

  const update = (key: string, value: string) => {
    setSaved(false);
    setSettings((prev) => (prev ? {...prev, [key]: value} : prev));
  };

  const handleImageUpload = async (key: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await apiRequest<{file_path: string}>('/api/admin/upload', {
        method: 'POST',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({image_data: dataUrl}),
      });
      update(key, res.file_path);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const res = await apiRequest<{settings: WebsiteSettings}>('/api/admin/settings', {
        method: 'PUT',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({settings}),
      });
      setSettings(res.settings);
      setSaved(true);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!settings) {
    return <p className="text-sm text-[#6B5748]">Loading website settings…</p>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#A47750]">Content</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
          Website Settings
        </h1>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
          {error}
        </div>
      )}
      {saved && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
          <CheckCircle2 className="w-4 h-4" />
          <span>Website settings saved and published.</span>
        </div>
      )}

      <div className="surface-card p-4 sm:p-8 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-name" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Workshop Name
            </label>
            <input
              id="s-name"
              type="text"
              value={settings.site_name}
              onChange={(e) => update('site_name', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-slogan" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Slogan
            </label>
            <input
              id="s-slogan"
              type="text"
              value={settings.hero_slogan}
              onChange={(e) => update('hero_slogan', e.target.value)}
              className="field-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="s-headline" className="block text-sm font-medium text-[#39291F] mb-1.5">
            Hero Headline
          </label>
          <input
            id="s-headline"
            type="text"
            value={settings.hero_headline}
            onChange={(e) => update('hero_headline', e.target.value)}
            className="field-input"
          />
        </div>

        <div>
          <label htmlFor="s-intro" className="block text-sm font-medium text-[#39291F] mb-1.5">
            Workshop Introduction
          </label>
          <textarea
            id="s-intro"
            rows={3}
            value={settings.workshop_intro}
            onChange={(e) => update('workshop_intro', e.target.value)}
            className="field-input"
          />
        </div>

        {/* Media uploads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#EFE8DC]">
          {[
            {key: 'hero_image', label: 'Hero Image'},
            {key: 'logo_url', label: 'Logo Image (optional)'},
            {key: 'about_image_main', label: 'About Primary Photo'},
            {key: 'about_image_secondary', label: 'About Secondary Photo'},
          ].map((item) => (
            <div key={item.key} className="space-y-2">
              <span className="block text-sm font-medium text-[#39291F]">{item.label}</span>
              <div className="flex items-center gap-3">
                {settings[item.key] ? (
                  <img
                    src={settings[item.key]}
                    alt={item.label}
                    className="w-16 h-12 rounded-lg object-cover border border-[#E3DACB] bg-[#EDE6DA]"
                  />
                ) : null}
                <label className="btn-secondary !py-2 !px-3.5 !text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleImageUpload(item.key, e)}
                    className="sr-only"
                  />
                </label>
                {settings[item.key] && item.key === 'logo_url' && (
                  <button
                    type="button"
                    onClick={() => update('logo_url', '')}
                    className="text-xs text-[#8E3B2E] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* About content */}
        <div className="space-y-4 pt-3 border-t border-[#EFE8DC]">
          <h2 className="font-display text-2xl font-medium text-[#39291F]">About Page Content</h2>
          <div>
            <label htmlFor="s-story" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Workshop Story
            </label>
            <textarea
              id="s-story"
              rows={3}
              value={settings.about_story}
              onChange={(e) => update('about_story', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-owner" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Owner Background
            </label>
            <textarea
              id="s-owner"
              rows={3}
              value={settings.owner_background}
              onChange={(e) => update('owner_background', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-phil" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Philosophy
            </label>
            <textarea
              id="s-phil"
              rows={3}
              value={settings.philosophy}
              onChange={(e) => update('philosophy', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-craft" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Craftsmanship
            </label>
            <textarea
              id="s-craft"
              rows={3}
              value={settings.craftsmanship}
              onChange={(e) => update('craftsmanship', e.target.value)}
              className="field-input"
            />
          </div>
        </div>

        {/* Location & Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EFE8DC]">
          <div>
            <label htmlFor="s-loc" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Studio Location
            </label>
            <input
              id="s-loc"
              type="text"
              value={settings.location_text}
              onChange={(e) => update('location_text', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-hours" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Working Hours
            </label>
            <input
              id="s-hours"
              type="text"
              value={settings.working_hours}
              onChange={(e) => update('working_hours', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-map" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Map Link
            </label>
            <input
              id="s-map"
              type="url"
              value={settings.map_link}
              onChange={(e) => update('map_link', e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="s-footer" className="block text-sm font-medium text-[#39291F] mb-1.5">
              Footer Description
            </label>
            <input
              id="s-footer"
              type="text"
              value={settings.footer_text}
              onChange={(e) => update('footer_text', e.target.value)}
              className="field-input"
            />
          </div>
        </div>
      </div>

      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? 'Saving…' : 'Save Website Settings'}
      </button>
    </form>
  );
}
