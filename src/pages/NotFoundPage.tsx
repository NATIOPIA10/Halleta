interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export default function NotFoundPage({onNavigate}: NotFoundPageProps) {
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-8 py-16 sm:py-28 text-center">
      <p className="font-display text-6xl sm:text-7xl font-medium text-[#C5A46D] tabular-nums">404</p>
      <h1 className="mt-2 sm:mt-3 font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm sm:text-[0.98rem] text-[#5A483A] leading-relaxed">
        The page you are looking for does not exist or may have moved inside the workshop catalog.
      </p>
      <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <button type="button" onClick={() => onNavigate('/')} className="btn-primary w-full sm:w-auto">
          Return Home
        </button>
        <button type="button" onClick={() => onNavigate('/products')} className="btn-secondary w-full sm:w-auto">
          Browse Pieces
        </button>
      </div>
    </div>
  );
}
