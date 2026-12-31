import {useEffect, useState, type FormEvent} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Expand,
  ExternalLink,
  MessageCircle,
  Play,
  X,
} from 'lucide-react';
import type {ContactMethod, Product, ProductReview, WebsiteSettings} from '../types';
import {apiRequest, formatDate} from '../lib/api';
import {getVideoButtonLabel, sanitizeVideoUrl} from '../lib/video';
import SafeImage from '../components/SafeImage';
import {StarDisplay, StarInput} from '../components/StarRating';
import AskProductModal from '../components/AskProductModal';

interface ProductDetailPageProps {
  slug: string;
  settings: WebsiteSettings;
  contactMethods: ContactMethod[];
  onNavigate: (path: string) => void;
  onRefreshBootstrap: () => void;
}

export default function ProductDetailPage({
  slug,
  settings,
  contactMethods,
  onNavigate,
  onRefreshBootstrap,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  // Review form state
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewMessage, setReviewMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setReviewError('');
    setReviewSuccess('');

    apiRequest<{product: Product; reviews: ProductReview[]; related: Product[]}>(
      `/api/products/${encodeURIComponent(slug)}`
    )
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews);
        setRelated(data.related);
        document.title = `${data.product.name} — ${settings.site_name}`;
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message || 'Could not load this piece.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, settings.site_name]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setReviewError('');
    setReviewSuccess('');

    if (reviewerName.trim().length < 2) {
      setReviewError('Please enter your name (at least 2 characters).');
      return;
    }
    if (rating < 1 || rating > 5) {
      setReviewError('Please select a star rating from 1 to 5.');
      return;
    }
    if (reviewMessage.trim().length < 10) {
      setReviewError('Please write at least 10 characters in your review.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        review?: ProductReview;
        average_rating?: number;
        review_count?: number;
      }>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        isMutation: true,
        body: JSON.stringify({
          customer_name: reviewerName.trim(),
          rating,
          review_message: reviewMessage.trim(),
          website_url: honeypot,
        }),
      });
      if (res.review) {
        setReviews((prev) => [res.review!, ...prev]);
        setProduct((prev) =>
          prev
            ? {
                ...prev,
                average_rating: res.average_rating ?? prev.average_rating,
                review_count: res.review_count ?? prev.review_count + 1,
              }
            : prev
        );
        onRefreshBootstrap();
      }
      setReviewerName('');
      setRating(5);
      setReviewMessage('');
      setHoneypot('');
      setReviewSuccess('Thank you! Your review has been published.');
    } catch (err) {
      setReviewError((err as Error).message || 'Could not submit your review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] rounded-[24px] bg-[#E8E0D3]" />
          <div className="lg:col-span-5 space-y-4 py-4">
            <div className="h-4 w-28 rounded bg-[#E8E0D3]" />
            <div className="h-12 w-3/4 rounded bg-[#E8E0D3]" />
            <div className="h-24 w-full rounded bg-[#E8E0D3]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-4xl font-medium text-[#39291F]">Piece Not Found</h1>
        <p className="mt-3 text-[#5A483A]">{error || 'This workshop piece may have been removed or unpublished.'}</p>
        <button type="button" onClick={() => onNavigate('/products')} className="btn-primary mt-8">
          Back to Products
        </button>
      </div>
    );
  }

  const activeImage = product.images[activeImageIdx]?.file_path || product.main_image;
  const safeVideoUrl = sanitizeVideoUrl(product.video_url);
  const videoLabel = safeVideoUrl ? getVideoButtonLabel(safeVideoUrl) : '';

  // Hide empty specifications as required
  const specs = [
    {label: 'Wood Type', value: product.wood_type},
    {label: 'Epoxy Color', value: product.epoxy_color},
    {label: 'Materials', value: product.materials},
    {label: 'Dimensions', value: product.dimensions},
  ].filter((s) => s.value && s.value.trim().length > 0);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-6 sm:py-12 lg:py-14 space-y-12 sm:space-y-20">
      <div>
        <a
          href="#/products"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/products');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B5748] hover:text-[#39291F] transition-colors mb-5 sm:mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all pieces</span>
        </a>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4">
            <div className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E3DACB] bg-[#EDE6DA] aspect-[4/3] group">
              <SafeImage
                src={activeImage}
                alt={product.name}
                loading="eager"
                fallbackTitle={product.name}
                className="w-full h-full object-cover"
              />
              {safeVideoUrl && (
                <a
                  href={safeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${videoLabel} — ${product.name}`}
                  className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-[#39291F]/88 text-[#FFFDF8] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-medium backdrop-blur-sm hover:bg-[#2A1E16] transition-colors border border-[#C5A46D]/45"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{videoLabel}</span>
                </a>
              )}
              {activeImage && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open full-size image viewer"
                  className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 inline-flex items-center gap-1.5 rounded-full bg-[#39291F]/85 text-[#FFFDF8] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-medium backdrop-blur-sm hover:bg-[#2A1E16] transition-colors cursor-pointer"
                >
                  <Expand className="w-3.5 h-3.5" />
                  <span>Enlarge</span>
                </button>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`aspect-[4/3] overflow-hidden rounded-lg sm:rounded-xl border-2 transition-colors cursor-pointer bg-[#EDE6DA] ${
                      idx === activeImageIdx
                        ? 'border-[#39291F]'
                        : 'border-transparent hover:border-[#C5A46D]'
                    }`}
                  >
                    <SafeImage
                      src={img.file_path}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5 sm:space-y-6">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#A47750]">{product.category_name}</p>
              <h1 className="mt-1.5 sm:mt-2 font-display text-3xl sm:text-[2.7rem] font-medium text-[#39291F] leading-[1.1]">
                {product.name}
              </h1>

              <div className="mt-3 sm:mt-4 flex items-center gap-2 text-sm text-[#6B5748]">
                <StarDisplay rating={product.average_rating} size="md" showValue />
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {product.review_count} review{product.review_count === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <p className="text-[0.95rem] sm:text-[1rem] leading-relaxed text-[#4E3E32] whitespace-pre-line">
              {product.description}
            </p>

            {specs.length > 0 && (
              <dl className="surface-card p-3.5 sm:p-6 divide-y divide-[#ECE4D6]">
                {specs.map((spec) => (
                  <div key={spec.label} className="py-2 sm:py-3 first:pt-0 last:pb-0 flex justify-between gap-3 text-xs sm:text-sm">
                    <dt className="text-[#6B5748] font-medium shrink-0">{spec.label}</dt>
                    <dd className="text-[#39291F] text-right min-w-0 break-words">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="flex flex-col gap-3 pt-1">
              <div className="flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={() => setAskOpen(true)} className="btn-primary w-full sm:flex-1">
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask About This Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`/contact?tab=custom&piece=${encodeURIComponent(product.name)}`)}
                  className="btn-secondary w-full sm:w-auto"
                >
                  Custom Size
                </button>
              </div>
              {safeVideoUrl && (
                <a
                  href={safeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#A47750]/60 bg-[#F5F0E8] px-5 py-2.5 min-h-[44px] text-sm font-medium text-[#39291F] hover:bg-[#EDE6DA] hover:border-[#875F3D] transition-colors"
                >
                  <Play className="w-4 h-4 fill-[#875F3D] text-[#875F3D]" />
                  <span>{videoLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#875F3D]" />
                </a>
              )}
            </div>
            <p className="text-xs text-[#6B5748] leading-relaxed">
              Every piece is handcrafted to order. Reach out directly to discuss wood slab availability, custom resin hues, and workshop lead times.
            </p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="pt-10 sm:pt-14 border-t border-[#E3DACB] grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12">
        <div className="lg:col-span-7 space-y-5 sm:space-y-6">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#A47750] mb-1">Client Reflections</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
              Reviews ({product.review_count})
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="surface-card p-4 sm:p-8 text-[#5A483A] text-xs sm:text-[0.95rem]">
              No reviews have been shared for this piece yet. Be the first to leave your thoughts.
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {reviews.map((rev) => (
                <article key={rev.id} className="surface-card p-3.5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pb-2.5 sm:pb-3 border-b border-[#EFE8DC]">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="text-sm sm:text-base font-medium text-[#39291F]">{rev.customer_name}</span>
                      <StarDisplay rating={rev.rating} size="sm" />
                    </div>
                    <time className="text-[11px] sm:text-xs text-[#8A7666]">{formatDate(rev.created_at)}</time>
                  </div>
                  <p className="mt-2.5 sm:mt-3 text-xs sm:text-[0.95rem] leading-relaxed text-[#4E3E32] whitespace-pre-line">
                    {rev.review_message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Review Form */}
        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="surface-card p-4 sm:p-7 space-y-4 sm:space-y-5">
            <div>
              <h3 className="font-display text-2xl font-medium text-[#39291F]">Leave a Review</h3>
              <p className="mt-1.5 text-xs text-[#6B5748] leading-relaxed">
                Please note: your name and review message will be displayed publicly on this product page immediately after submission.
              </p>
            </div>

            {reviewSuccess && (
              <div role="status" className="flex items-start gap-2.5 rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{reviewSuccess}</span>
              </div>
            )}
            {reviewError && (
              <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
                {reviewError}
              </div>
            )}

            {/* Honeypot */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="review-website-url">Website</label>
              <input
                id="review-website-url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="reviewer-name" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Your Name *
              </label>
              <input
                id="reviewer-name"
                type="text"
                required
                maxLength={80}
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="e.g. Samuel K."
                className="field-input"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-[#39291F] mb-1.5">Rating *</span>
              <StarInput value={rating} onChange={setRating} />
            </div>

            <div>
              <label htmlFor="review-message" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Your Review *
              </label>
              <textarea
                id="review-message"
                required
                rows={4}
                maxLength={1000}
                value={reviewMessage}
                onChange={(e) => setReviewMessage(e.target.value)}
                placeholder="Share what stood out about the wood grain, finish, or craftsmanship…"
                className="field-input resize-y"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Publishing…' : 'Publish Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-14 border-t border-[#E3DACB]">
          <div className="flex items-end justify-between gap-4 mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
              Related Workshop Pieces
            </h2>
            <a
              href="#/products"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/products');
              }}
              className="text-sm font-medium text-[#39291F] hover:text-[#A47750] inline-flex items-center gap-1"
            >
              <span>All pieces</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
            {related.map((item) => (
              <article key={item.id} className="surface-card overflow-hidden flex flex-col group transition-transform duration-200 hover:-translate-y-1 shadow-[0_6px_20px_-14px_rgba(57,41,31,0.22)]">
                <a
                  href={`#/products/${item.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/products/${item.slug}`);
                  }}
                  className="block aspect-square sm:aspect-[4/3] overflow-hidden bg-[#EDE6DA]"
                >
                  <SafeImage
                    src={item.main_image}
                    alt={item.name}
                    fallbackTitle={item.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </a>
                <div className="p-3 sm:p-5 flex-1 flex flex-col min-w-0">
                  <p className="text-[11px] sm:text-xs font-medium text-[#A47750] truncate">{item.category_name}</p>
                  <h3 className="mt-1 sm:mt-1.5 font-display text-[1.1rem] sm:text-2xl font-medium text-[#39291F] leading-tight line-clamp-2">
                    {item.name}
                  </h3>
                  <div className="mt-auto pt-2 sm:pt-3">
                    <a
                      href={`#/products/${item.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/products/${item.slug}`);
                      }}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#39291F] hover:text-[#A47750]"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Ask About This Product Modal */}
      <AskProductModal
        open={askOpen}
        onClose={() => setAskOpen(false)}
        product={product}
        settings={settings}
        contactMethods={contactMethods}
        onCustomOrder={() => onNavigate(`/contact?tab=custom&piece=${encodeURIComponent(product.name)}`)}
      />

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1610]/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full-size photo viewer"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image viewer"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-[#FFFDF8] text-[#39291F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            className="max-w-full max-h-[88vh] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
