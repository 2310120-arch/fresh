import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { store } from './src/server/store';
import type { OrderStatus, PaymentMethod, SlotType } from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

function parseCookieToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const parts = raw.split(';').map((p) => p.trim());
  const found = parts.find((p) => p.startsWith('fb_session='));
  return found ? decodeURIComponent(found.slice('fb_session='.length)) : null;
}

const cartQuoteSchema = z.object({
  zoneId: z.string().min(1),
  couponCode: z.string().nullable().optional(),
  slotType: z.enum(['standard', 'express']).optional(),
  items: z.array(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().min(1),
      quantity: z.number().int().min(0).max(99),
    })
  ),
});

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(6),
  zoneId: z.string().min(1),
  slotId: z.string().min(1),
  paymentMethod: z.enum(['cod', 'bkash', 'nagad', 'card']),
  couponCode: z.string().nullable().optional(),
  address: z.object({
    name: z.string().min(2),
    phone: z.string().regex(/^(\+?880)?0?1[3-9]\d{8}$/, 'Enter a valid Bangladesh phone number (e.g. 01711000111)'),
    area: z.string().min(2),
    streetLine: z.string().min(5),
    landmark: z.string().optional().default(''),
    instructions: z.string().optional().default(''),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

const api = express.Router();

api.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'freshbasket-api', timestamp: new Date().toISOString() });
});

api.get('/zones', (_req, res) => {
  res.json({ zones: store.getZones() });
});

api.get('/slots', (req, res) => {
  const zoneId = typeof req.query.zoneId === 'string' ? req.query.zoneId : 'zone-dhaka-north';
  res.json({ slots: store.getSlotsByZone(zoneId) });
});

api.get('/categories', (_req, res) => {
  res.json({ categories: store.getCategories() });
});

api.get('/products', (req, res) => {
  const products = store.getProducts({
    zoneId: typeof req.query.zoneId === 'string' ? req.query.zoneId : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    brand: typeof req.query.brand === 'string' ? req.query.brand : undefined,
    inStockOnly: req.query.inStockOnly === 'true',
    discountOnly: req.query.discountOnly === 'true',
    minPrice: typeof req.query.minPrice === 'string' && req.query.minPrice ? Number(req.query.minPrice) : undefined,
    maxPrice: typeof req.query.maxPrice === 'string' && req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    minRating: typeof req.query.minRating === 'string' && req.query.minRating ? Number(req.query.minRating) : undefined,
    sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
  });
  res.json({ products, total: products.length });
});

api.get('/products/:slug', (req, res) => {
  const zoneId = typeof req.query.zoneId === 'string' ? req.query.zoneId : undefined;
  const detail = store.getProductBySlug(req.params.slug, zoneId);
  if (!detail) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json(detail);
});

api.get('/search/suggest', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const zoneId = typeof req.query.zoneId === 'string' ? req.query.zoneId : undefined;
  res.json({ suggestions: store.suggestSearch(q, zoneId) });
});

api.post('/cart/quote', (req, res) => {
  const parsed = cartQuoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid cart payload' });
    return;
  }
  const quote = store.quoteCart({
    zoneId: parsed.data.zoneId,
    items: parsed.data.items,
    couponCode: parsed.data.couponCode,
    slotType: parsed.data.slotType as SlotType | undefined,
  });
  res.json({ quote });
});

api.post('/auth/otp/request', (req, res) => {
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  if (!/^(\+?880)?0?1[3-9]\d{8}$/.test(phone)) {
    res.status(400).json({ error: 'Enter a valid Bangladesh mobile number (e.g. 01711000111).' });
    return;
  }
  const challenge = store.requestOtp(phone);
  res.json(challenge);
});

api.post('/auth/otp/verify', (req, res) => {
  try {
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name : undefined;
    const { token, customer } = store.verifyOtp(phone, code, name);
    res.setHeader('Set-Cookie', `fb_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`);
    res.json({ customer });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'OTP verification failed' });
  }
});

api.get('/auth/me', (req, res) => {
  const token = parseCookieToken(req);
  const customer = store.getCustomerByToken(token) ?? store.getDemoCustomer();
  res.json({ customer });
});

api.post('/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'fb_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.json({ ok: true });
});

api.get('/orders', (_req, res) => {
  res.json({ orders: store.getOrders() });
});

api.get('/orders/:id', (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json({ order });
});

api.post('/orders', (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid checkout details' });
    return;
  }
  try {
    const token = parseCookieToken(req);
    const customer = store.getCustomerByToken(token) ?? store.getDemoCustomer();
    const result = store.createOrder({
      idempotencyKey: parsed.data.idempotencyKey,
      customerId: customer?.id ?? null,
      zoneId: parsed.data.zoneId,
      slotId: parsed.data.slotId,
      paymentMethod: parsed.data.paymentMethod as PaymentMethod,
      couponCode: parsed.data.couponCode,
      address: parsed.data.address,
      items: parsed.data.items,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not place order' });
  }
});

api.post('/orders/:id/payment-callback', (req, res) => {
  try {
    const outcome = req.body?.outcome === 'failed' ? 'failed' : 'success';
    const order = store.verifyPaymentCallback(req.params.id, outcome);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Payment callback failed' });
  }
});

api.post('/orders/:id/return', (req, res) => {
  try {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length < 4) {
      res.status(400).json({ error: 'Please describe the return reason.' });
      return;
    }
    const order = store.requestReturn(req.params.id, reason);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Return request failed' });
  }
});

api.post('/products/:slug/reviews', (req, res) => {
  try {
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName : 'Shopper';
    const rating = Number(req.body?.rating ?? 5);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment : '';
    if (comment.trim().length < 4) {
      res.status(400).json({ error: 'Please enter a short review comment.' });
      return;
    }
    const review = store.addReview(req.params.slug, customerName, rating, comment);
    res.status(201).json({ review });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Review failed' });
  }
});

// Admin / Operations endpoints
api.get('/admin/overview', (_req, res) => {
  res.json(store.getAdminOverview());
});

api.patch('/admin/orders/:id/status', (req, res) => {
  try {
    const nextStatus = req.body?.status as OrderStatus;
    const actorName = typeof req.body?.actorName === 'string' ? req.body.actorName : 'Operations Lead';
    const actorRole = typeof req.body?.actorRole === 'string' ? req.body.actorRole : 'manager';
    const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
    const order = store.transitionOrderStatus(req.params.id, nextStatus, actorRole as 'owner' | 'manager' | 'packer' | 'support', actorName, note);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Status update failed' });
  }
});

api.patch('/admin/orders/:id/pack', (req, res) => {
  try {
    const adjustments = Array.isArray(req.body?.adjustments) ? req.body.adjustments : [];
    const actorName = typeof req.body?.actorName === 'string' ? req.body.actorName : 'Packer';
    const order = store.updatePackedWeights(req.params.id, adjustments, actorName);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Packing update failed' });
  }
});

api.patch('/admin/inventory/:variantId', (req, res) => {
  try {
    const zoneId = typeof req.body?.zoneId === 'string' ? req.body.zoneId : 'zone-dhaka-north';
    const onHand = req.body?.onHand !== undefined ? Number(req.body.onHand) : undefined;
    const pricePoisha = req.body?.pricePoisha !== undefined ? Number(req.body.pricePoisha) : undefined;
    const actorName = typeof req.body?.actorName === 'string' ? req.body.actorName : 'Inventory Manager';
    const updated = store.updateInventoryAndPrice(req.params.variantId, zoneId, { onHand, pricePoisha }, actorName);
    res.json({ updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Inventory update failed' });
  }
});

api.patch('/admin/products/:id/status', (req, res) => {
  try {
    const status = req.body?.status === 'draft' ? 'draft' : 'active';
    const actorName = typeof req.body?.actorName === 'string' ? req.body.actorName : 'Catalog Manager';
    const product = store.updateProductStatus(req.params.id, status, actorName);
    res.json({ product });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Product status update failed' });
  }
});

api.post('/admin/coupons', (req, res) => {
  try {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn : '';
    const type = req.body?.type === 'percent' ? 'percent' : 'fixed';
    const value = Number(req.body?.value ?? 5000);
    const minOrderPoisha = Number(req.body?.minOrderPoisha ?? 50000);
    if (!code || !titleEn) {
      res.status(400).json({ error: 'Code and title are required' });
      return;
    }
    const coupon = store.createCoupon({
      code,
      titleEn,
      type,
      value,
      minOrderPoisha,
      actorName: 'Store Owner',
    });
    res.status(201).json({ coupon });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not create coupon' });
  }
});

api.patch('/admin/coupons/:id/toggle', (req, res) => {
  try {
    const coupon = store.toggleCoupon(req.params.id, 'Store Owner');
    res.json({ coupon });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not toggle coupon' });
  }
});

app.use('/api/v1', api);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function startServer() {
  const PORT = Number(process.env.PORT ?? 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshBasket server listening on http://localhost:${PORT}`);
  });
}

startServer();
