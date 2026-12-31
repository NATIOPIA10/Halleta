import type {WebsiteSettings} from '../types';
import SafeImage from '../components/SafeImage';

interface AboutPageProps {
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
}

export default function AboutPage({settings, onNavigate}: AboutPageProps) {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-8 sm:py-14 lg:py-16 space-y-12 sm:space-y-20">
      {/* Intro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-medium text-[#A47750] mb-1.5 sm:mb-2">About the Workshop</p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#39291F] leading-[1.08]">
            {settings.site_name}
          </h1>
          <p className="mt-4 sm:mt-5 text-[0.95rem] sm:text-[1.02rem] leading-relaxed text-[#4E3E32] whitespace-pre-line">
            {settings.about_story}
          </p>
          <p className="mt-3 sm:mt-4 text-sm sm:text-[0.97rem] leading-relaxed text-[#6B5748]">
            {settings.hero_slogan}
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E3DACB] bg-[#EDE6DA] h-full aspect-[4/3] sm:aspect-auto sm:min-h-[300px]">
            <SafeImage
              src={settings.about_image_main}
              alt="Inside the wood and epoxy workshop"
              loading="eager"
              fallbackTitle="Workshop"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Owner Background & Philosophy */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-8">
        <article className="surface-card p-4 sm:p-10 space-y-2 sm:space-y-4">
          <p className="text-[11px] sm:text-sm font-medium text-[#A47750]">The Maker</p>
          <h2 className="font-display text-xl sm:text-3xl font-medium text-[#39291F]">
            Background &amp; Experience
          </h2>
          <p className="text-[0.875rem] sm:text-[0.98rem] leading-relaxed text-[#5A483A] whitespace-pre-line">
            {settings.owner_background}
          </p>
        </article>

        <article className="surface-card p-4 sm:p-10 space-y-2 sm:space-y-4">
          <p className="text-[11px] sm:text-sm font-medium text-[#A47750]">Philosophy</p>
          <h2 className="font-display text-xl sm:text-3xl font-medium text-[#39291F]">
            Honoring Natural Timber
          </h2>
          <p className="text-[0.875rem] sm:text-[0.98rem] leading-relaxed text-[#5A483A] whitespace-pre-line">
            {settings.philosophy}
          </p>
        </article>
      </section>

      {/* Craftsmanship Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-stretch">
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E3DACB] bg-[#EDE6DA] h-full aspect-[4/3] sm:aspect-auto sm:min-h-[300px]">
            <SafeImage
              src={settings.about_image_secondary || settings.hero_image}
              alt="Detail of finished walnut and amber epoxy craftsmanship"
              fallbackTitle="Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col justify-center lg:pl-4">
          <p className="text-xs sm:text-sm font-medium text-[#A47750] mb-1.5 sm:mb-2">Process</p>
          <h2 className="font-display text-[1.95rem] sm:text-4xl font-medium text-[#39291F] leading-tight">
            Craftsmanship in Every Pour
          </h2>
          <p className="mt-4 sm:mt-5 text-[0.95rem] sm:text-[1rem] leading-relaxed text-[#5A483A] whitespace-pre-line">
            {settings.craftsmanship}
          </p>
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3">
            <a
              href="#/products"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/products');
              }}
              className="btn-primary w-full sm:w-auto"
            >
              Browse Our Pieces
            </a>
            <a
              href="#/contact?tab=custom"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact?tab=custom');
              }}
              className="btn-secondary w-full sm:w-auto"
            >
              Discuss a Custom Order
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
