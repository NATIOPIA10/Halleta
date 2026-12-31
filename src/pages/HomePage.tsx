import {useEffect, useMemo, useState} from 'react';
import {ArrowRight, Droplets, Hammer, Layers, PenTool, Play, ShieldCheck, TreePine} from 'lucide-react';
import type {ContactMethod, Product, WebsiteSettings} from '../types';
import {getVideoButtonLabel, sanitizeVideoUrl} from '../lib/video';
import SafeImage from '../components/SafeImage';
import {buildChannelUrl, channelLabel} from '../lib/channels';

interface HomePageProps {
  settings: WebsiteSettings;
  allProducts: Product[];
  featuredProducts: Product[];
  contactMethods: ContactMethod[];
  onNavigate: (path: string) => void;
}

const ORDER_STEPS = [
  {
    icon: PenTool,
    title: 'Share Your Vision',
    text: 'Dimensions, style & inspiration',
  },
  {
    icon: Layers,
    title: 'Select Timber & Resin',
    text: 'Live-edge grain & epoxy tone',
  },
  {
    icon: ShieldCheck,
    title: 'Crafted & Finished',
    text: 'Hand-sanded, oiled & ready',
  },
];

export default function HomePage({
  settings,
  allProducts,
  featuredProducts,
  contactMethods,
  onNavigate,
}: HomePageProps) {
  const heroSlides = useMemo(() => {
    const seen = new Set<string>();
    const list: {src: string; alt: string; title: string; slug?: string}[] = [];

    for (const p of allProducts) {
      if (p.main_image && !seen.has(p.main_image)) {
        seen.add(p.main_image);
        list.push({
          src: p.main_image,
          alt: `${p.name} — ${p.category_name}`,
          title: p.name,
          slug: p.slug,
        });
      }
    }

    if (list.length === 0 && settings.hero_image) {
      list.push({
        src: settings.hero_image,
        alt: `${settings.site_name} handcrafted wood and epoxy showcase`,
        title: settings.site_name,
      });
    }

    return list;
  }, [allProducts, settings.hero_image, settings.site_name]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    setActiveSlide((prev) => prev % heroSlides.length);
  }, [heroSlides.length]);

  useEffect(() => {
    if (heroSlides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, isPaused, activeSlide]);

  const currentSlide = heroSlides[activeSlide] || heroSlides[0];

  const headlineWords = (settings.hero_headline || 'Where Natural Wood Meets Artistic Design.').trim().split(' ');
  const splitIdx = Math.max(1, headlineWords.length - 2);
  const headlineLead = headlineWords.slice(0, splitIdx).join(' ');
  const headlineAccent = headlineWords.slice(splitIdx).join(' ');

  const craftHighlights = [
    {
      label: 'Solid Timber',
      image: settings.about_image_main || settings.hero_image,
      icon: TreePine,
      target: '/about',
    },
    {
      label: 'Epoxy Pour',
      image: featuredProducts[1]?.main_image || settings.hero_image,
      icon: Droplets,
      target: '/products',
    },
    {
      label: 'Hand Finished',
      image: settings.about_image_secondary || featuredProducts[2]?.main_image || settings.hero_image,
      icon: Hammer,
      target: '/about',
    },
  ];

  const displayFeatured = featuredProducts.slice(0, 4);

  return (
    <div className="w-full space-y-14 sm:space-y-20 lg:space-y-24 pb-8 sm:pb-14">
      {/* Full-Screen Editorial Arch Hero + Floating 3-Step Strip */}
      <section className="relative w-full lg:min-h-[calc(100svh-76px)] lg:flex lg:flex-col lg:justify-between">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-6 sm:pt-8 lg:pt-10 pb-0 flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-14 items-stretch lg:min-h-[clamp(480px,66vh,680px)]">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 relative z-10 flex flex-col justify-center py-1 sm:py-4 lg:py-8">
              <p className="text-xs sm:text-sm font-medium text-[#A47750] mb-2 sm:mb-3.5 tracking-wide">
                {settings.hero_slogan || 'Crafted by Nature. Finished with Art.'}
              </p>
              <h1 className="font-display text-[2.2rem] sm:text-[3.25rem] lg:text-[3.85rem] xl:text-[4.55rem] 2xl:text-[5rem] font-semibold leading-[1.04] tracking-tight text-[#39291F]">
                <span>{headlineLead} </span>
                <span className="text-[#A47750]">{headlineAccent}</span>
              </h1>
              <p className="mt-4 sm:mt-6 text-[0.92rem] sm:text-[1.02rem] lg:text-[1.06rem] leading-relaxed text-[#5A483A] max-w-[46ch]">
                {settings.workshop_intro}
              </p>
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
                <a
                  href="#/products"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/products');
                  }}
                  className="btn-primary !bg-[#875F3D] hover:!bg-[#704E32] w-full sm:w-auto sm:!px-8 sm:!py-3.5"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#/contact?tab=custom"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/contact?tab=custom');
                  }}
                  className="btn-secondary w-full sm:w-auto sm:!px-7 sm:!py-3.5"
                >
                  Request Custom Order
                </a>
              </div>
              {/* Slide indicators + active piece link (matches Pinterest reference) */}
              {heroSlides.length > 1 && (
                <div className="mt-5 sm:mt-7 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2" role="tablist" aria-label="Showcase slides">
                    {heroSlides.map((slide, idx) => {
                      const active = idx === activeSlide;
                      return (
                        <button
                          key={slide.src}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Show ${slide.title}`}
                          onClick={() => setActiveSlide(idx)}
                          className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                            active
                              ? 'w-7 bg-[#875F3D]'
                              : 'w-2 bg-[#D6CAB8] hover:bg-[#B8A48C]'
                          }`}
                        />
                      );
                    })}
                  </div>
                  {currentSlide && (
                    <span aria-hidden="true" className="text-[#C5A46D] text-xs select-none">
                      ·
                    </span>
                  )}
                  {currentSlide?.slug ? (
                    <a
                      href={`#/products/${currentSlide.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/products/${currentSlide.slug}`);
                      }}
                      className="text-xs sm:text-[0.82rem] font-medium text-[#6B5748] hover:text-[#39291F] transition-colors truncate max-w-[260px]"
                    >
                      {currentSlide.title}
                    </a>
                  ) : (
                    <span className="text-xs sm:text-[0.82rem] font-medium text-[#6B5748] truncate max-w-[260px]">
                      {currentSlide?.title}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right Full-Height Sweeping Curved Arch Slideshow */}
            <div
              className="lg:col-span-7 relative flex"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocus={() => setIsPaused(true)}
              onBlur={() => setIsPaused(false)}
            >
              <div className="relative w-full overflow-hidden rounded-tl-[92px] sm:rounded-tl-[160px] lg:rounded-tl-[220px] xl:rounded-tl-[260px] rounded-tr-[20px] rounded-br-[20px] rounded-bl-[20px] border border-[#E3DACB] bg-[#EDE6DA] aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-full shadow-[0_22px_50px_-28px_rgba(57,41,31,0.38)]">
                {heroSlides.map((slide, idx) => {
                  const active = idx === activeSlide;
                  const inner = (
                    <SafeImage
                      src={slide.src}
                      alt={slide.alt}
                      loading="eager"
                      fallbackTitle={slide.title}
                      className={`w-full h-full object-cover transition-transform duration-[2000ms] ease-out ${
                        active ? 'scale-[1.03]' : 'scale-100'
                      }`}
                    />
                  );
                  const slideClasses = `absolute inset-0 w-full h-full transition-opacity duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`;

                  return slide.slug ? (
                    <a
                      key={slide.src}
                      href={`#/products/${slide.slug}`}
                      aria-hidden={!active}
                      tabIndex={active ? 0 : -1}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/products/${slide.slug}`);
                      }}
                      className={slideClasses}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div key={slide.src} aria-hidden={!active} className={slideClasses}>
                      {inner}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Floating Three-Step "How to Order" Strip */}
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 relative z-20 -mt-5 sm:-mt-8 lg:-mt-10 pb-2">
          <div className="w-full rounded-2xl sm:rounded-[22px] bg-[#FFFDF8] border border-[#E3DACB] shadow-[0_18px_44px_-22px_rgba(57,41,31,0.28)] px-3 py-3.5 sm:px-8 sm:py-5 lg:py-6">
            <div className="grid grid-cols-3 divide-x divide-[#ECE4D6]">
              {ORDER_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4 px-2 sm:px-6 text-center sm:text-left"
                  >
                    <span className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#F5F0E8] border border-[#E3DACB] flex items-center justify-center text-[#A47750] shrink-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.65} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-[0.95rem] font-semibold text-[#39291F] leading-tight">
                        {step.title}
                      </p>
                      <p className="hidden sm:block text-xs lg:text-[0.82rem] text-[#6B5748] mt-0.5 leading-snug">
                        {step.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Workshop Pieces — Full-Width 4-Column Row + Centered Hairlines */}
      <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
        <div className="flex items-center justify-center gap-3 sm:gap-6 mb-7 sm:mb-10 lg:mb-12">
          <span aria-hidden="true" className="h-px w-8 sm:w-16 lg:w-24 bg-[#C5A46D]" />
          <h2 className="font-display text-[1.7rem] sm:text-[2.35rem] lg:text-[2.7rem] font-semibold text-[#39291F] text-center leading-tight">
            Featured Workshop Pieces
          </h2>
          <span aria-hidden="true" className="h-px w-8 sm:w-16 lg:w-24 bg-[#C5A46D]" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-7">
          {displayFeatured.map((product) => (
            <article
              key={product.id}
              className="surface-card overflow-hidden flex flex-col group transition-transform duration-200 hover:-translate-y-1 shadow-[0_8px_24px_-16px_rgba(57,41,31,0.22)]"
            >
              <a
                href={`#/products/${product.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/products/${product.slug}`);
                }}
                className="block aspect-square sm:aspect-[4/3] overflow-hidden bg-[#EDE6DA]"
              >
                <SafeImage
                  src={product.main_image}
                  alt={product.name}
                  fallbackTitle={product.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </a>
              <div className="p-2.5 sm:p-4 lg:p-5 flex flex-col flex-1 min-w-0">
                <h3 className="font-display text-[1.02rem] sm:text-[1.25rem] xl:text-[1.38rem] font-semibold leading-snug text-[#39291F] line-clamp-1">
                  {product.name}
                </h3>
                <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-[#A47750] truncate">
                  {product.category_name}
                  {product.wood_type ? ` · ${product.wood_type}` : ''}
                </p>
                <div className="mt-auto pt-2.5 sm:pt-3.5">
                  <div className="pt-2 sm:pt-2.5 border-t border-[#EFE8DC] flex items-center justify-between gap-2">
                    <a
                      href={`#/products/${product.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/products/${product.slug}`);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] sm:text-xs lg:text-[0.82rem] font-medium text-[#39291F] hover:text-[#A47750] transition-colors whitespace-nowrap"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </a>
                    <div className="flex items-center gap-2 shrink-0">
                      {sanitizeVideoUrl(product.video_url) && (
                        <a
                          href={sanitizeVideoUrl(product.video_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${getVideoButtonLabel(product.video_url)} — ${product.name}`}
                          title={getVideoButtonLabel(product.video_url)}
                          className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#875F3D] hover:text-[#39291F] transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span className="hidden sm:inline">Video</span>
                        </a>
                      )}
                      {product.review_count > 0 && (
                        <span className="text-[11px] sm:text-xs text-[#8A7666] tabular-nums shrink-0">
                          {product.average_rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 sm:mt-11 flex justify-center">
          <a
            href="#/products"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/products');
            }}
            className="btn-primary sm:!px-8 sm:!py-3.5"
          >
            <span>View All Pieces</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Dark Rounded Workshop Showcase Banner — Full Width */}
      <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
        <div className="w-full rounded-[22px] sm:rounded-[30px] lg:rounded-[34px] bg-[#39291F] text-[#FFFDF8] p-5 sm:p-8 lg:p-12 xl:p-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-14 items-center shadow-[0_22px_48px_-26px_rgba(42,30,22,0.58)]">
          <div className="lg:col-span-5 space-y-3 sm:space-y-4 lg:space-y-5">
            <p className="text-[11px] sm:text-xs font-medium text-[#C5A46D] tracking-wide">The Studio</p>
            <h2 className="font-display text-[1.8rem] sm:text-[2.45rem] lg:text-[2.85rem] xl:text-[3.1rem] font-medium leading-[1.08] text-[#FFFDF8]">
              One Bench, Unhurried Craftsmanship
            </h2>
            <p className="text-xs sm:text-[0.95rem] lg:text-[1rem] leading-relaxed text-[#DDD1C0] max-w-[48ch]">
              {settings.about_story}
            </p>
            <div className="pt-1 sm:pt-2">
              <a
                href="#/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/about');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#FFFDF8] text-[#39291F] px-5 sm:px-7 py-2.5 sm:py-3 min-h-[42px] text-xs sm:text-sm font-medium hover:bg-[#EDE6DA] transition-colors"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-3 gap-2.5 sm:gap-4 lg:gap-6">
            {craftHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={`#${item.target}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.target);
                  }}
                  className="rounded-2xl sm:rounded-[22px] overflow-hidden bg-[#FFFDF8] text-[#39291F] flex flex-col group transition-transform duration-200 hover:-translate-y-1 shadow-[0_12px_28px_-18px_rgba(0,0,0,0.4)]"
                >
                  <div className="aspect-[4/3] sm:aspect-[4/4.2] overflow-hidden bg-[#EDE6DA]">
                    <SafeImage
                      src={item.image}
                      alt={item.label}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="relative px-1.5 pt-5 pb-3 sm:px-3 sm:pt-7 sm:pb-4 text-center">
                    <span className="absolute -top-4 sm:-top-5 left-1/2 -translate-x-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#533E30] border-2 border-[#FFFDF8] text-[#FFFDF8] flex items-center justify-center shadow-sm">
                      <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.7} />
                    </span>
                    <p className="text-[11px] sm:text-sm font-semibold text-[#39291F] leading-tight">
                      {item.label}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Direct Channels / Custom Order Callout */}
      <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
        <div className="w-full rounded-[20px] sm:rounded-[28px] bg-[#FFFDF8] border border-[#E3DACB] px-5 py-6 sm:px-10 sm:py-10 lg:px-14 lg:py-12 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-[1.55rem] sm:text-3xl lg:text-[2.35rem] font-medium text-[#39291F] leading-tight">
              Have a specific wood slab, resin color, or dimension in mind?
            </h2>
            <p className="mt-2 text-xs sm:text-sm lg:text-[0.98rem] leading-relaxed text-[#5A483A]">
              Every table, console, and wall piece is built strictly to custom order. Reach out directly on your preferred channel.
            </p>
          </div>
          <div className="flex flex-col items-stretch md:items-end gap-3 shrink-0">
            <a
              href="#/contact?tab=custom"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact?tab=custom');
              }}
              className="btn-primary w-full sm:w-auto sm:!px-8 sm:!py-3.5"
            >
              Start a Custom Order
            </a>
            {contactMethods.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-1 text-xs sm:text-[0.82rem] text-[#6B5748]">
                {contactMethods.slice(0, 4).map((method) => (
                  <a
                    key={method.id}
                    href={buildChannelUrl(
                      method,
                      `Hello ${settings.site_name}, I would like to discuss a custom piece.`
                    )}
                    target={method.type === 'phone' || method.type === 'email' || method.type === 'sms' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className="hover:text-[#39291F] underline underline-offset-4 decoration-[#C5A46D] transition-colors py-0.5"
                  >
                    {channelLabel(method.type)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
