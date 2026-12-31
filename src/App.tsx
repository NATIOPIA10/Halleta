import {useCallback, useEffect, useState} from 'react';
import type {BootstrapPayload} from './types';
import {apiRequest} from './lib/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminApp from './pages/admin/AdminApp';

function parseHashRoute(): {path: string; query: URLSearchParams} {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const normalized = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return {
    path: normalized === '/' ? '/' : normalized.replace(/\/+$/, ''),
    query: new URLSearchParams(queryPart || ''),
  };
}

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadError, setLoadError] = useState('');
  const [route, setRoute] = useState(() => parseHashRoute());

  const fetchBootstrap = useCallback(async () => {
    try {
      const payload = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setData(payload);
      setLoadError('');
    } catch (err) {
      setLoadError((err as Error).message || 'Could not load workshop data.');
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHashRoute());
      window.scrollTo({top: 0, behavior: 'auto'});
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((target: string) => {
    window.location.hash = target;
  }, []);

  useEffect(() => {
    if (!data) return;
    const siteName = data.settings.site_name;
    const metaDesc = document.querySelector('meta[name="description"]');
    let title = `${siteName} — Handcrafted Wood & Epoxy Furniture`;
    let desc = data.settings.workshop_intro;

    if (route.path === '/products') {
      title = `Products — ${siteName}`;
      desc = 'Browse handcrafted live-edge wood and epoxy resin tables, consoles, boards, and wall art.';
    } else if (route.path === '/about') {
      title = `About — ${siteName}`;
      desc = data.settings.about_story;
    } else if (route.path === '/contact') {
      title = `Contact & Custom Orders — ${siteName}`;
      desc = 'Request a bespoke wood and epoxy piece or connect directly with the workshop.';
    } else if (route.path === '/admin') {
      title = `Admin Dashboard — ${siteName}`;
    }

    if (!route.path.startsWith('/products/')) {
      document.title = title;
      if (metaDesc && desc) metaDesc.setAttribute('content', desc.slice(0, 160));
    }

    const iconHref = data.settings.logo_url || '/favicon.svg?v=2';
    const iconType = data.settings.logo_url
      ? data.settings.logo_url.endsWith('.svg')
        ? 'image/svg+xml'
        : data.settings.logo_url.endsWith('.png')
          ? 'image/png'
          : data.settings.logo_url.endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg'
      : 'image/svg+xml';

    let iconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconEl) {
      iconEl = document.createElement('link');
      iconEl.rel = 'icon';
      document.head.appendChild(iconEl);
    }
    iconEl.type = iconType;
    iconEl.href = iconHref;

    let appleEl = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (!appleEl) {
      appleEl = document.createElement('link');
      appleEl.rel = 'apple-touch-icon';
      document.head.appendChild(appleEl);
    }
    appleEl.href = iconHref;
  }, [data, route.path]);

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F5F0E8] flex items-center justify-center p-6 text-center">
        <div className="surface-card p-8 max-w-md space-y-4">
          <h1 className="font-display text-3xl text-[#39291F]">Unable to Load Workshop</h1>
          <p className="text-sm text-[#5A483A]">{loadError}</p>
          <button type="button" onClick={fetchBootstrap} className="btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F5F0E8] flex items-center justify-center p-6">
        <p className="font-display text-2xl text-[#39291F]">Opening workshop…</p>
      </div>
    );
  }

  // Dedicated admin shell
  if (route.path === '/admin' || route.path.startsWith('/admin/')) {
    return (
      <AdminApp
        settings={data.settings}
        onNavigateHome={() => navigate('/')}
        onRefreshPublic={fetchBootstrap}
      />
    );
  }

  const featuredProducts = data.products.filter((p) => p.is_featured);
  const featuredList = [
    ...featuredProducts,
    ...data.products.filter((p) => !p.is_featured),
  ].slice(0, 4);

  let pageContent;
  if (route.path === '/') {
    pageContent = (
      <HomePage
        settings={data.settings}
        allProducts={data.products}
        featuredProducts={featuredList}
        contactMethods={data.contact_methods}
        onNavigate={navigate}
      />
    );
  } else if (route.path === '/products') {
    pageContent = (
      <ProductsPage
        products={data.products}
        categories={data.categories}
        onNavigate={navigate}
      />
    );
  } else if (route.path.startsWith('/products/')) {
    const slug = decodeURIComponent(route.path.slice('/products/'.length));
    pageContent = (
      <ProductDetailPage
        slug={slug}
        settings={data.settings}
        contactMethods={data.contact_methods}
        onNavigate={navigate}
        onRefreshBootstrap={fetchBootstrap}
      />
    );
  } else if (route.path === '/about') {
    pageContent = <AboutPage settings={data.settings} onNavigate={navigate} />;
  } else if (route.path === '/contact') {
    const tabParam = route.query.get('tab') === 'custom' ? 'custom' : 'contact';
    const pieceParam = route.query.get('piece') || '';
    pageContent = (
      <ContactPage
        settings={data.settings}
        contactMethods={data.contact_methods}
        initialTab={tabParam}
        prefillPiece={pieceParam}
      />
    );
  } else {
    pageContent = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E8] text-[#39291F]">
      <Navbar settings={data.settings} currentPath={route.path} onNavigate={navigate} />
      <main className="flex-1">{pageContent}</main>
      <Footer
        settings={data.settings}
        contactMethods={data.contact_methods}
        onNavigate={navigate}
        seamlessTop={route.path === '/products'}
      />
    </div>
  );
}
