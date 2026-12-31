import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import type {Category, Product} from '../types';
import {getVideoButtonLabel, sanitizeVideoUrl} from '../lib/video';
import SafeImage from '../components/SafeImage';

interface ProductsPageProps {
  products: Product[];
  categories: Category[];
  onNavigate: (path: string) => void;
}

const AUTO_ADVANCE_MS = 2000;

function getCircularOffset(index: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - active;
  if (total === 2) {
    return diff;
  }
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export default function ProductsPage({products, categories, onNavigate}: ProductsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = selectedCategory === 'all' || p.category_slug === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.wood_type.toLowerCase().includes(q) ||
        p.epoxy_color.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  useEffect(() => {
    setActiveIndex(0);
  }, [search, selectedCategory]);

  useEffect(() => {
    if (filtered.length > 0 && activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
  }, [filtered.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) =>
      filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
    );
  }, [filtered.length]);

  // Smooth continuous auto-flow matching the museum showcase video
  useEffect(() => {
    if (filtered.length <= 1 || isPaused || userPaused || search.trim().length > 0) return;
    const timer = window.setInterval(goNext, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [filtered.length, isPaused, userPaused, search, activeIndex, goNext]);

  // Keyboard arrow navigation when stage is mounted
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    dragStartX.current = e.clientX;
    dragMoved.current = false;
    setIsPaused(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 10) {
      dragMoved.current = true;
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
    setIsPaused(false);
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSearchOpen(false);
    setActiveIndex(0);
  };

  const activeProduct = filtered[activeIndex] || filtered[0];

  // Compute responsive 3D fanned transform matching the reference video
  const getCardStyle = (offset: number): CSSProperties => {
    const abs = Math.abs(offset);
    if (abs > 2) {
      return {
        opacity: 0,
        transform: `translate3d(${offset < 0 ? '-130%' : '130%'}, 0, -320px) scale(0.55) rotateY(${
          offset < 0 ? '30deg' : '-30deg'
        })`,
        pointerEvents: 'none',
        zIndex: 0,
      };
    }

    if (offset === 0) {
      return {
        opacity: 1,
        transform: 'translate3d(0%, 0px, 0px) scale(1) rotateY(0deg)',
        filter: 'brightness(1)',
        zIndex: 30,
      };
    }

    const dir = offset < 0 ? -1 : 1;
    if (abs === 1) {
      return {
        opacity: 0.94,
        transform: `translate3d(${dir * 72}%, 0px, -110px) scale(0.84) rotateY(${-dir * 20}deg)`,
        filter: 'brightness(0.76)',
        zIndex: 20,
      };
    }

    // abs === 2
    return {
      opacity: 0.72,
      transform: `translate3d(${dir * 124}%, 0px, -210px) scale(0.68) rotateY(${-dir * 28}deg)`,
      filter: 'brightness(0.54)',
      zIndex: 10,
    };
  };

  return (
    <div className="w-full">
      {/* FULL-SCREEN 3D FANNED MUSEUM GALLERY STAGE */}
      <section
        className="relative w-full min-h-[calc(100svh-64px)] sm:min-h-[calc(100svh-76px)] overflow-hidden bg-[#1D1510] text-[#FFFDF8] flex flex-col justify-between select-none"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Dynamic Ambient Blurred Backdrop from Active Piece */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {activeProduct?.main_image && (
            <img
              key={activeProduct.main_image}
              src={activeProduct.main_image}
              alt=""
              className="w-full h-full object-cover scale-125 blur-[48px] opacity-38 transition-all duration-1000 ease-out"
            />
          )}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(57,41,31,0.35)_0%,rgba(22,15,11,0.82)_72%,rgba(16,11,8,0.96)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#160F0B] to-transparent" />
        </div>

        {/* Floating Translucent Pill Nav Bar (Category Filters + Search) */}
        <div className="relative z-40 w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-5 sm:pt-7 flex flex-col items-center gap-3">
          <div className="w-full max-w-4xl rounded-full bg-[#2B2018]/72 backdrop-blur-md border border-[#C5A46D]/30 shadow-[0_14px_38px_-18px_rgba(0,0,0,0.65)] px-2 py-1.5 flex items-center gap-1.5 sm:gap-2">
            {/* Scrollable Category Tabs */}
            <div
              className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 px-1"
              role="tablist"
              aria-label="Filter by category"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`px-3 sm:px-4 py-2 min-h-[38px] rounded-full text-xs sm:text-[0.86rem] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-[#FFFDF8]/16 text-[#FFFDF8] border border-[#D9C4A3]/40'
                    : 'text-[#DDD1C0] hover:text-[#FFFDF8] hover:bg-[#FFFDF8]/8 border border-transparent'
                }`}
              >
                All Pieces ({products.length})
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat.slug;
                const count = products.filter((p) => p.category_slug === cat.slug).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`px-3 sm:px-4 py-2 min-h-[38px] rounded-full text-xs sm:text-[0.86rem] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FFFDF8]/16 text-[#FFFDF8] border border-[#D9C4A3]/40'
                        : 'text-[#DDD1C0] hover:text-[#FFFDF8] hover:bg-[#FFFDF8]/8 border border-transparent'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>

            {/* Search Toggle inside Pill Bar */}
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? 'Close search' : 'Search pieces'}
              aria-expanded={searchOpen}
              className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-[38px] rounded-full text-xs sm:text-[0.86rem] font-medium transition-colors cursor-pointer shrink-0 border ${
                searchOpen || search
                  ? 'bg-[#C5A46D]/25 border-[#C5A46D]/55 text-[#FFFDF8]'
                  : 'border-transparent text-[#E6DDD0] hover:text-[#FFFDF8] hover:bg-[#FFFDF8]/10'
              }`}
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>

          {/* Expandable Search Input */}
          {(searchOpen || search) && (
            <div className="w-full max-w-md relative">
              <label htmlFor="product-search" className="sr-only">
                Search pieces
              </label>
              <Search
                className="w-4 h-4 text-[#C5A46D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="product-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search wood, color, or piece…"
                className="w-full rounded-full bg-[#2B2018]/85 backdrop-blur-md border border-[#C5A46D]/45 text-[#FFFDF8] placeholder:text-[#BFA995] pl-11 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#E2C89C]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#C5A46D] hover:text-[#FFFDF8] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Subtle Page Header */}
          <div className="text-center max-w-2xl px-2 pt-1">
            <p className="text-xs sm:text-sm font-medium tracking-wide text-[#C5A46D]">
              Portfolio Catalog
            </p>
            <h1 className="mt-1 font-display text-[1.85rem] sm:text-[2.4rem] lg:text-[2.75rem] font-medium text-[#FFFDF8] leading-tight">
              Handcrafted Pieces
            </h1>
          </div>
        </div>

        {/* 3D PERSPECTIVE COVERFLOW STAGE */}
        {filtered.length === 0 ? (
          <div className="relative z-20 flex-1 flex items-center justify-center px-4 py-12">
            <div className="rounded-3xl bg-[#2B2018]/80 backdrop-blur-md border border-[#C5A46D]/30 p-7 sm:p-10 text-center max-w-md w-full space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#FFFDF8]">
                No matching pieces found
              </h2>
              <p className="text-xs sm:text-sm text-[#DDD1C0] leading-relaxed">
                Try clearing your search term or switching to another category to browse the full workshop collection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-[#FFFDF8] text-[#39291F] px-6 py-2.5 min-h-[42px] text-sm font-medium hover:bg-[#EDE6DA] transition-colors cursor-pointer"
              >
                Show All Pieces
              </button>
            </div>
          </div>
        ) : (
          <div
            className="relative z-20 flex-1 flex items-center justify-center w-full py-6 sm:py-8 touch-pan-y"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              dragStartX.current = null;
              setIsPaused(false);
            }}
          >
            {/* Left Arrow */}
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous piece"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-[#2B2018]/75 backdrop-blur-md border border-[#C5A46D]/35 text-[#FFFDF8] hover:bg-[#3E2F24] hover:border-[#D9C4A3]/60 transition-colors absolute left-4 lg:left-8 xl:left-12 top-1/2 -translate-y-1/2 z-40 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* Perspective Fan Container */}
            <div
              className="relative w-full h-[390px] sm:h-[460px] lg:h-[520px] xl:h-[560px] flex items-center justify-center"
              style={{perspective: '1300px', transformStyle: 'preserve-3d'}}
            >
              {filtered.map((product, idx) => {
                const offset = getCircularOffset(idx, activeIndex, filtered.length);
                const isCenter = offset === 0;
                const style = getCardStyle(offset);

                return (
                  <article
                    key={product.id}
                    style={{
                      ...style,
                      transition:
                        'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 680ms cubic-bezier(0.22, 1, 0.36, 1), filter 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    onClick={() => {
                      if (dragMoved.current) return;
                      if (isCenter) {
                        onNavigate(`/products/${product.slug}`);
                      } else {
                        setActiveIndex(idx);
                      }
                    }}
                    className={`absolute w-[258px] sm:w-[320px] lg:w-[375px] xl:w-[410px] h-[360px] sm:h-[430px] lg:h-[490px] xl:h-[530px] rounded-[22px] sm:rounded-[26px] overflow-hidden cursor-pointer border bg-[#261B14] shadow-[0_32px_68px_-22px_rgba(0,0,0,0.75)] ${
                      isCenter
                        ? 'border-[#E6D1AE]/55 ring-1 ring-[#C5A46D]/25'
                        : 'border-[#C5A46D]/28 hover:border-[#D9C4A3]/50'
                    }`}
                    aria-label={isCenter ? `View details for ${product.name}` : `Focus ${product.name}`}
                  >
                    <SafeImage
                      src={product.main_image}
                      alt={product.name}
                      loading="eager"
                      fallbackTitle={product.name}
                      className="w-full h-full object-cover pointer-events-none"
                    />

                    {/* Subtle warm top rim sheen + deep contrast scrim */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/94 via-[#1C130D]/42 to-transparent pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#160F0A]/35 to-transparent pointer-events-none"
                    />

                    {/* Card Content */}
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 lg:p-8 flex flex-col items-center text-center">
                      <p className="text-[11px] sm:text-xs font-medium tracking-wide text-[#DCC49C] truncate max-w-full">
                        <span>{product.category_name}</span>
                        {product.wood_type ? (
                          <>
                            <span aria-hidden="true" className="mx-1.5 opacity-60">·</span>
                            <span>{product.wood_type}</span>
                          </>
                        ) : null}
                      </p>

                      <h2
                        className={`mt-1.5 font-display font-medium text-[#FFFDF8] leading-[1.08] transition-all duration-300 ${
                          isCenter
                            ? 'text-[1.65rem] sm:text-[2.1rem] lg:text-[2.4rem]'
                            : 'text-[1.3rem] sm:text-[1.65rem] line-clamp-2'
                        }`}
                      >
                        {product.name}
                      </h2>

                      {isCenter && (
                        <>
                          {product.short_description && (
                            <p className="mt-2.5 text-xs sm:text-[0.86rem] leading-relaxed text-[#E4D8C7]/90 line-clamp-2 max-w-[34ch]">
                              {product.short_description}
                            </p>
                          )}

                          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                            <a
                              href={`#/products/${product.slug}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                onNavigate(`/products/${product.slug}`);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8]/18 backdrop-blur-md border border-[#E6D1AE]/55 text-[#FFFDF8] px-5 py-2 min-h-[40px] text-xs sm:text-sm font-medium hover:bg-[#FFFDF8] hover:text-[#39291F] transition-colors whitespace-nowrap"
                            >
                              <span>View Details</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </a>
                            {sanitizeVideoUrl(product.video_url) && (
                              <a
                                href={sanitizeVideoUrl(product.video_url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`${getVideoButtonLabel(product.video_url)} — ${product.name}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#C5A46D]/26 backdrop-blur-md border border-[#E6D1AE]/55 text-[#FFFDF8] px-4 py-2 min-h-[40px] text-xs sm:text-sm font-medium hover:bg-[#C5A46D] hover:text-[#2A1E16] transition-colors whitespace-nowrap"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{getVideoButtonLabel(product.video_url)}</span>
                              </a>
                            )}
                            {product.review_count > 0 && (
                              <span className="text-xs text-[#DCC49C] tabular-nums">
                                {product.average_rating.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Right Arrow */}
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next piece"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-[#2B2018]/75 backdrop-blur-md border border-[#C5A46D]/35 text-[#FFFDF8] hover:bg-[#3E2F24] hover:border-[#D9C4A3]/60 transition-colors absolute right-4 lg:right-8 xl:right-12 top-1/2 -translate-y-1/2 z-40 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Bottom Controls Strip (Counter, Dots, Play/Pause, Mobile Arrows) */}
        <div className="relative z-30 w-full px-4 sm:px-6 lg:px-10 pb-6 sm:pb-8 flex flex-col items-center gap-3">
          {filtered.length > 1 && (
            <div className="flex items-center gap-3 sm:gap-4 rounded-full bg-[#2B2018]/65 backdrop-blur-md border border-[#C5A46D]/25 px-3.5 py-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous piece"
                className="sm:hidden inline-flex items-center justify-center w-7 h-7 rounded-full text-[#E6DDD0] hover:text-[#FFFDF8] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="Select gallery piece">
                {filtered.map((item, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show ${item.name}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        active ? 'w-6 bg-[#D9B987]' : 'w-1.5 bg-[#FFFDF8]/35 hover:bg-[#FFFDF8]/65'
                      }`}
                    />
                  );
                })}
              </div>

              <span className="text-[11px] sm:text-xs text-[#DCC49C] tabular-nums pl-1">
                {activeIndex + 1} / {filtered.length}
              </span>

              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? 'Resume slideshow' : 'Pause slideshow'}
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#C5A46D]/35 text-[#E6DDD0] hover:text-[#FFFDF8] hover:border-[#D9C4A3] transition-colors cursor-pointer"
              >
                {userPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next piece"
                className="sm:hidden inline-flex items-center justify-center w-7 h-7 rounded-full text-[#E6DDD0] hover:text-[#FFFDF8] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="text-[11px] sm:text-xs text-[#CBBCA8]/85 text-center max-w-2xl leading-relaxed">
            Every work shown here is crafted to order and can be commissioned in your preferred hardwood species, resin pigment, and dimensions.
          </p>
        </div>
      </section>
    </div>
  );
}
