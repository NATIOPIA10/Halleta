import {useEffect, useRef, useState} from 'react';
import {Check, Copy, ExternalLink, X} from 'lucide-react';
import type {ContactMethod, Product, WebsiteSettings} from '../types';
import {
  buildChannelUrl,
  buildProductInquiryMessage,
  channelLabel,
  supportsPrefill,
} from '../lib/channels';

interface AskProductModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  settings: WebsiteSettings;
  contactMethods: ContactMethod[];
  onCustomOrder: () => void;
}

export default function AskProductModal({
  open,
  onClose,
  product,
  settings,
  contactMethods,
  onCustomOrder,
}: AskProductModalProps) {
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const message = buildProductInquiryMessage(product.name, settings.site_name);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#2A1E16]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-product-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FFFDF8] border border-[#E3DACB] p-5 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E8E0D3]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#A47750] mb-0.5">Direct Workshop Inquiry</p>
            <h2 id="ask-product-title" className="font-display text-2xl sm:text-3xl font-medium text-[#39291F] leading-tight">
              Ask About This Piece
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5748] mt-1 truncate">{product.name}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#D9CEBC] flex items-center justify-center text-[#39291F] hover:bg-[#F5F0E8] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="prefilled-msg" className="text-xs sm:text-sm font-medium text-[#39291F]">
              Suggested message
            </label>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#A47750] hover:text-[#39291F] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy message'}</span>
            </button>
          </div>
          <textarea
            id="prefilled-msg"
            readOnly
            rows={3}
            value={message}
            className="field-input !bg-[#F5F0E8] !text-sm text-[#4B3B2F] resize-none"
          />
        </div>

        <div className="mt-5 space-y-2">
          <p className="text-xs sm:text-sm font-medium text-[#39291F]">Choose a channel</p>
          {contactMethods.length === 0 ? (
            <p className="text-sm text-[#6B5748] py-3">
              No direct channels are enabled right now. Please use our custom order form below.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {contactMethods.map((method) => {
                const prefilled = supportsPrefill(method.type);
                const href = buildChannelUrl(
                  method,
                  message,
                  `Inquiry: ${product.name}`
                );
                return (
                  <div
                    key={method.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-2xl border border-[#E3DACB] bg-[#FFFDF8] px-3.5 py-3 hover:border-[#C5A46D] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#39291F]">
                        {channelLabel(method.type)}
                        {method.is_primary ? (
                          <span className="text-xs font-normal text-[#A47750]"> · Preferred</span>
                        ) : null}
                      </p>
                      <p className="text-xs text-[#6B5748]">
                        {prefilled
                          ? 'Opens with your message pre-filled'
                          : 'Opens channel — paste the copied message'}
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {!prefilled && (
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="text-xs font-medium text-[#6B5748] hover:text-[#39291F] underline underline-offset-2 px-2 py-1.5 cursor-pointer"
                        >
                          Copy
                        </button>
                      )}
                      <a
                        href={href}
                        target={method.type === 'phone' || method.type === 'email' || method.type === 'sms' ? undefined : '_blank'}
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#39291F] text-[#FFFDF8] px-4 py-2 min-h-[38px] text-xs font-medium hover:bg-[#2A1E16] transition-colors whitespace-nowrap w-full sm:w-auto"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-[#E8E0D3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#6B5748]">Want a different size, timber, or resin shade?</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCustomOrder();
            }}
            className="btn-secondary !py-2 !px-4 !text-xs sm:!text-sm w-full sm:w-auto"
          >
            Request Custom Version
          </button>
        </div>
      </div>
    </div>
  );
}
