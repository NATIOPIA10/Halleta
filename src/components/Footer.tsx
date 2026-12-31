import {Armchair, ArrowUp, Clock, ExternalLink, MapPin} from 'lucide-react';
import type {ContactMethod, WebsiteSettings} from '../types';
import {buildChannelUrl, channelLabel} from '../lib/channels';

interface FooterProps {
  settings: WebsiteSettings;
  contactMethods: ContactMethod[];
  onNavigate: (path: string) => void;
  seamlessTop?: boolean;
}

const EXPLORE_LINKS = [
  {label: 'Home', path: '/'},
  {label: 'Products', path: '/products'},
  {label: 'About', path: '/about'},
  {label: 'Contact', path: '/contact'},
  {label: 'Custom Order', path: '/contact?tab=custom'},
];

export default function Footer({
  settings,
  contactMethods,
  onNavigate,
  seamlessTop = false,
}: FooterProps) {
  const year = new Date().getFullYear();
  const brandName = settings.site_name || 'ሀ.ሌ.ታ';

  const scrollToTop = () => {
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <footer
      className={`w-full bg-[#2E2118] text-[#F5F0E8] border-t border-[#4B382B] ${
        seamlessTop ? 'mt-0' : 'mt-12 sm:mt-16'
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-9 pb-6 sm:pt-11 sm:pb-7">
        {/* Main 4-Column Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-3">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-[#FFFDF8] hover:text-[#E8D5B5] transition-colors"
            >
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={brandName}
                  className="h-9 w-9 rounded-xl object-contain shrink-0 border border-[#C5A46D]/60 bg-[#FFFDF8] p-0.5"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-xl border border-[#C5A46D]/55 bg-[#3B2B20] flex items-center justify-center text-[#D4B481] shrink-0"
                >
                  <Armchair className="w-[18px] h-[18px]" strokeWidth={1.6} />
                </span>
              )}
              <span>{brandName}</span>
            </a>

            <p className="text-[0.86rem] leading-relaxed text-[#D8CBB8] max-w-[38ch]">
              {settings.footer_text ||
                'Handcrafted one-of-a-kind wood and epoxy furniture built to custom order.'}
            </p>

            <p className="text-xs text-[#C5A46D]">
              {settings.hero_slogan || 'Crafted by Nature. Finished with Art.'}
            </p>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C5A46D]">
              Explore
            </h3>
            <ul className="space-y-1.5 text-[0.86rem] text-[#E6DDD0]">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.path}>
                  <a
                    href={`#${link.path}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.path);
                    }}
                    className="inline-flex items-center py-0.5 hover:text-[#FFFDF8] hover:translate-x-0.5 transition-all whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio Location & Hours */}
          <div className="lg:col-span-3 space-y-2.5 min-w-0">
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C5A46D]">
              Studio
            </h3>
            <div className="space-y-2 text-[0.86rem] text-[#DDD1C0]">
              {settings.location_text && (
                <p className="flex items-start gap-2 leading-snug">
                  <MapPin className="w-3.5 h-3.5 text-[#C5A46D] shrink-0 mt-1" strokeWidth={1.7} />
                  <span>{settings.location_text}</span>
                </p>
              )}
              {settings.working_hours && (
                <p className="flex items-start gap-2 leading-snug">
                  <Clock className="w-3.5 h-3.5 text-[#C5A46D] shrink-0 mt-1" strokeWidth={1.7} />
                  <span>{settings.working_hours}</span>
                </p>
              )}
              {settings.map_link && (
                <div className="pt-1">
                  <a
                    href={settings.map_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8D5B5] hover:text-[#FFFDF8] underline underline-offset-4 decoration-[#C5A46D]/60 transition-colors"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Direct Contact Channels */}
          <div className="lg:col-span-3 space-y-2.5 min-w-0">
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#C5A46D]">
              Direct Channels
            </h3>
            {contactMethods.length > 0 ? (
              <ul className="space-y-1.5 text-[0.86rem] text-[#E6DDD0]">
                {contactMethods.map((method) => (
                  <li key={method.id} className="min-w-0">
                    <a
                      href={buildChannelUrl(
                        method,
                        `Hello ${brandName}, I would like to inquire about a custom wood and epoxy piece.`
                      )}
                      target={
                        method.type === 'phone' || method.type === 'email' || method.type === 'sms'
                          ? undefined
                          : '_blank'
                      }
                      rel="noopener noreferrer"
                      className="inline-flex items-baseline gap-1.5 max-w-full py-0.5 hover:text-[#FFFDF8] transition-colors"
                    >
                      <span className="text-[#C5A46D] text-xs font-medium shrink-0">
                        {channelLabel(method.type)}
                      </span>
                      <span aria-hidden="true" className="text-[#6E5646] shrink-0">
                        ·
                      </span>
                      <span className="truncate">{method.value}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.86rem] text-[#DDD1C0]">
                Use our contact page to start a conversation.
              </p>
            )}
          </div>
        </div>

        {/* Bottom Utility Bar */}
        <div className="mt-8 pt-5 border-t border-[#433226] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#C4B49E]">
          <p className="leading-snug">
            © {year} {brandName}
            <span aria-hidden="true" className="mx-2 text-[#6E5646]">·</span>
            <span>All pieces handcrafted to custom order</span>
          </p>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 hover:text-[#FFFDF8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Back to top</span>
            </button>
            <span aria-hidden="true" className="text-[#5C4739]">|</span>
            <a
              href="#/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className="hover:text-[#FFFDF8] underline underline-offset-4 decoration-[#6E5646] transition-colors whitespace-nowrap"
            >
              Admin Dashboard
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
