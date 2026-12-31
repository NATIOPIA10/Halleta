import {useState} from 'react';
import {Armchair, Menu, Search, X} from 'lucide-react';
import type {WebsiteSettings} from '../types';

interface NavbarProps {
  settings: WebsiteSettings;
  currentPath: string;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  {label: 'Home', path: '/'},
  {label: 'Products', path: '/products'},
  {label: 'About', path: '/about'},
  {label: 'Contact', path: '/contact'},
];

export default function Navbar({settings, currentPath, onNavigate}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F5F0E8]/95 backdrop-blur-md border-b border-[#E3DACB]/80">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 h-16 sm:h-[76px] flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Outlined mark + single wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="inline-flex items-center gap-2.5 font-display text-[1.18rem] sm:text-[1.45rem] font-semibold tracking-tight text-[#39291F] whitespace-nowrap min-w-0"
        >
          {settings.logo_url ? (
            <img
              src={settings.logo_url}
              alt={settings.site_name}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-contain shrink-0 border border-[#C5A46D] bg-[#FFFDF8] p-0.5"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-[#A47750]/80 bg-[#FFFDF8] flex items-center justify-center text-[#A47750] shrink-0"
            >
              <Armchair className="w-4 h-4 sm:w-[18px] sm:h-[18px]" strokeWidth={1.7} />
            </span>
          )}
          <span className="truncate">{settings.site_name || 'ሀ.ሌ.ታ'}</span>
        </a>

        {/* Zone 2: Clean single-line text links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-8 text-[0.95rem] font-medium text-[#5A483A]">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                className={`nav-underline whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#39291F]' : 'hover:text-[#39291F]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search icon + Primary CTA (desktop) + Menu trigger (mobile) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('/products')}
            aria-label="Search pieces"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#EDE6DA]/90 border border-[#E3DACB] text-[#39291F] hover:bg-[#E3DACB] transition-colors shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.8} />
          </button>
          <a
            href="#/contact?tab=custom"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/contact?tab=custom');
            }}
            className="hidden sm:inline-flex btn-primary !min-h-[40px] !py-2 !px-5 !text-sm"
          >
            Custom Order
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#EDE6DA]/90 border border-[#E3DACB] text-[#39291F] shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#FFFDF8] border-t border-[#E3DACB] px-4 py-4 space-y-1 shadow-md"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                className={`flex items-center min-h-[44px] px-3.5 rounded-xl text-[0.95rem] font-medium transition-colors ${
                  active ? 'bg-[#EDE6DA] text-[#39291F]' : 'text-[#5A483A] hover:bg-[#F5F0E8]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <div className="pt-2.5">
            <a
              href="#/contact?tab=custom"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/contact?tab=custom');
              }}
              className="btn-primary w-full"
            >
              Custom Order
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
