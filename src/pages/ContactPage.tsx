import {useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {Check, CheckCircle2, Copy, ExternalLink, MapPin, Upload, X} from 'lucide-react';
import type {ContactMethod, WebsiteSettings} from '../types';
import {apiRequest, fileToDataUrl} from '../lib/api';
import {
  buildChannelUrl,
  buildCustomOrderMessage,
  channelLabel,
  supportsPrefill,
} from '../lib/channels';

interface ContactPageProps {
  settings: WebsiteSettings;
  contactMethods: ContactMethod[];
  initialTab: 'contact' | 'custom';
  prefillPiece?: string;
}

export default function ContactPage({
  settings,
  contactMethods,
  initialTab,
  prefillPiece = '',
}: ContactPageProps) {
  const [tab, setTab] = useState<'contact' | 'custom'>(initialTab);

  // General contact form state
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cMessage, setCMessage] = useState('');
  const [cHoneypot, setCHoneypot] = useState('');
  const [cSubmitting, setCSubmitting] = useState(false);
  const [cError, setCError] = useState('');
  const [cSuccess, setCSuccess] = useState(false);

  // Custom order form state
  const defaultChannel =
    contactMethods.find((m) => m.is_primary)?.type || contactMethods[0]?.type || 'whatsapp';
  const [oName, setOName] = useState('');
  const [oPhone, setOPhone] = useState('');
  const [oEmail, setOEmail] = useState('');
  const [oProductType, setOProductType] = useState(prefillPiece || '');
  const [oWoodType, setOWoodType] = useState('');
  const [oEpoxyColor, setOEpoxyColor] = useState('');
  const [oDimensions, setODimensions] = useState('');
  const [oMessage, setOMessage] = useState('');
  const [oChannel, setOChannel] = useState(defaultChannel);
  const [oImageData, setOImageData] = useState('');
  const [oImageName, setOImageName] = useState('');
  const [oHoneypot, setOHoneypot] = useState('');
  const [oSubmitting, setOSubmitting] = useState(false);
  const [oError, setOError] = useState('');
  const [orderDone, setOrderDone] = useState<{
    channelType: string;
    messageText: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (prefillPiece) setOProductType(prefillPiece);
  }, [prefillPiece]);

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOError('');
    try {
      const dataUrl = await fileToDataUrl(file);
      setOImageData(dataUrl);
      setOImageName(file.name);
    } catch (err) {
      setOError((err as Error).message);
      e.target.value = '';
    }
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCError('');
    setCSuccess(false);
    setCSubmitting(true);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        isMutation: true,
        body: JSON.stringify({
          inquiry_type: 'contact',
          customer_name: cName.trim(),
          phone: cPhone.trim(),
          email: cEmail.trim(),
          subject: cSubject.trim(),
          message: cMessage.trim(),
          website_url: cHoneypot,
        }),
      });
      setCSuccess(true);
      setCName('');
      setCPhone('');
      setCEmail('');
      setCSubject('');
      setCMessage('');
      setCHoneypot('');
    } catch (err) {
      setCError((err as Error).message || 'Could not send your message. Please try again.');
    } finally {
      setCSubmitting(false);
    }
  };

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setOError('');
    setOSubmitting(true);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        isMutation: true,
        body: JSON.stringify({
          inquiry_type: 'custom_order',
          customer_name: oName.trim(),
          phone: oPhone.trim(),
          email: oEmail.trim(),
          product_type: oProductType.trim(),
          wood_type: oWoodType.trim(),
          epoxy_color: oEpoxyColor.trim(),
          dimensions: oDimensions.trim(),
          message: oMessage.trim(),
          preferred_channel: oChannel,
          reference_image_data: oImageData || undefined,
          website_url: oHoneypot,
        }),
      });
      const builtMsg = buildCustomOrderMessage({
        siteName: settings.site_name,
        customer_name: oName.trim(),
        product_type: oProductType.trim(),
        wood_type: oWoodType.trim(),
        epoxy_color: oEpoxyColor.trim(),
        dimensions: oDimensions.trim(),
        message: oMessage.trim(),
      });
      setOrderDone({channelType: oChannel, messageText: builtMsg});
      setOName('');
      setOPhone('');
      setOEmail('');
      setOProductType('');
      setOWoodType('');
      setOEpoxyColor('');
      setODimensions('');
      setOMessage('');
      setOImageData('');
      setOImageName('');
      setOHoneypot('');
    } catch (err) {
      setOError((err as Error).message || 'Could not save your custom order request.');
    } finally {
      setOSubmitting(false);
    }
  };

  const copyOrderMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2200);
  };

  const selectedMethodObj = orderDone
    ? contactMethods.find((m) => m.type === orderDone.channelType) || contactMethods[0]
    : undefined;

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-8 sm:py-14 lg:py-16">
      <div className="pb-6 sm:pb-8 border-b border-[#E3DACB] max-w-2xl">
        <p className="text-xs sm:text-sm font-medium text-[#A47750] mb-1">Get in Touch</p>
        <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#39291F] leading-tight">
          Contact &amp; Custom Orders
        </h1>
        <p className="mt-2 sm:mt-3 text-sm sm:text-[0.98rem] text-[#5A483A]">
          Start a bespoke commission or ask about wood slabs, resin finishes, and studio visits.
        </p>
      </div>

      <div className="mt-7 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
        {/* Left column: Enabled channels & location */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-3.5 sm:space-y-6 order-2 lg:order-1">
          <div className="surface-card p-4 sm:p-6 space-y-2.5 sm:space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-medium text-[#39291F]">Direct Channels</h2>
            {contactMethods.length === 0 ? (
              <p className="text-sm text-[#6B5748]">Please use the form to send us a message.</p>
            ) : (
              <ul className="divide-y divide-[#EFE8DC]">
                {contactMethods.map((method) => (
                  <li key={method.id} className="py-2.5 sm:py-3 first:pt-0 last:pb-0">
                    <a
                      href={buildChannelUrl(
                        method,
                        `Hello ${settings.site_name}, I would like to ask about a custom piece.`
                      )}
                      target={method.type === 'phone' || method.type === 'email' || method.type === 'sms' ? undefined : '_blank'}
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#39291F] group-hover:text-[#A47750] transition-colors">
                          {channelLabel(method.type)}
                          {method.is_primary ? (
                            <span className="text-xs font-normal text-[#A47750]"> · Preferred</span>
                          ) : null}
                        </p>
                        <p className="text-xs text-[#6B5748] truncate">{method.value}</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#A47750] shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-card p-4 sm:p-6 space-y-2 sm:space-y-3">
            <h2 className="font-display text-xl sm:text-2xl font-medium text-[#39291F]">Studio Location</h2>
            {settings.location_text && (
              <p className="text-sm text-[#5A483A] flex items-start gap-2 leading-relaxed">
                <MapPin className="w-4 h-4 text-[#A47750] shrink-0 mt-0.5" />
                <span>{settings.location_text}</span>
              </p>
            )}
            {settings.working_hours && (
              <p className="text-xs text-[#6B5748]">{settings.working_hours}</p>
            )}
            {settings.map_link && (
              <a
                href={settings.map_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#39291F] underline underline-offset-4 decoration-[#C5A46D] hover:text-[#A47750] pt-1"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </aside>

        {/* Right column: Tabbed Forms */}
        <div className="lg:col-span-8 space-y-5 sm:space-y-6 order-1 lg:order-2">
          <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-full bg-[#EDE6DA] border border-[#DFD5C5] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setTab('custom');
                setOrderDone(null);
              }}
              className={`px-3 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                tab === 'custom'
                  ? 'bg-[#39291F] text-[#FFFDF8]'
                  : 'text-[#5A483A] hover:text-[#39291F]'
              }`}
            >
              Custom Order
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('contact');
                setCSuccess(false);
              }}
              className={`px-3 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                tab === 'contact'
                  ? 'bg-[#39291F] text-[#FFFDF8]'
                  : 'text-[#5A483A] hover:text-[#39291F]'
              }`}
            >
              General Contact
            </button>
          </div>

          {tab === 'custom' ? (
            orderDone ? (
              <div className="surface-card p-5 sm:p-10 space-y-5 sm:space-y-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-[#2E4F28] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#39291F]">
                      Custom Order Saved
                    </h2>
                    <p className="mt-1.5 text-sm sm:text-[0.95rem] text-[#5A483A] leading-relaxed">
                      We have recorded your custom request in our workshop queue. Continue the conversation on{' '}
                      <strong>{channelLabel(orderDone.channelType)}</strong> to share any extra details.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-medium text-[#39291F]">Your order summary</span>
                    <button
                      type="button"
                      onClick={() => copyOrderMessage(orderDone.messageText)}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#A47750] hover:text-[#39291F] cursor-pointer"
                    >
                      {copiedMsg ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedMsg ? 'Copied' : 'Copy message'}</span>
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={6}
                    value={orderDone.messageText}
                    className="field-input !bg-[#F5F0E8] !text-sm resize-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  {selectedMethodObj && (
                    <a
                      href={buildChannelUrl(
                        selectedMethodObj,
                        orderDone.messageText,
                        'Custom Order Inquiry'
                      )}
                      target={
                        selectedMethodObj.type === 'phone' ||
                        selectedMethodObj.type === 'email' ||
                        selectedMethodObj.type === 'sms'
                          ? undefined
                          : '_blank'
                      }
                      rel="noopener noreferrer"
                      className="btn-primary w-full sm:w-auto"
                    >
                      <span>
                        Continue in {channelLabel(selectedMethodObj.type)}
                      </span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setOrderDone(null)}
                    className="btn-secondary w-full sm:w-auto"
                  >
                    Submit Another Request
                  </button>
                </div>
                {selectedMethodObj && !supportsPrefill(selectedMethodObj.type) && (
                  <p className="text-xs text-[#6B5748]">
                    {channelLabel(selectedMethodObj.type)} does not pre-fill messages automatically — click <strong>Copy message</strong> above and paste it into the chat.
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleCustomSubmit} className="surface-card p-4 sm:p-8 space-y-3.5 sm:space-y-5">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#39291F]">
                    Request a Custom Piece
                  </h2>
                  <p className="mt-1 text-sm text-[#6B5748]">
                    Your request is saved first so we never lose a detail, then you can continue directly on your preferred messaging channel.
                  </p>
                </div>

                {oError && (
                  <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
                    {oError}
                  </div>
                )}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="order-website-url">Website</label>
                  <input
                    id="order-website-url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={oHoneypot}
                    onChange={(e) => setOHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="o-name" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="o-name"
                      type="text"
                      required
                      maxLength={120}
                      value={oName}
                      onChange={(e) => setOName(e.target.value)}
                      placeholder="Your name"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="o-phone" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      id="o-phone"
                      type="tel"
                      required
                      maxLength={60}
                      value={oPhone}
                      onChange={(e) => setOPhone(e.target.value)}
                      placeholder="+251 9…"
                      className="field-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="o-email" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Email <span className="text-[#8A7666] font-normal">(optional)</span>
                    </label>
                    <input
                      id="o-email"
                      type="email"
                      maxLength={160}
                      value={oEmail}
                      onChange={(e) => setOEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="o-type" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Product Type *
                    </label>
                    <input
                      id="o-type"
                      type="text"
                      required
                      maxLength={120}
                      value={oProductType}
                      onChange={(e) => setOProductType(e.target.value)}
                      placeholder="Dining table, coffee table, console…"
                      className="field-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="o-wood" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Wood Type <span className="text-[#8A7666] font-normal">(optional)</span>
                    </label>
                    <input
                      id="o-wood"
                      type="text"
                      maxLength={120}
                      value={oWoodType}
                      onChange={(e) => setOWoodType(e.target.value)}
                      placeholder="Walnut, olive, oak…"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="o-epoxy" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Epoxy Color <span className="text-[#8A7666] font-normal">(optional)</span>
                    </label>
                    <input
                      id="o-epoxy"
                      type="text"
                      maxLength={120}
                      value={oEpoxyColor}
                      onChange={(e) => setOEpoxyColor(e.target.value)}
                      placeholder="Clear, smoky bronze, teal…"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="o-dims" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Dimensions *
                    </label>
                    <input
                      id="o-dims"
                      type="text"
                      required
                      maxLength={120}
                      value={oDimensions}
                      onChange={(e) => setODimensions(e.target.value)}
                      placeholder="e.g. 220 × 95 × 76 cm"
                      className="field-input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="o-message" className="block text-sm font-medium text-[#39291F] mb-1.5">
                    Description &amp; Ideas *
                  </label>
                  <textarea
                    id="o-message"
                    required
                    rows={4}
                    maxLength={2500}
                    value={oMessage}
                    onChange={(e) => setOMessage(e.target.value)}
                    placeholder="Tell us about your room, leg style preference, finish sheen, or inspiration…"
                    className="field-input resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label htmlFor="o-channel" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Preferred Channel *
                    </label>
                    <select
                      id="o-channel"
                      value={oChannel}
                      onChange={(e) => setOChannel(e.target.value)}
                      className="field-input"
                    >
                      {contactMethods.length > 0 ? (
                        contactMethods.map((m) => (
                          <option key={m.id} value={m.type}>
                            {channelLabel(m.type)}
                          </option>
                        ))
                      ) : (
                        <option value="whatsapp">WhatsApp</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="o-ref-image" className="block text-sm font-medium text-[#39291F] mb-1.5">
                      Reference Image <span className="text-[#8A7666] font-normal">(optional, JPG/PNG/WebP)</span>
                    </label>
                    {oImageData ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D9CEBC] bg-[#F5F0E8] px-3 py-2">
                        <span className="text-xs text-[#39291F] truncate">{oImageName}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setOImageData('');
                            setOImageName('');
                          }}
                          aria-label="Remove reference image"
                          className="p-1 text-[#6B5748] hover:text-[#8E3B2E] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#C5A46D] bg-[#FFFDF8] px-4 py-2.5 text-sm text-[#5A483A] hover:bg-[#F5F0E8] transition-colors cursor-pointer">
                        <Upload className="w-4 h-4 text-[#A47750]" />
                        <span>Upload photo (max 5 MB)</span>
                        <input
                          id="o-ref-image"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImagePick}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <button type="submit" disabled={oSubmitting} className="btn-primary w-full sm:w-auto">
                    {oSubmitting ? 'Saving Request…' : 'Save Custom Order Request'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <form onSubmit={handleContactSubmit} className="surface-card p-4 sm:p-8 space-y-3.5 sm:space-y-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#39291F]">
                  Send a Message
                </h2>
                <p className="mt-1 text-sm text-[#6B5748]">
                  Ask about studio appointments, care instructions, or timber availability.
                </p>
              </div>

              {cSuccess && (
                <div role="status" className="flex items-start gap-2.5 rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-4 text-sm text-[#2E4F28]">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Thank you! Your message has been received and we will respond shortly.</span>
                </div>
              )}
              {cError && (
                <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
                  {cError}
                </div>
              )}

              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website-url">Website</label>
                <input
                  id="contact-website-url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={cHoneypot}
                  onChange={(e) => setCHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-sm font-medium text-[#39291F] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    maxLength={120}
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Full name"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-sm font-medium text-[#39291F] mb-1.5">
                    Phone <span className="text-[#8A7666] font-normal">(optional)</span>
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    maxLength={60}
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="+251 9…"
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-email" className="block text-sm font-medium text-[#39291F] mb-1.5">
                    Email <span className="text-[#8A7666] font-normal">(optional)</span>
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    maxLength={160}
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="c-subject" className="block text-sm font-medium text-[#39291F] mb-1.5">
                    Subject
                  </label>
                  <input
                    id="c-subject"
                    type="text"
                    maxLength={180}
                    value={cSubject}
                    onChange={(e) => setCSubject(e.target.value)}
                    placeholder="Workshop visit, wood care…"
                    className="field-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-message" className="block text-sm font-medium text-[#39291F] mb-1.5">
                  Message *
                </label>
                <textarea
                  id="c-message"
                  required
                  rows={5}
                  maxLength={2500}
                  value={cMessage}
                  onChange={(e) => setCMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="field-input resize-y"
                />
              </div>

              <button type="submit" disabled={cSubmitting} className="btn-primary w-full sm:w-auto">
                {cSubmitting ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
