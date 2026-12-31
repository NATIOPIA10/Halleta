import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express, {type NextFunction, type Request, type Response} from 'express';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'workshop.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const IP_HASH_SALT = process.env.IP_HASH_SALT || 'walnut-resin-workshop-salt-v1';

const HERO_IMG = '/src/assets/images/hero_walnut_river_table_1798435959810.jpg';
const COFFEE_IMG = '/src/assets/images/product_ocean_coffee_table_1798435960096.jpg';
const CONSOLE_IMG = '/src/assets/images/product_amber_console_1798435962109.jpg';
const BOARD_IMG = '/src/assets/images/product_charcuterie_board_1798435961400.jpg';
const CLOCK_IMG = '/src/assets/images/product_wall_clock_1798435962000.jpg';
const WORKSHOP_IMG = '/src/assets/images/workshop_artisan_craft_1798435962665.jpg';

interface AdminRecord {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  created_at: string;
}

interface ProductRecord {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  wood_type: string;
  epoxy_color: string;
  materials: string;
  dimensions: string;
  video_url?: string;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

interface ProductImageRecord {
  id: number;
  product_id: number;
  file_path: string;
  is_main: boolean;
  sort_order: number;
}

type InquiryType = 'contact' | 'custom_order';
type InquiryStatus = 'new' | 'contacted' | 'completed' | 'cancelled';

interface InquiryRecord {
  id: number;
  product_id: number | null;
  inquiry_type: InquiryType;
  customer_name: string;
  phone: string;
  email: string;
  subject: string;
  product_type: string;
  wood_type: string;
  epoxy_color: string;
  dimensions: string;
  message: string;
  reference_image: string;
  preferred_channel: string;
  status: InquiryStatus;
  created_at: string;
}

interface ReviewRecord {
  id: number;
  product_id: number;
  customer_name: string;
  rating: number;
  review_message: string;
  is_hidden: boolean;
  ip_hash: string;
  created_at: string;
}

interface ContactMethodRecord {
  id: number;
  type: string;
  value: string;
  is_enabled: boolean;
  is_primary: boolean;
  sort_order: number;
}

interface DatabaseSchema {
  counters: {
    admins: number;
    categories: number;
    products: number;
    product_images: number;
    inquiries: number;
    product_reviews: number;
    contact_methods: number;
  };
  admins: AdminRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  product_images: ProductImageRecord[];
  inquiries: InquiryRecord[];
  product_reviews: ReviewRecord[];
  contact_methods: ContactMethodRecord[];
  website_settings: Record<string, string>;
}

interface SessionEntry {
  adminId: number;
  username: string;
  csrfToken: string;
  createdAt: number;
}

const sessions = new Map<string, SessionEntry>();
const publicCsrfTokens = new Map<string, number>();
const loginAttempts = new Map<string, number[]>();
const reviewAttempts = new Map<string, number[]>();
const inquiryAttempts = new Map<string, number[]>();

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, {recursive: true});
  }
}

function createInitialSeed(): DatabaseSchema {
  const now = new Date().toISOString();
  const earlier = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
  const seedIpHash = hashIp('seed-client');

  return {
    counters: {
      admins: 1,
      categories: 6,
      products: 6,
      product_images: 10,
      inquiries: 3,
      product_reviews: 6,
      contact_methods: 7,
    },
    admins: [],
    categories: [
      {id: 1, name: 'Dining Tables', slug: 'dining-tables', created_at: earlier(60)},
      {id: 2, name: 'Coffee Tables', slug: 'coffee-tables', created_at: earlier(58)},
      {id: 3, name: 'Console Tables', slug: 'console-tables', created_at: earlier(55)},
      {id: 4, name: 'Serving Boards', slug: 'serving-boards', created_at: earlier(50)},
      {id: 5, name: 'Wall Pieces', slug: 'wall-pieces', created_at: earlier(45)},
    ],
    products: [
      {
        id: 1,
        category_id: 1,
        name: 'Smoky Bronze River Dining Table',
        slug: 'smoky-bronze-river-dining-table',
        short_description: 'Bookmatched live-edge walnut slabs joined by a translucent smoky-bronze epoxy channel.',
        description:
          'Hand-selected from a single air-dried walnut tree, this centerpiece dining table preserves the sweeping natural edges of the timber while bridging the center with a crystal-clear smoky-bronze pour. Hand-sanded through 3000 grit and finished with plant-based hardwax oil for a warm, durable matte sheen that invites everyday gathering.',
        wood_type: 'Black Walnut',
        epoxy_color: 'Smoky Bronze',
        materials: 'Kiln-dried walnut, UV-stabilized casting resin, powder-coated steel legs',
        dimensions: '240 × 100 × 76 cm',
        is_featured: true,
        is_published: true,
        created_at: earlier(40),
        updated_at: now,
      },
      {
        id: 2,
        category_id: 2,
        name: 'Slate-Teal Estuary Coffee Table',
        slug: 'slate-teal-estuary-coffee-table',
        short_description: 'Compact live-edge walnut coffee table with a deep translucent slate-teal resin river.',
        description:
          'Inspired by quiet coastal inlets, subtle mineral pigments swirl gently inside a translucent slate-teal channel between warm walnut planks. Supported by slender matte-black steel hairpin legs, the piece anchors bright living spaces without visual heaviness.',
        wood_type: 'Walnut',
        epoxy_color: 'Translucent Slate Teal',
        materials: 'Live-edge walnut, low-VOC epoxy resin, matte black steel',
        dimensions: '115 × 60 × 42 cm',
        is_featured: true,
        is_published: true,
        created_at: earlier(35),
        updated_at: earlier(20),
      },
      {
        id: 3,
        category_id: 3,
        name: 'Amber Seam Hallway Console',
        slug: 'amber-seam-hallway-console',
        short_description: 'Slim architectural console uniting dark walnut grain with warm amber-gold resin inlays.',
        description:
          'Rather than hiding natural checks and knots, this console celebrates them with delicate veins of translucent amber resin that catch morning daylight along entryways and gallery walls. Crisp mortise-and-tenon joinery keeps the silhouette light and timeless.',
        wood_type: 'Aged Dark Walnut',
        epoxy_color: 'Warm Amber Gold',
        materials: 'Solid walnut, clear amber-tinted resin, natural oil finish',
        dimensions: '140 × 34 × 80 cm',
        is_featured: true,
        is_published: true,
        created_at: earlier(28),
        updated_at: earlier(15),
      },
      {
        id: 4,
        category_id: 4,
        name: 'Emerald Edge Serving Board',
        slug: 'emerald-edge-serving-board',
        short_description: 'Generous walnut charcuterie board bordered by swirling emerald and subtle gold resin.',
        description:
          'Cut from tightly figured walnut heartwood and finished with food-safe beeswax and mineral oil along the timber cutting zone. The resin ribbon forms an heirloom frame for cheeses, sourdough, and table gatherings.',
        wood_type: 'Figured Walnut',
        epoxy_color: 'Deep Emerald & Gold',
        materials: 'Solid walnut, FDA-compliant surface resin, beeswax oil blend',
        dimensions: '52 × 26 × 2.5 cm',
        is_featured: false,
        is_published: true,
        created_at: earlier(22),
        updated_at: earlier(10),
      },
      {
        id: 5,
        category_id: 5,
        name: 'Obsidian Burl Wall Clock',
        slug: 'obsidian-burl-wall-clock',
        short_description: 'One-of-a-kind round burl slice filled with matte obsidian and brushed gold resin.',
        description:
          'A sculptural timepiece crafted from richly knotted hardwood burl. Natural voids are cast in velvety matte black resin streaked with soft brushed gold pigment, paired with silent sweeping brass hands and inlaid hour pins.',
        wood_type: 'Hardwood Burl',
        epoxy_color: 'Matte Obsidian & Brushed Gold',
        materials: 'Stabilized burl slab, matte epoxy resin, silent brass movement',
        dimensions: '48 cm diameter × 3.2 cm',
        is_featured: false,
        is_published: true,
        created_at: earlier(14),
        updated_at: earlier(5),
      },
    ],
    product_images: [
      {id: 1, product_id: 1, file_path: HERO_IMG, is_main: true, sort_order: 0},
      {id: 2, product_id: 1, file_path: WORKSHOP_IMG, is_main: false, sort_order: 1},
      {id: 3, product_id: 2, file_path: COFFEE_IMG, is_main: true, sort_order: 0},
      {id: 4, product_id: 2, file_path: HERO_IMG, is_main: false, sort_order: 1},
      {id: 5, product_id: 3, file_path: CONSOLE_IMG, is_main: true, sort_order: 0},
      {id: 6, product_id: 3, file_path: WORKSHOP_IMG, is_main: false, sort_order: 1},
      {id: 7, product_id: 4, file_path: BOARD_IMG, is_main: true, sort_order: 0},
      {id: 8, product_id: 5, file_path: CLOCK_IMG, is_main: true, sort_order: 0},
    ],
    inquiries: [
      {
        id: 1,
        product_id: 1,
        inquiry_type: 'custom_order',
        customer_name: 'Hanna Bekele',
        phone: '+251911458210',
        email: 'hanna.b@example.com',
        subject: 'Custom 8-seater dining table',
        product_type: 'Dining Table',
        wood_type: 'Dark Walnut',
        epoxy_color: 'Clear Smoky Bronze',
        dimensions: '260 × 105 × 76 cm',
        message: 'We loved the Smoky Bronze River Dining Table and would like a slightly longer version for our sunlit dining room with matte black sled legs.',
        reference_image: '',
        preferred_channel: 'whatsapp',
        status: 'new',
        created_at: earlier(3),
      },
      {
        id: 2,
        product_id: 2,
        inquiry_type: 'contact',
        customer_name: 'Daniel Girma',
        phone: '+251922114409',
        email: 'daniel.g@example.com',
        subject: 'Care instructions & timber options',
        product_type: '',
        wood_type: '',
        epoxy_color: '',
        dimensions: '',
        message: 'Hello, could we visit the workshop this Saturday to compare walnut and olive wood slabs in person?',
        reference_image: '',
        preferred_channel: 'phone',
        status: 'contacted',
        created_at: earlier(6),
      },
    ],
    product_reviews: [
      {
        id: 1,
        product_id: 1,
        customer_name: 'Martha T.',
        rating: 5,
        review_message: 'The finish feels like silk and the smoky bronze pour catches the afternoon light beautifully. Everyone who visits asks where it was crafted.',
        is_hidden: false,
        ip_hash: seedIpHash,
        created_at: earlier(18),
      },
      {
        id: 2,
        product_id: 1,
        customer_name: 'Samuel K.',
        rating: 5,
        review_message: 'Thoughtful communication from slab selection to final waxing. Solid, heavy, heirloom quality workmanship.',
        is_hidden: false,
        ip_hash: seedIpHash,
        created_at: earlier(11),
      },
      {
        id: 3,
        product_id: 2,
        customer_name: 'Rahel A.',
        rating: 5,
        review_message: 'The slate-teal river tone is calm and sophisticated in person. Fits our linen sofa and oak floor perfectly.',
        is_hidden: false,
        ip_hash: seedIpHash,
        created_at: earlier(9),
      },
      {
        id: 4,
        product_id: 3,
        customer_name: 'Yonas M.',
        rating: 4,
        review_message: 'Minimal proportions and stunning grain continuity along the top edge. The amber resin vein looks subtle and warm.',
        is_hidden: false,
        ip_hash: seedIpHash,
        created_at: earlier(7),
      },
      {
        id: 5,
        product_id: 4,
        customer_name: 'Liya D.',
        rating: 5,
        review_message: 'Purchased as a housewarming gift and immediately wished we kept one for our own kitchen counter.',
        is_hidden: false,
        ip_hash: seedIpHash,
        created_at: earlier(5),
      },
    ],
    contact_methods: [
      {id: 1, type: 'whatsapp', value: '+251911234567', is_enabled: true, is_primary: true, sort_order: 1},
      {id: 2, type: 'phone', value: '+251911234567', is_enabled: true, is_primary: false, sort_order: 2},
      {id: 3, type: 'email', value: 'studio@walnutandresin.com', is_enabled: true, is_primary: false, sort_order: 3},
      {id: 4, type: 'telegram', value: 'https://t.me/walnutandresin', is_enabled: true, is_primary: false, sort_order: 4},
      {id: 5, type: 'instagram', value: 'https://instagram.com/walnutandresin', is_enabled: true, is_primary: false, sort_order: 5},
      {id: 6, type: 'facebook', value: 'https://facebook.com/walnutandresin', is_enabled: false, is_primary: false, sort_order: 6},
    ],
    website_settings: {
      site_name: 'ሀ.ሌ.ታ',
      logo_url: '',
      hero_image: HERO_IMG,
      hero_headline: 'Where Natural Wood Meets Artistic Design.',
      hero_slogan: 'Crafted by Nature. Finished with Art.',
      workshop_intro:
        'A one-person woodworking studio dedicated to turning character-rich timber slabs and subtle mineral-tinted epoxy resin into heirloom furniture built around your space.',
      about_story:
        'Founded with a quiet respect for fallen and sustainably sourced hardwood, ሀ.ሌ.ታ crafts one custom commission at a time. Every board is dried, flattened, joined, and poured by hand — never rushed through an assembly line.',
      owner_background:
        'Halleta Kibrom began working with reclaimed walnut and native hardwoods out of a single sunlit garage bench. Over years of refining hand-plane joinery and crystal-clear deep-pour resin techniques, the workshop grew into a bespoke portfolio serving homeowners, architects, and hospitality spaces.',
      philosophy:
        'We believe natural imperfections — sweeping live edges, mineral streaks, and organic voids — are the signature of authentic wood. Resin is never meant to overpower the grain, only to frame and preserve its story for generations.',
      craftsmanship:
        'Each commission moves patiently through moisture stabilization, bookmatched layout review, multi-stage deep pouring inside a dust-controlled chamber, progressive wet sanding to 3000 grit, and hand-rubbed natural hardwax oil.',
      about_image_main: WORKSHOP_IMG,
      about_image_secondary: CONSOLE_IMG,
      footer_text: 'Handcrafted one-of-a-kind wood and epoxy furniture built to custom order.',
      location_text: 'Bole Sub-City, Addis Ababa — Studio Visits by Appointment',
      map_link: 'https://maps.google.com/?q=Addis+Ababa',
      working_hours: 'Mon – Sat · 9:00 AM – 6:00 PM',
    },
  };
}

function loadDb(): DatabaseSchema {
  ensureDirs();
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createInitialSeed();
    saveDb(seed);
    return seed;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

function saveDb(db: DatabaseSchema): void {
  ensureDirs();
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(`${IP_HASH_SALT}:${ip}`).digest('hex');
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

function checkRateLimit(store: Map<string, number[]>, key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (store.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= max) {
    store.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  store.set(key, timestamps);
  return true;
}

function detectImageType(buf: Buffer): {ext: string; mime: string} | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return {ext: '.jpg', mime: 'image/jpeg'};
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return {ext: '.png', mime: 'image/png'};
  }
  // WebP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return {ext: '.webp', mime: 'image/webp'};
  }
  return null;
}

function saveBase64Image(dataUrl: string): {filePath: string} | {error: string} {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return {error: 'Invalid image format. Upload a JPG, PNG, or WebP file.'};
  }
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    return {error: 'Corrupted image upload.'};
  }
  const base64Data = dataUrl.slice(commaIdx + 1);
  let buf: Buffer;
  try {
    buf = Buffer.from(base64Data, 'base64');
  } catch {
    return {error: 'Unable to decode uploaded image.'};
  }
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    return {error: 'Image size must be under 5 MB.'};
  }
  const detected = detectImageType(buf);
  if (!detected) {
    return {error: 'Only valid JPG, PNG, or WebP images are permitted.'};
  }
  ensureDirs();
  const filename = `${crypto.randomBytes(16).toString('hex')}${detected.ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, buf);
  return {filePath: `/uploads/${filename}`};
}

function removeUploadedFileIfOwned(filePath: string): void {
  if (!filePath || !filePath.startsWith('/uploads/')) return;
  const filename = path.basename(filePath);
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) return;
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function enrichProduct(db: DatabaseSchema, product: ProductRecord) {
  const category = db.categories.find((c) => c.id === product.category_id);
  const images = db.product_images
    .filter((img) => img.product_id === product.id)
    .sort((a, b) => {
      if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
      return a.sort_order - b.sort_order || a.id - b.id;
    });
  const visibleReviews = db.product_reviews.filter(
    (r) => r.product_id === product.id && !r.is_hidden
  );
  const reviewCount = visibleReviews.length;
  const avgRating =
    reviewCount > 0
      ? Number((visibleReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
      : 0;
  return {
    ...product,
    video_url: product.video_url || '',
    category_name: category?.name || 'Uncategorized',
    category_slug: category?.slug || 'uncategorized',
    images,
    main_image: images[0]?.file_path || '',
    review_count: reviewCount,
    average_rating: avgRating,
  };
}

function cleanHttpUrl(raw: unknown, maxLen = 500): {url: string; error?: string} {
  if (raw === undefined || raw === null) return {url: ''};
  if (typeof raw !== 'string') return {url: '', error: 'Video URL must be a valid link.'};
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed) return {url: ''};
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {url: '', error: 'Video URL must start with https:// or http://.'};
    }
    return {url: parsed.toString()};
  } catch {
    return {url: '', error: 'Please enter a valid video URL starting with https://.'};
  }
}

function getSessionFromReq(req: Request): {sid: string; session: SessionEntry} | null {
  const cookies = parseCookies(req.headers.cookie);
  let sid = cookies.workshop_sid;
  if (!sid) {
    const auth = req.headers.authorization;
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      sid = auth.slice(7).trim();
    }
  }
  if (!sid) return null;
  const session = sessions.get(sid);
  if (!session) return null;
  return {sid, session};
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  return /^(https?:\/\/|\/uploads\/|\/src\/assets\/)/i.test(url);
}

async function startServer() {
  ensureDirs();
  loadDb();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '10mb'}));

  // Security headers for uploaded files — blocks script execution inside /uploads
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).send('Not found');
      return;
    }
    const fullPath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(fullPath);
  });

  // CSRF endpoint
  app.get('/api/csrf', (_req: Request, res: Response) => {
    const token = crypto.randomBytes(24).toString('hex');
    publicCsrfTokens.set(token, Date.now());
    // prune old tokens (> 6 hours)
    const cutoff = Date.now() - 6 * 3600 * 1000;
    for (const [k, t] of publicCsrfTokens.entries()) {
      if (t < cutoff) publicCsrfTokens.delete(k);
    }
    res.setHeader('Set-Cookie', `workshop_csrf=${token}; Path=/; SameSite=Lax`);
    res.json({csrfToken: token});
  });

  function requirePublicCsrf(req: Request, res: Response, next: NextFunction): void {
    const headerToken = String(req.headers['x-csrf-token'] || '');
    const cookies = parseCookies(req.headers.cookie);
    const valid =
      Boolean(headerToken) &&
      (publicCsrfTokens.has(headerToken) || (cookies.workshop_csrf && cookies.workshop_csrf === headerToken));
    if (!valid) {
      res.status(403).json({error: 'Security verification failed. Please refresh the page and try again.'});
      return;
    }
    next();
  }

  function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
    const auth = getSessionFromReq(req);
    if (!auth) {
      res.status(401).json({error: 'Authentication required. Please sign in.'});
      return;
    }
    if (req.method !== 'GET') {
      const headerCsrf = String(req.headers['x-csrf-token'] || '');
      if (!headerCsrf || headerCsrf !== auth.session.csrfToken) {
        res.status(403).json({error: 'Invalid security token. Please reload the dashboard.'});
        return;
      }
    }
    next();
  }

  // ===== PUBLIC API =====
  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const db = loadDb();
    const publishedProducts = db.products
      .filter((p) => p.is_published)
      .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.id - a.id)
      .map((p) => enrichProduct(db, p));

    const enabledContacts = db.contact_methods
      .filter((c) => c.is_enabled && c.value.trim())
      .sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.sort_order - b.sort_order;
      });

    const categories = db.categories.map((cat) => ({
      ...cat,
      product_count: db.products.filter((p) => p.category_id === cat.id && p.is_published).length,
    }));

    res.json({
      settings: db.website_settings,
      contact_methods: enabledContacts,
      categories,
      products: publishedProducts,
      has_admin: db.admins.length > 0,
    });
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const db = loadDb();
    const q = cleanText(req.query.q, 100).toLowerCase();
    const categorySlug = cleanText(req.query.category, 100).toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit || 9) || 9));

    let items = db.products.filter((p) => p.is_published).map((p) => enrichProduct(db, p));
    if (categorySlug && categorySlug !== 'all') {
      items = items.filter((p) => p.category_slug === categorySlug);
    }
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          p.wood_type.toLowerCase().includes(q) ||
          p.epoxy_color.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.id - a.id);

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const paged = items.slice((safePage - 1) * limit, safePage * limit);

    res.json({items: paged, total, page: safePage, totalPages});
  });

  app.get('/api/products/:slug', (req: Request, res: Response) => {
    const db = loadDb();
    const slug = String(req.params.slug || '');
    const product = db.products.find((p) => p.slug === slug && p.is_published);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const enriched = enrichProduct(db, product);
    const reviews = db.product_reviews
      .filter((r) => r.product_id === product.id && !r.is_hidden)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ip_hash: _hiddenIp, ...rest}) => rest);

    const related = db.products
      .filter((p) => p.is_published && p.id !== product.id && p.category_id === product.category_id)
      .slice(0, 3)
      .map((p) => enrichProduct(db, p));

    if (related.length < 3) {
      const extras = db.products
        .filter((p) => p.is_published && p.id !== product.id && !related.some((r) => r.id === p.id))
        .slice(0, 3 - related.length)
        .map((p) => enrichProduct(db, p));
      related.push(...extras);
    }

    res.json({product: enriched, reviews, related});
  });

  app.post('/api/products/:id/reviews', requirePublicCsrf, (req: Request, res: Response) => {
    const body = req.body || {};
    // Honeypot spam protection
    if (body.website_url && String(body.website_url).trim().length > 0) {
      res.status(201).json({ok: true});
      return;
    }
    const ipHash = hashIp(getClientIp(req));
    if (!checkRateLimit(reviewAttempts, ipHash, 5, 10 * 60 * 1000)) {
      res.status(429).json({error: 'Too many reviews submitted recently. Please wait a few minutes and try again.'});
      return;
    }

    const productId = Number(req.params.id);
    const customerName = cleanText(body.customer_name, 80);
    const rating = Number(body.rating);
    const reviewMessage = cleanText(body.review_message, 1000);

    if (!customerName || customerName.length < 2) {
      res.status(400).json({error: 'Please enter your name (at least 2 characters).'});
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({error: 'Please select a star rating from 1 to 5.'});
      return;
    }
    if (!reviewMessage || reviewMessage.length < 10) {
      res.status(400).json({error: 'Please write a short review message (at least 10 characters).'});
      return;
    }

    const db = loadDb();
    const product = db.products.find((p) => p.id === productId && p.is_published);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }

    const newReview: ReviewRecord = {
      id: db.counters.product_reviews++,
      product_id: productId,
      customer_name: customerName,
      rating,
      review_message: reviewMessage,
      is_hidden: false,
      ip_hash: ipHash,
      created_at: new Date().toISOString(),
    };
    db.product_reviews.push(newReview);
    saveDb(db);

    const visibleReviews = db.product_reviews.filter((r) => r.product_id === productId && !r.is_hidden);
    const avgRating = Number(
      (visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length).toFixed(1)
    );
    const {ip_hash: _hidden, ...publicReview} = newReview;
    res.status(201).json({
      review: publicReview,
      average_rating: avgRating,
      review_count: visibleReviews.length,
    });
  });

  app.post('/api/inquiries', requirePublicCsrf, (req: Request, res: Response) => {
    const body = req.body || {};
    // Honeypot spam protection
    if (body.website_url && String(body.website_url).trim().length > 0) {
      res.status(201).json({ok: true, inquiry: {id: 0}});
      return;
    }

    const ipHash = hashIp(getClientIp(req));
    if (!checkRateLimit(inquiryAttempts, ipHash, 6, 10 * 60 * 1000)) {
      res.status(429).json({error: 'Too many submissions received. Please try again in a few minutes.'});
      return;
    }

    const inquiryType: InquiryType = body.inquiry_type === 'custom_order' ? 'custom_order' : 'contact';
    const customerName = cleanText(body.customer_name, 120);
    const phone = cleanText(body.phone, 60);
    const email = cleanText(body.email, 160);
    const subject = cleanText(body.subject, 180);
    const productType = cleanText(body.product_type, 120);
    const woodType = cleanText(body.wood_type, 120);
    const epoxyColor = cleanText(body.epoxy_color, 120);
    const dimensions = cleanText(body.dimensions, 120);
    const message = cleanText(body.message, 2500);
    const preferredChannel = cleanText(body.preferred_channel, 40) || 'whatsapp';
    const productId = body.product_id ? Number(body.product_id) : null;

    if (!customerName || customerName.length < 2) {
      res.status(400).json({error: 'Please enter your full name.'});
      return;
    }
    if (inquiryType === 'custom_order' && !phone) {
      res.status(400).json({error: 'Please provide a phone number so we can discuss your custom order.'});
      return;
    }
    if (inquiryType === 'custom_order' && !productType) {
      res.status(400).json({error: 'Please specify the type of piece you would like made.'});
      return;
    }
    if (inquiryType === 'custom_order' && !dimensions) {
      res.status(400).json({error: 'Please enter approximate dimensions.'});
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (!message || message.length < 10) {
      res.status(400).json({error: 'Please enter a message (at least 10 characters).'});
      return;
    }

    let referenceImagePath = '';
    if (body.reference_image_data && typeof body.reference_image_data === 'string') {
      const uploaded = saveBase64Image(body.reference_image_data);
      if ('error' in uploaded) {
        res.status(400).json({error: uploaded.error});
        return;
      }
      referenceImagePath = uploaded.filePath;
    }

    const db = loadDb();
    const validProductId =
      productId && db.products.some((p) => p.id === productId) ? productId : null;

    const record: InquiryRecord = {
      id: db.counters.inquiries++,
      product_id: validProductId,
      inquiry_type: inquiryType,
      customer_name: customerName,
      phone,
      email,
      subject: subject || (inquiryType === 'custom_order' ? `Custom ${productType}` : 'General Inquiry'),
      product_type: productType,
      wood_type: woodType,
      epoxy_color: epoxyColor,
      dimensions,
      message,
      reference_image: referenceImagePath,
      preferred_channel: preferredChannel,
      status: 'new',
      created_at: new Date().toISOString(),
    };

    db.inquiries.push(record);
    saveDb(db);

    res.status(201).json({inquiry: record});
  });

  // ===== ADMIN AUTH =====
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const db = loadDb();
    const auth = getSessionFromReq(req);
    if (!auth) {
      res.json({
        has_admin: db.admins.length > 0,
        authenticated: false,
      });
      return;
    }
    res.json({
      has_admin: db.admins.length > 0,
      authenticated: true,
      admin: {id: auth.session.adminId, username: auth.session.username},
      csrfToken: auth.session.csrfToken,
    });
  });

  // One-time setup script endpoint — refuses to run again once an admin exists
  app.post('/api/admin/setup', requirePublicCsrf, (req: Request, res: Response) => {
    const db = loadDb();
    if (db.admins.length > 0) {
      res.status(403).json({error: 'Initial admin setup has already been completed and is permanently disabled.'});
      return;
    }
    const body = req.body || {};
    const username = cleanText(body.username, 60);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({error: 'Username must be 3–40 characters using letters, numbers, dots, underscores, or hyphens.'});
      return;
    }
    if (password.length < 8) {
      res.status(400).json({error: 'Password must be at least 8 characters long.'});
      return;
    }

    const admin: AdminRecord = {
      id: db.counters.admins++,
      username,
      password_hash: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    db.admins.push(admin);
    saveDb(db);

    const sid = crypto.randomBytes(32).toString('hex');
    const csrfToken = crypto.randomBytes(24).toString('hex');
    sessions.set(sid, {adminId: admin.id, username: admin.username, csrfToken, createdAt: Date.now()});
    res.setHeader('Set-Cookie', `workshop_sid=${sid}; Path=/; HttpOnly; SameSite=Lax`);
    res.status(201).json({
      admin: {id: admin.id, username: admin.username},
      csrfToken,
      sessionToken: sid,
    });
  });

  app.post('/api/admin/login', requirePublicCsrf, (req: Request, res: Response) => {
    const ipHash = hashIp(getClientIp(req));
    const now = Date.now();
    const recentFailures = (loginAttempts.get(ipHash) || []).filter((t) => now - t < 15 * 60 * 1000);
    if (recentFailures.length >= 5) {
      res.status(429).json({error: 'Too many failed login attempts. Please wait 15 minutes before trying again.'});
      return;
    }

    const body = req.body || {};
    const username = cleanText(body.username, 60);
    const password = typeof body.password === 'string' ? body.password : '';
    const db = loadDb();
    const admin = db.admins.find((a) => a.username.toLowerCase() === username.toLowerCase());

    if (!admin || !verifyPassword(password, admin.password_hash)) {
      recentFailures.push(now);
      loginAttempts.set(ipHash, recentFailures);
      res.status(401).json({error: 'Invalid username or password.'});
      return;
    }

    loginAttempts.delete(ipHash);
    // Regenerate session ID on login
    const prev = getSessionFromReq(req);
    if (prev) sessions.delete(prev.sid);

    const sid = crypto.randomBytes(32).toString('hex');
    const csrfToken = crypto.randomBytes(24).toString('hex');
    sessions.set(sid, {adminId: admin.id, username: admin.username, csrfToken, createdAt: Date.now()});
    res.setHeader('Set-Cookie', `workshop_sid=${sid}; Path=/; HttpOnly; SameSite=Lax`);
    res.json({
      admin: {id: admin.id, username: admin.username},
      csrfToken,
      sessionToken: sid,
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const prev = getSessionFromReq(req);
    if (prev) sessions.delete(prev.sid);
    res.setHeader('Set-Cookie', 'workshop_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ok: true});
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: Request, res: Response) => {
    const auth = getSessionFromReq(req)!;
    const body = req.body || {};
    const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
    const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
    if (newPassword.length < 8) {
      res.status(400).json({error: 'New password must be at least 8 characters long.'});
      return;
    }
    const db = loadDb();
    const admin = db.admins.find((a) => a.id === auth.session.adminId);
    if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
      res.status(400).json({error: 'Current password is incorrect.'});
      return;
    }
    admin.password_hash = hashPassword(newPassword);
    saveDb(db);
    res.json({ok: true});
  });

  // ===== ADMIN OVERVIEW =====
  app.get('/api/admin/overview', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const visibleReviews = db.product_reviews.filter((r) => !r.is_hidden);
    const avgRating =
      visibleReviews.length > 0
        ? Number((visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length).toFixed(1))
        : 0;
    const recentProducts = [...db.products]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((p) => enrichProduct(db, p));

    res.json({
      stats: {
        products_total: db.products.length,
        products_published: db.products.filter((p) => p.is_published).length,
        categories_total: db.categories.length,
        featured_total: db.products.filter((p) => p.is_featured).length,
        inquiries_total: db.inquiries.length,
        inquiries_new: db.inquiries.filter((i) => i.status === 'new').length,
        reviews_total: db.product_reviews.length,
        reviews_visible: visibleReviews.length,
        average_rating: avgRating,
      },
      recent_products: recentProducts,
      recent_inquiries: [...db.inquiries]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 5),
    });
  });

  // ===== ADMIN UPLOAD =====
  app.post('/api/admin/upload', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body || {};
    const uploaded = saveBase64Image(body.image_data);
    if ('error' in uploaded) {
      res.status(400).json({error: uploaded.error});
      return;
    }
    res.status(201).json({file_path: uploaded.filePath});
  });

  // ===== ADMIN CATEGORIES =====
  app.get('/api/admin/categories', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const categories = db.categories.map((cat) => ({
      ...cat,
      product_count: db.products.filter((p) => p.category_id === cat.id).length,
    }));
    res.json({categories});
  });

  app.post('/api/admin/categories', requireAdminAuth, (req: Request, res: Response) => {
    const name = cleanText(req.body?.name, 100);
    if (!name || name.length < 2) {
      res.status(400).json({error: 'Category name must be at least 2 characters.'});
      return;
    }
    const db = loadDb();
    const slug = slugify(name);
    if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase() || c.slug === slug)) {
      res.status(409).json({error: 'A category with that name already exists.'});
      return;
    }
    const cat: CategoryRecord = {
      id: db.counters.categories++,
      name,
      slug,
      created_at: new Date().toISOString(),
    };
    db.categories.push(cat);
    saveDb(db);
    res.status(201).json({category: {...cat, product_count: 0}});
  });

  app.put('/api/admin/categories/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const name = cleanText(req.body?.name, 100);
    if (!name || name.length < 2) {
      res.status(400).json({error: 'Category name must be at least 2 characters.'});
      return;
    }
    const db = loadDb();
    const cat = db.categories.find((c) => c.id === id);
    if (!cat) {
      res.status(404).json({error: 'Category not found.'});
      return;
    }
    const slug = slugify(name);
    if (db.categories.some((c) => c.id !== id && (c.name.toLowerCase() === name.toLowerCase() || c.slug === slug))) {
      res.status(409).json({error: 'Another category with that name already exists.'});
      return;
    }
    cat.name = name;
    cat.slug = slug;
    saveDb(db);
    res.json({category: {...cat, product_count: db.products.filter((p) => p.category_id === id).length}});
  });

  app.delete('/api/admin/categories/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const catIdx = db.categories.findIndex((c) => c.id === id);
    if (catIdx === -1) {
      res.status(404).json({error: 'Category not found.'});
      return;
    }
    const usedCount = db.products.filter((p) => p.category_id === id).length;
    if (usedCount > 0) {
      res.status(409).json({
        error: `Cannot delete this category because ${usedCount} product${usedCount === 1 ? ' is' : 's are'} assigned to it. Reassign or delete those products first.`,
      });
      return;
    }
    db.categories.splice(catIdx, 1);
    saveDb(db);
    res.json({ok: true});
  });

  // ===== ADMIN PRODUCTS =====
  app.get('/api/admin/products', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const products = db.products
      .sort((a, b) => b.id - a.id)
      .map((p) => enrichProduct(db, p));
    res.json({products});
  });

  app.post('/api/admin/products', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body || {};
    const name = cleanText(body.name, 160);
    const categoryId = Number(body.category_id);
    const shortDesc = cleanText(body.short_description, 280);
    const description = cleanText(body.description, 4000);
    if (!name || !shortDesc || !description) {
      res.status(400).json({error: 'Name, short description, and full description are required.'});
      return;
    }
    const db = loadDb();
    if (!db.categories.some((c) => c.id === categoryId)) {
      res.status(400).json({error: 'Please select a valid category.'});
      return;
    }
    let slug = slugify(name);
    let suffix = 2;
    while (db.products.some((p) => p.slug === slug)) {
      slug = `${slugify(name)}-${suffix++}`;
    }
    const videoCheck = cleanHttpUrl(body.video_url);
    if (videoCheck.error) {
      res.status(400).json({error: videoCheck.error});
      return;
    }
    const now = new Date().toISOString();
    const product: ProductRecord = {
      id: db.counters.products++,
      category_id: categoryId,
      name,
      slug,
      short_description: shortDesc,
      description,
      wood_type: cleanText(body.wood_type, 120),
      epoxy_color: cleanText(body.epoxy_color, 120),
      materials: cleanText(body.materials, 240),
      dimensions: cleanText(body.dimensions, 120),
      video_url: videoCheck.url,
      is_featured: Boolean(body.is_featured),
      is_published: body.is_published !== undefined ? Boolean(body.is_published) : true,
      created_at: now,
      updated_at: now,
    };
    db.products.push(product);

    // Optional initial images (array of base64 data URLs)
    if (Array.isArray(body.new_images)) {
      body.new_images.slice(0, 8).forEach((dataUrl: unknown, idx: number) => {
        if (typeof dataUrl === 'string') {
          const uploaded = saveBase64Image(dataUrl);
          if ('filePath' in uploaded) {
            db.product_images.push({
              id: db.counters.product_images++,
              product_id: product.id,
              file_path: uploaded.filePath,
              is_main: idx === 0,
              sort_order: idx,
            });
          }
        }
      });
    }

    saveDb(db);
    res.status(201).json({product: enrichProduct(db, product)});
  });

  app.put('/api/admin/products/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const body = req.body || {};
    const db = loadDb();
    const product = db.products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }

    if (body.name !== undefined) {
      const name = cleanText(body.name, 160);
      if (!name) {
        res.status(400).json({error: 'Product name cannot be empty.'});
        return;
      }
      product.name = name;
    }
    if (body.category_id !== undefined) {
      const cid = Number(body.category_id);
      if (!db.categories.some((c) => c.id === cid)) {
        res.status(400).json({error: 'Invalid category.'});
        return;
      }
      product.category_id = cid;
    }
    if (body.short_description !== undefined) product.short_description = cleanText(body.short_description, 280);
    if (body.description !== undefined) product.description = cleanText(body.description, 4000);
    if (body.wood_type !== undefined) product.wood_type = cleanText(body.wood_type, 120);
    if (body.epoxy_color !== undefined) product.epoxy_color = cleanText(body.epoxy_color, 120);
    if (body.materials !== undefined) product.materials = cleanText(body.materials, 240);
    if (body.dimensions !== undefined) product.dimensions = cleanText(body.dimensions, 120);
    if (body.video_url !== undefined) {
      const videoCheck = cleanHttpUrl(body.video_url);
      if (videoCheck.error) {
        res.status(400).json({error: videoCheck.error});
        return;
      }
      product.video_url = videoCheck.url;
    }
    if (body.is_featured !== undefined) product.is_featured = Boolean(body.is_featured);
    if (body.is_published !== undefined) product.is_published = Boolean(body.is_published);
    product.updated_at = new Date().toISOString();

    saveDb(db);
    res.json({product: enrichProduct(db, product)});
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    // Cascade delete images & reviews; keep inquiries with null product_id
    const imgs = db.product_images.filter((img) => img.product_id === id);
    imgs.forEach((img) => removeUploadedFileIfOwned(img.file_path));
    db.product_images = db.product_images.filter((img) => img.product_id !== id);
    db.product_reviews = db.product_reviews.filter((r) => r.product_id !== id);
    db.inquiries.forEach((inq) => {
      if (inq.product_id === id) inq.product_id = null;
    });
    db.products.splice(idx, 1);
    saveDb(db);
    res.json({ok: true});
  });

  app.post('/api/admin/products/:id/images', requireAdminAuth, (req: Request, res: Response) => {
    const productId = Number(req.params.id);
    const db = loadDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const imageList = Array.isArray(req.body?.images) ? req.body.images : [];
    if (imageList.length === 0) {
      res.status(400).json({error: 'No image data provided.'});
      return;
    }
    const existingCount = db.product_images.filter((i) => i.product_id === productId).length;
    const errors: string[] = [];
    imageList.slice(0, 8).forEach((dataUrl: unknown, idx: number) => {
      if (typeof dataUrl !== 'string') return;
      const uploaded = saveBase64Image(dataUrl);
      if ('error' in uploaded) {
        errors.push(uploaded.error);
        return;
      }
      db.product_images.push({
        id: db.counters.product_images++,
        product_id: productId,
        file_path: uploaded.filePath,
        is_main: existingCount === 0 && idx === 0,
        sort_order: existingCount + idx,
      });
    });
    saveDb(db);
    if (errors.length > 0 && db.product_images.filter((i) => i.product_id === productId).length === existingCount) {
      res.status(400).json({error: errors[0]});
      return;
    }
    res.status(201).json({product: enrichProduct(db, product), warning: errors[0] || undefined});
  });

  app.put('/api/admin/products/:id/images/:imageId/main', requireAdminAuth, (req: Request, res: Response) => {
    const productId = Number(req.params.id);
    const imageId = Number(req.params.imageId);
    const db = loadDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const imgs = db.product_images.filter((i) => i.product_id === productId);
    if (!imgs.some((i) => i.id === imageId)) {
      res.status(404).json({error: 'Image not found.'});
      return;
    }
    imgs.forEach((i) => {
      i.is_main = i.id === imageId;
    });
    saveDb(db);
    res.json({product: enrichProduct(db, product)});
  });

  app.delete('/api/admin/products/:id/images/:imageId', requireAdminAuth, (req: Request, res: Response) => {
    const productId = Number(req.params.id);
    const imageId = Number(req.params.imageId);
    const db = loadDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const imgIdx = db.product_images.findIndex((i) => i.id === imageId && i.product_id === productId);
    if (imgIdx === -1) {
      res.status(404).json({error: 'Image not found.'});
      return;
    }
    const [removed] = db.product_images.splice(imgIdx, 1);
    removeUploadedFileIfOwned(removed.file_path);
    const remaining = db.product_images.filter((i) => i.product_id === productId);
    if (remaining.length > 0 && !remaining.some((i) => i.is_main)) {
      remaining[0].is_main = true;
    }
    saveDb(db);
    res.json({product: enrichProduct(db, product)});
  });

  // ===== ADMIN INQUIRIES =====
  app.get('/api/admin/inquiries', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const inquiries = [...db.inquiries]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((inq) => ({
        ...inq,
        product_name: inq.product_id
          ? db.products.find((p) => p.id === inq.product_id)?.name || 'Removed product'
          : null,
      }));
    res.json({inquiries});
  });

  app.put('/api/admin/inquiries/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '') as InquiryStatus;
    if (!['new', 'contacted', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({error: 'Invalid inquiry status.'});
      return;
    }
    const db = loadDb();
    const inq = db.inquiries.find((i) => i.id === id);
    if (!inq) {
      res.status(404).json({error: 'Inquiry not found.'});
      return;
    }
    inq.status = status;
    saveDb(db);
    res.json({inquiry: inq});
  });

  app.delete('/api/admin/inquiries/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = db.inquiries.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Inquiry not found.'});
      return;
    }
    const [removed] = db.inquiries.splice(idx, 1);
    if (removed.reference_image) removeUploadedFileIfOwned(removed.reference_image);
    saveDb(db);
    res.json({ok: true});
  });

  // ===== ADMIN REVIEWS =====
  app.get('/api/admin/reviews', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const reviews = [...db.product_reviews]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ip_hash: _hidden, ...r}) => ({
        ...r,
        product_name: db.products.find((p) => p.id === r.product_id)?.name || 'Deleted product',
      }));
    const products = db.products.map((p) => ({id: p.id, name: p.name}));
    res.json({reviews, products});
  });

  app.put('/api/admin/reviews/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const rev = db.product_reviews.find((r) => r.id === id);
    if (!rev) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    if (req.body?.is_hidden !== undefined) {
      rev.is_hidden = Boolean(req.body.is_hidden);
    }
    saveDb(db);
    const {ip_hash: _hidden, ...publicRev} = rev;
    res.json({review: publicRev});
  });

  app.delete('/api/admin/reviews/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = db.product_reviews.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    db.product_reviews.splice(idx, 1);
    saveDb(db);
    res.json({ok: true});
  });

  // ===== ADMIN CONTACT METHODS =====
  app.get('/api/admin/contact-methods', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    const methods = [...db.contact_methods].sort((a, b) => a.sort_order - b.sort_order);
    res.json({contact_methods: methods});
  });

  app.put('/api/admin/contact-methods', requireAdminAuth, (req: Request, res: Response) => {
    const incoming = Array.isArray(req.body?.contact_methods) ? req.body.contact_methods : null;
    if (!incoming) {
      res.status(400).json({error: 'Invalid contact methods payload.'});
      return;
    }
    const db = loadDb();
    const allowedTypes = new Set(['whatsapp', 'phone', 'email', 'telegram', 'instagram', 'facebook', 'sms']);
    const cleaned: ContactMethodRecord[] = incoming
      .filter((item: unknown) => item && typeof item === 'object')
      .map((item: Record<string, unknown>, idx: number) => ({
        id: Number(item.id) || db.counters.contact_methods++,
        type: allowedTypes.has(String(item.type)) ? String(item.type) : 'phone',
        value: cleanText(item.value, 255),
        is_enabled: Boolean(item.is_enabled),
        is_primary: Boolean(item.is_primary),
        sort_order: idx + 1,
      }));

    // Ensure at most one primary channel among enabled channels
    let primaryFound = false;
    for (const m of cleaned) {
      if (m.is_primary && m.is_enabled && !primaryFound) {
        primaryFound = true;
      } else {
        m.is_primary = false;
      }
    }
    if (!primaryFound) {
      const firstEnabled = cleaned.find((m) => m.is_enabled && m.value.trim());
      if (firstEnabled) firstEnabled.is_primary = true;
    }

    db.contact_methods = cleaned;
    saveDb(db);
    res.json({contact_methods: cleaned});
  });

  // ===== ADMIN WEBSITE SETTINGS =====
  app.get('/api/admin/settings', requireAdminAuth, (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({settings: db.website_settings});
  });

  app.put('/api/admin/settings', requireAdminAuth, (req: Request, res: Response) => {
    const incoming = req.body?.settings;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({error: 'Invalid settings payload.'});
      return;
    }
    const allowedKeys = [
      'site_name',
      'logo_url',
      'hero_image',
      'hero_headline',
      'hero_slogan',
      'workshop_intro',
      'about_story',
      'owner_background',
      'philosophy',
      'craftsmanship',
      'about_image_main',
      'about_image_secondary',
      'footer_text',
      'location_text',
      'map_link',
      'working_hours',
    ];
    const db = loadDb();
    for (const key of allowedKeys) {
      if (key in incoming && typeof incoming[key] === 'string') {
        const val = cleanText(incoming[key], 3000);
        if (['logo_url', 'hero_image', 'about_image_main', 'about_image_secondary', 'map_link'].includes(key)) {
          if (val && !isSafeUrl(val)) {
            res.status(400).json({error: `Invalid URL provided for ${key.replace(/_/g, ' ')}.`});
            return;
          }
        }
        db.website_settings[key] = val;
      }
    }
    saveDb(db);
    res.json({settings: db.website_settings});
  });

  // Catch-all for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  // Error handler — never expose internal stack traces to visitors
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[server error]', err);
    res.status(500).json({error: 'Something went wrong on the server. Please try again.'});
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ሀ.ሌ.ታ running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
