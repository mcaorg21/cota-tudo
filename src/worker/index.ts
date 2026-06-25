import { Hono } from "hono";
import {
  exchangeCodeForSessionToken,
  getOAuthRedirectUrl,
  authMiddleware,
  deleteSession,
  MOCHA_SESSION_TOKEN_COOKIE_NAME,
} from "@getmocha/users-service/backend";
import { getCookie, setCookie } from "hono/cookie";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import bcrypt from "bcryptjs";

const app = new Hono<{ Bindings: Env }>();

// Auth endpoints
app.get('/api/oauth/google/redirect_url', async (c) => {
  const redirectUrl = await getOAuthRedirectUrl('google', {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  return c.json({ redirectUrl }, 200);
});

app.post("/api/sessions", async (c) => {
  try {
    const body = await c.req.json();

    if (!body.code) {
      return c.json({ error: "No authorization code provided" }, 400);
    }

    let sessionToken: string;
    try {
      sessionToken = await exchangeCodeForSessionToken(body.code, {
        apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
        apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
      });
    } catch (exchangeError) {
      console.error('Failed to exchange code for session token:', exchangeError);
      return c.json({ 
        error: "Authentication failed", 
        message: "Unable to complete login. Please try again."
      }, 401);
    }

    setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      path: "/",
      sameSite: "none",
      secure: true,
      maxAge: 60 * 24 * 60 * 60,
    });

    // Get user info from session token to create profile if needed
    try {
      const userResponse = await fetch(`${c.env.MOCHA_USERS_SERVICE_API_URL}/sessions/${sessionToken}`, {
        headers: {
          'x-api-key': c.env.MOCHA_USERS_SERVICE_API_KEY,
        },
      });

      if (userResponse.ok) {
        const contentType = userResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const userData = await userResponse.json() as any;
          const userId = userData.user.id;
          const userEmail = userData.user.email;

          // Check if profile exists, if not create one with pending status
          const existingProfile = await c.env.DB.prepare(
            "SELECT id FROM customer_profiles WHERE user_id = ?"
          ).bind(userId).first();

          if (!existingProfile) {
            await c.env.DB.prepare(
              `INSERT INTO customer_profiles (user_id, email, subscription_status)
               VALUES (?, ?, 'pending')`
            ).bind(userId, userEmail).run();
          } else {
            // Update email if it's different
            await c.env.DB.prepare(
              `UPDATE customer_profiles SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`
            ).bind(userEmail, userId).run();
          }
        } else {
          console.error('User info response was not JSON:', await userResponse.text());
        }
      } else {
        const responseText = await userResponse.text();
        console.error('Failed to fetch user info:', userResponse.status, responseText);
      }
    } catch (error) {
      console.error('Error creating customer profile:', error);
      // Don't fail the authentication if profile creation fails
    }

    return c.json({ success: true }, 200);
  } catch (error) {
    console.error('Error in /api/sessions:', error);
    return c.json({ 
      error: "Failed to authenticate", 
      message: error instanceof Error ? error.message : "Unknown error"
    }, 500);
  }
});

app.get("/api/users/me", authMiddleware, async (c) => {
  return c.json(c.get("user"));
});

app.get('/api/logout', async (c) => {
  const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

  if (typeof sessionToken === 'string') {
    await deleteSession(sessionToken, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });
  }

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Customer profile endpoints
const CustomerProfileSchema = z.object({
  customer_type: z.enum(['individual', 'business']).optional(),
  full_name: z.string().optional(),
  tax_id: z.string().optional(),
  company_name: z.string().optional(),
  phone: z.string().optional(),
  cep: z.string().optional(),
  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
});

app.get("/api/profile", authMiddleware, async (c) => {
  const user = c.get("user")!;
  
  let result = await c.env.DB.prepare(
    "SELECT * FROM customer_profiles WHERE user_id = ?"
  ).bind(user.id).first() as any;

  // If profile doesn't exist, create one with pending status
  if (!result) {
    await c.env.DB.prepare(
      `INSERT INTO customer_profiles (user_id, email, subscription_status)
       VALUES (?, ?, 'pending')`
    ).bind(user.id, user.email).run();

    result = await c.env.DB.prepare(
      "SELECT * FROM customer_profiles WHERE user_id = ?"
    ).bind(user.id).first() as any;
  } else {
    // Update email if it's different
    await c.env.DB.prepare(
      `UPDATE customer_profiles SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`
    ).bind(user.email, user.id).run();
  }

  // Add quota information
  if (result && result.subscription_status === 'active') {
    const extraQuota = result.extra_quota || 0;
    
    if (result.subscription_plan === 'one_time') {
      // For one-time plan: count total requests (lifetime)
      const { results } = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
      ).bind(user.id).all();

      const totalCount = (results[0] as any)?.count || 0;
      const totalLimit = 1 + extraQuota;

      return c.json({
        ...result,
        quota: {
          limit: totalLimit,
          used: totalCount,
          remaining: Math.max(0, totalLimit - totalCount),
          extra_quota: extraQuota,
          type: 'lifetime'
        }
      });
    } else if (result.subscription_plan === 'coupon') {
      // For coupon plan: count total requests (lifetime) with only the coupon quota
      const { results } = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
      ).bind(user.id).all();

      const totalCount = (results[0] as any)?.count || 0;
      const totalLimit = extraQuota; // Only the coupon queries

      return c.json({
        ...result,
        quota: {
          limit: totalLimit,
          used: totalCount,
          remaining: Math.max(0, totalLimit - totalCount),
          extra_quota: extraQuota,
          type: 'lifetime'
        }
      });
    } else {
      // For silver and gold plans: weekly quota
      const weeklyLimit = result.subscription_plan === 'gold' ? 5 : 3;
      
      // Calculate start of current week
      const now = new Date();
      const dayOfWeek = now.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - daysToMonday);
      weekStart.setHours(0, 0, 0, 0);

      // Count requests this week
      const { results } = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM quotation_requests 
         WHERE user_id = ? AND created_at >= ?`
      ).bind(user.id, weekStart.toISOString()).all();

      const weeklyCount = (results[0] as any)?.count || 0;
      const totalLimit = weeklyLimit + extraQuota;

      return c.json({
        ...result,
        quota: {
          limit: totalLimit,
          used: weeklyCount,
          remaining: Math.max(0, totalLimit - weeklyCount),
          extra_quota: extraQuota,
          next_reset: getNextMonday().toISOString(),
          type: 'weekly'
        }
      });
    }
  }

  return c.json(result);
});

app.post("/api/profile", authMiddleware, zValidator('json', CustomerProfileSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid('json');

  const existing = await c.env.DB.prepare(
    "SELECT id FROM customer_profiles WHERE user_id = ?"
  ).bind(user.id).first();

  if (existing) {
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET customer_type = ?, full_name = ?, tax_id = ?, company_name = ?, phone = ?, 
           cep = ?, street = ?, number = ?, complement = ?, neighborhood = ?, city = ?, state = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(
      data.customer_type || null,
      data.full_name || null,
      data.tax_id || null,
      data.company_name || null,
      data.phone || null,
      data.cep || null,
      data.street || null,
      data.number || null,
      data.complement || null,
      data.neighborhood || null,
      data.city || null,
      data.state || null,
      user.id
    ).run();
  } else {
    await c.env.DB.prepare(
      `INSERT INTO customer_profiles (user_id, customer_type, full_name, tax_id, company_name, phone, 
                                      cep, street, number, complement, neighborhood, city, state, subscription_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).bind(
      user.id,
      data.customer_type || null,
      data.full_name || null,
      data.tax_id || null,
      data.company_name || null,
      data.phone || null,
      data.cep || null,
      data.street || null,
      data.number || null,
      data.complement || null,
      data.neighborhood || null,
      data.city || null,
      data.state || null
    ).run();
  }

  return c.json({ success: true });
});

// Delivery address endpoints
const DeliveryAddressSchema = z.object({
  address_name: z.string().optional(),
  cep: z.string().min(1),
  street: z.string().min(1),
  number: z.string().min(1),
  complement: z.string().optional(),
  neighborhood: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
});

app.get("/api/delivery-addresses", authMiddleware, async (c) => {
  const user = c.get("user")!;
  
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM delivery_addresses WHERE user_id = ? ORDER BY created_at DESC"
  ).bind(user.id).all();

  return c.json(results);
});

app.post("/api/delivery-addresses", authMiddleware, zValidator('json', DeliveryAddressSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid('json');

  const result = await c.env.DB.prepare(
    `INSERT INTO delivery_addresses (user_id, address_name, cep, street, number, complement, neighborhood, city, state)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    user.id,
    data.address_name || null,
    data.cep,
    data.street,
    data.number,
    data.complement || null,
    data.neighborhood,
    data.city,
    data.state
  ).run();

  return c.json({ id: result.meta.last_row_id, success: true });
});

// Quotation request endpoints
const QuotationRequestSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  delivery_address_id: z.number().optional(),
  new_delivery_address: DeliveryAddressSchema.optional(),
});

app.get("/api/requests", authMiddleware, async (c) => {
  const user = c.get("user")!;
  
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM quotation_requests WHERE user_id = ? ORDER BY created_at DESC"
  ).bind(user.id).all();

  return c.json(results);
});

app.get("/api/requests/:id", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const id = c.req.param("id");
  
  const request = await c.env.DB.prepare(
    "SELECT * FROM quotation_requests WHERE id = ? AND user_id = ?"
  ).bind(id, user.id).first() as any;

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  const { results: files } = await c.env.DB.prepare(
    "SELECT * FROM uploaded_files WHERE quotation_request_id = ?"
  ).bind(id).all();

  const { results: quotes } = await c.env.DB.prepare(
    "SELECT * FROM quotes WHERE quotation_request_id = ? ORDER BY price ASC"
  ).bind(id).all();

  let deliveryAddress = null;
  if (request.delivery_address_id) {
    deliveryAddress = await c.env.DB.prepare(
      "SELECT * FROM delivery_addresses WHERE id = ?"
    ).bind(request.delivery_address_id).first();
  }

  return c.json({ ...request, files, quotes, delivery_address: deliveryAddress });
});

app.post("/api/requests", authMiddleware, zValidator('json', QuotationRequestSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid('json');

  // Check user's subscription and quota
  const profile = await c.env.DB.prepare(
    "SELECT subscription_status, subscription_plan, extra_quota FROM customer_profiles WHERE user_id = ?"
  ).bind(user.id).first() as any;

  if (!profile || profile.subscription_status !== 'active') {
    return c.json({ error: 'Active subscription required' }, 403);
  }

  const extraQuota = profile.extra_quota || 0;

  if (profile.subscription_plan === 'one_time') {
    // For one-time plan: check total requests (lifetime limit of 1 + extra quota)
    const { results } = await c.env.DB.prepare(
      `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
    ).bind(user.id).all();

    const totalCount = (results[0] as any)?.count || 0;
    const totalLimit = 1 + extraQuota;

    if (totalCount >= totalLimit) {
      return c.json({ 
        error: 'Quota exceeded',
        message: 'Você já utilizou sua cotação do Plano Avulso. Para criar mais cotações, faça upgrade para o Plano Prata ou Ouro.',
        limit: totalLimit,
        used: totalCount
      }, 403);
    }
  } else if (profile.subscription_plan === 'coupon') {
    // For coupon plan: check total requests (lifetime limit of only the coupon quota)
    const { results } = await c.env.DB.prepare(
      `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
    ).bind(user.id).all();

    const totalCount = (results[0] as any)?.count || 0;
    const totalLimit = extraQuota; // Only coupon queries

    if (totalCount >= totalLimit) {
      return c.json({ 
        error: 'Quota exceeded',
        message: 'Você já utilizou todas as consultas do seu cupom. Para criar mais cotações, escolha um plano.',
        limit: totalLimit,
        used: totalCount
      }, 403);
    }
  } else {
    // For silver and gold plans: weekly quota + extra quota
    const weeklyLimit = profile.subscription_plan === 'gold' ? 5 : 3;

    // Calculate start of current week (Monday 00:00:00)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - daysToMonday);
    weekStart.setHours(0, 0, 0, 0);

    // Count requests created this week
    const { results } = await c.env.DB.prepare(
      `SELECT COUNT(*) as count FROM quotation_requests 
       WHERE user_id = ? AND created_at >= ?`
    ).bind(user.id, weekStart.toISOString()).all();

    const weeklyCount = (results[0] as any)?.count || 0;
    const totalLimit = weeklyLimit + extraQuota;

    if (weeklyCount >= totalLimit) {
      return c.json({ 
        error: 'Weekly quota exceeded',
        message: `Você atingiu o limite de ${totalLimit} cotações ${extraQuota > 0 ? '(incluindo ' + extraQuota + ' extras)' : ''} nesta semana. O limite será renovado na próxima segunda-feira.`,
        weeklyLimit,
        weeklyCount,
        totalLimit,
        nextReset: getNextMonday().toISOString()
      }, 403);
    }
  }

  let deliveryAddressId = data.delivery_address_id || null;

  // If new address provided, create it first
  if (data.new_delivery_address) {
    const addressResult = await c.env.DB.prepare(
      `INSERT INTO delivery_addresses (user_id, address_name, cep, street, number, complement, neighborhood, city, state)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      user.id,
      data.new_delivery_address.address_name || null,
      data.new_delivery_address.cep,
      data.new_delivery_address.street,
      data.new_delivery_address.number,
      data.new_delivery_address.complement || null,
      data.new_delivery_address.neighborhood,
      data.new_delivery_address.city,
      data.new_delivery_address.state
    ).run();
    
    deliveryAddressId = addressResult.meta.last_row_id;
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO quotation_requests (user_id, title, description, status, delivery_address_id)
     VALUES (?, ?, ?, 'pending', ?)`
  ).bind(user.id, data.title, data.description || null, deliveryAddressId).run();

  return c.json({ id: result.meta.last_row_id, success: true });
});

// Helper function to get next Monday
function getNextMonday(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + daysUntilMonday);
  nextMonday.setHours(0, 0, 0, 0);
  return nextMonday;
}

app.patch("/api/requests/:id/select-quote", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const id = c.req.param("id");
  const body = await c.req.json();
  
  const request = await c.env.DB.prepare(
    "SELECT * FROM quotation_requests WHERE id = ? AND user_id = ?"
  ).bind(id, user.id).first();

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  await c.env.DB.prepare(
    `UPDATE quotation_requests 
     SET selected_quote_id = ?, status = 'closed', updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).bind(body.quote_id, id).run();

  return c.json({ success: true });
});

// File upload/download endpoints
app.post("/api/requests/:id/files", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const requestId = c.req.param("id");
  
  const request = await c.env.DB.prepare(
    "SELECT * FROM quotation_requests WHERE id = ? AND user_id = ?"
  ).bind(requestId, user.id).first();

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  const formData = await c.req.formData();
  const file = formData.get('file') as File;
  
  if (!file) {
    return c.json({ error: "No file provided" }, 400);
  }

  const fileKey = `requests/${requestId}/${Date.now()}-${file.name}`;
  
  await c.env.R2_BUCKET.put(fileKey, file.stream(), {
    httpMetadata: {
      contentType: file.type,
    },
  });

  const result = await c.env.DB.prepare(
    `INSERT INTO uploaded_files (quotation_request_id, filename, file_key, file_size, content_type)
     VALUES (?, ?, ?, ?, ?)`
  ).bind(requestId, file.name, fileKey, file.size, file.type).run();

  return c.json({ id: result.meta.last_row_id, success: true });
});

app.get("/api/files/:id", authMiddleware, async (c) => {
  const fileId = c.req.param("id");
  
  const file = await c.env.DB.prepare(
    "SELECT * FROM uploaded_files WHERE id = ?"
  ).bind(fileId).first() as any;

  if (!file) {
    return c.json({ error: "File not found" }, 404);
  }

  const object = await c.env.R2_BUCKET.get(file.file_key);
  
  if (!object) {
    return c.json({ error: "File not found in storage" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("Content-Disposition", `attachment; filename="${file.filename}"`);

  return c.body(object.body, { headers });
});

// Admin authentication middleware
const adminAuthMiddleware = async (c: any, next: any) => {
  const adminSession = getCookie(c, 'admin_session_token');
  
  if (!adminSession) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const admin = await c.env.DB.prepare(
    "SELECT id, email, name FROM admin_users WHERE id = ? AND is_active = 1"
  ).bind(adminSession).first();

  if (!admin) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  c.set('admin', admin);
  await next();
};

// Admin login
app.post("/api/admin/login", async (c) => {
  const body = await c.req.json();
  const { email, password } = body;

  if (!email || !password) {
    return c.json({ error: 'Email and password required' }, 400);
  }

  const admin = await c.env.DB.prepare(
    "SELECT * FROM admin_users WHERE email = ? AND is_active = 1"
  ).bind(email).first() as any;

  if (!admin) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  const validPassword = await bcrypt.compare(password, admin.password_hash);
  
  if (!validPassword) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  setCookie(c, 'admin_session_token', admin.id.toString(), {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 60 * 24 * 60 * 60,
  });

  return c.json({ success: true });
});

// Admin logout
app.post("/api/admin/logout", async (c) => {
  setCookie(c, 'admin_session_token', '', {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true });
});

// Admin check authentication
app.get("/api/admin/check", adminAuthMiddleware, async (c) => {
  return c.json({ authenticated: true });
});

// Admin get all requests
app.get("/api/admin/requests", adminAuthMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT qr.*, cp.customer_type, cp.full_name, cp.company_name, cp.tax_id, cp.phone, cp.email as customer_email
     FROM quotation_requests qr
     LEFT JOIN customer_profiles cp ON qr.user_id = cp.user_id
     ORDER BY qr.created_at DESC`
  ).all();

  return c.json(results);
});

// Admin get request detail
app.get("/api/admin/requests/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  
  const request = await c.env.DB.prepare(
    `SELECT qr.*, cp.customer_type, cp.full_name, cp.company_name, cp.phone,
            cp.cep, cp.street, cp.number, cp.complement, cp.neighborhood, cp.city, cp.state, cp.tax_id, cp.email as customer_email
     FROM quotation_requests qr
     LEFT JOIN customer_profiles cp ON qr.user_id = cp.user_id
     WHERE qr.id = ?`
  ).bind(id).first() as any;

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  const { results: files } = await c.env.DB.prepare(
    "SELECT * FROM uploaded_files WHERE quotation_request_id = ?"
  ).bind(id).all();

  const { results: quotes } = await c.env.DB.prepare(
    "SELECT * FROM quotes WHERE quotation_request_id = ? ORDER BY price ASC"
  ).bind(id).all();

  let deliveryAddress = null;
  if (request.delivery_address_id) {
    deliveryAddress = await c.env.DB.prepare(
      "SELECT * FROM delivery_addresses WHERE id = ?"
    ).bind(request.delivery_address_id).first();
  }

  return c.json({ ...request, files, quotes, delivery_address: deliveryAddress });
});

// Admin update request status
app.patch("/api/admin/requests/:id/status", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
  
  if (body.status === 'cancelled' && !body.cancellation_reason) {
    return c.json({ error: 'Cancellation reason is required' }, 400);
  }
  
  await c.env.DB.prepare(
    `UPDATE quotation_requests 
     SET status = ?, cancellation_reason = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).bind(body.status, body.cancellation_reason || null, id).run();

  return c.json({ success: true });
});

// Admin update response deadline
app.patch("/api/admin/requests/:id/deadline", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
  
  if (!body.response_deadline_days || body.response_deadline_days < 1 || body.response_deadline_days > 30) {
    return c.json({ error: 'Response deadline must be between 1 and 30 days' }, 400);
  }
  
  await c.env.DB.prepare(
    `UPDATE quotation_requests 
     SET response_deadline_days = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).bind(body.response_deadline_days, id).run();

  return c.json({ success: true });
});

// Admin add quote
app.post("/api/admin/requests/:id/quotes", adminAuthMiddleware, async (c) => {
  const requestId = c.req.param("id");

  const { results } = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = ?"
  ).bind(requestId).all();

  if (results[0] && (results[0] as any).count >= 3) {
    return c.json({ error: "Maximum 3 quotes allowed per request" }, 400);
  }

  const formData = await c.req.formData();
  const supplierName = formData.get('supplier_name') as string;
  const price = parseFloat(formData.get('price') as string);
  const deliveryDays = formData.get('delivery_days') ? parseInt(formData.get('delivery_days') as string) : null;
  const conditions = formData.get('conditions') as string | null;
  const file = formData.get('file') as File | null;

  if (!supplierName || !price) {
    return c.json({ error: "Supplier name and price are required" }, 400);
  }

  let fileKey = null;
  let filename = null;
  let fileSize = null;
  let contentType = null;

  // Upload file if provided
  if (file) {
    fileKey = `quotes/${requestId}/${Date.now()}-${file.name}`;
    filename = file.name;
    fileSize = file.size;
    contentType = file.type;

    await c.env.R2_BUCKET.put(fileKey, file.stream(), {
      httpMetadata: {
        contentType: file.type,
      },
    });
  }

  await c.env.DB.prepare(
    `INSERT INTO quotes (quotation_request_id, supplier_name, price, delivery_days, conditions, file_key, filename, file_size, content_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(requestId, supplierName, price, deliveryDays, conditions, fileKey, filename, fileSize, contentType).run();

  const { results: allQuotes } = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = ?"
  ).bind(requestId).all();

  if (allQuotes[0] && (allQuotes[0] as any).count > 0) {
    await c.env.DB.prepare(
      `UPDATE quotation_requests 
       SET status = 'quotes_received', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).bind(requestId).run();
  }

  return c.json({ success: true });
});

// Admin get all users with profiles
app.get("/api/admin/users", adminAuthMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM customer_profiles ORDER BY created_at DESC"
  ).all();
  
  // Add quota information for each user
  const usersWithQuota = await Promise.all(results.map(async (user: any) => {
    if (user.subscription_status === 'active') {
      const extraQuota = user.extra_quota || 0;
      
      if (user.subscription_plan === 'one_time') {
        const { results: countResults } = await c.env.DB.prepare(
          `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
        ).bind(user.user_id).all();
        
        const totalCount = (countResults[0] as any)?.count || 0;
        const totalLimit = 1 + extraQuota;
        
        return {
          ...user,
          quota: {
            limit: totalLimit,
            used: totalCount,
            remaining: Math.max(0, totalLimit - totalCount),
            extra_quota: extraQuota,
            type: 'lifetime'
          }
        };
      } else if (user.subscription_plan === 'coupon') {
        const { results: countResults } = await c.env.DB.prepare(
          `SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = ?`
        ).bind(user.user_id).all();
        
        const totalCount = (countResults[0] as any)?.count || 0;
        const totalLimit = extraQuota; // Only coupon queries
        
        return {
          ...user,
          quota: {
            limit: totalLimit,
            used: totalCount,
            remaining: Math.max(0, totalLimit - totalCount),
            extra_quota: extraQuota,
            type: 'lifetime'
          }
        };
      } else {
        const weeklyLimit = user.subscription_plan === 'gold' ? 5 : 3;
        
        const now = new Date();
        const dayOfWeek = now.getDay();
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - daysToMonday);
        weekStart.setHours(0, 0, 0, 0);
        
        const { results: countResults } = await c.env.DB.prepare(
          `SELECT COUNT(*) as count FROM quotation_requests 
           WHERE user_id = ? AND created_at >= ?`
        ).bind(user.user_id, weekStart.toISOString()).all();
        
        const weeklyCount = (countResults[0] as any)?.count || 0;
        const totalLimit = weeklyLimit + extraQuota;
        
        return {
          ...user,
          quota: {
            limit: totalLimit,
            used: weeklyCount,
            remaining: Math.max(0, totalLimit - weeklyCount),
            extra_quota: extraQuota,
            type: 'weekly'
          }
        };
      }
    }
    
    return user;
  }));
  
  return c.json(usersWithQuota);
});

// Admin update user subscription
app.patch("/api/admin/users/:userId/subscription", adminAuthMiddleware, async (c) => {
  const userId = c.req.param("userId");
  const body = await c.req.json();
  
  const profile = await c.env.DB.prepare(
    "SELECT * FROM customer_profiles WHERE user_id = ?"
  ).bind(userId).first();

  if (!profile) {
    // Create profile if it doesn't exist - email will be added when user logs in
    await c.env.DB.prepare(
      `INSERT INTO customer_profiles (user_id, subscription_status)
       VALUES (?, 'pending')`
    ).bind(userId).run();
  }

  if (body.action === 'activate') {
    const startDate = new Date().toISOString();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const plan = body.plan || 'silver';
    
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET subscription_status = 'active',
           subscription_plan = ?,
           subscription_start_date = ?,
           subscription_end_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(plan, startDate, endDate.toISOString(), userId).run();
  } else if (body.action === 'reactivate') {
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const plan = body.plan || 'silver';
    
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET subscription_status = 'active',
           subscription_plan = ?,
           subscription_end_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(plan, endDate.toISOString(), userId).run();
  } else if (body.action === 'update_plan') {
    const plan = body.plan || 'silver';
    
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET subscription_plan = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(plan, userId).run();
  } else if (body.action === 'cancel') {
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET subscription_status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(userId).run();
  } else if (body.action === 'add_extra_quota') {
    const amount = body.amount || 1;
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET extra_quota = COALESCE(extra_quota, 0) + ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(amount, userId).run();
  } else if (body.action === 'remove_extra_quota') {
    const amount = body.amount || 1;
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET extra_quota = MAX(0, COALESCE(extra_quota, 0) - ?),
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(amount, userId).run();
  } else if (body.action === 'set_extra_quota') {
    const amount = body.amount || 0;
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET extra_quota = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(amount, userId).run();
  }

  return c.json({ success: true });
});

// Download quote file
app.get("/api/quotes/:id/file", authMiddleware, async (c) => {
  const quoteId = c.req.param("id");
  
  const quote = await c.env.DB.prepare(
    "SELECT * FROM quotes WHERE id = ?"
  ).bind(quoteId).first() as any;

  if (!quote || !quote.file_key) {
    return c.json({ error: "Quote file not found" }, 404);
  }

  const object = await c.env.R2_BUCKET.get(quote.file_key);
  
  if (!object) {
    return c.json({ error: "File not found in storage" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("Content-Disposition", `attachment; filename="${quote.filename}"`);

  return c.body(object.body, { headers });
});

// Admin delete quote
app.delete("/api/admin/quotes/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  
  const quote = await c.env.DB.prepare(
    "SELECT quotation_request_id, file_key FROM quotes WHERE id = ?"
  ).bind(id).first() as any;

  if (!quote) {
    return c.json({ error: "Quote not found" }, 404);
  }

  // Delete file from R2 if it exists
  if (quote.file_key) {
    try {
      await c.env.R2_BUCKET.delete(quote.file_key);
    } catch (error) {
      console.error('Failed to delete quote file from R2:', error);
    }
  }

  await c.env.DB.prepare("DELETE FROM quotes WHERE id = ?").bind(id).run();

  const { results } = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = ?"
  ).bind(quote.quotation_request_id).all();

  if (results[0] && (results[0] as any).count === 0) {
    await c.env.DB.prepare(
      `UPDATE quotation_requests 
       SET status = 'under_evaluation', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).bind(quote.quotation_request_id).run();
  }

  return c.json({ success: true });
});

// Admin coupon management
app.get("/api/admin/coupons", adminAuthMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(`
    SELECT c.*, COUNT(cr.id) as uses_count
    FROM coupons c
    LEFT JOIN coupon_redemptions cr ON c.id = cr.coupon_id
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `).all();

  return c.json(results);
});

app.post("/api/admin/coupons", adminAuthMiddleware, async (c) => {
  const body = await c.req.json();
  
  await c.env.DB.prepare(
    `INSERT INTO coupons (code, description, max_uses, free_queries, valid_until, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`
  ).bind(
    body.code,
    body.description || null,
    body.max_uses,
    body.free_queries,
    body.valid_until
  ).run();

  return c.json({ success: true });
});

app.put("/api/admin/coupons/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
  
  await c.env.DB.prepare(
    `UPDATE coupons 
     SET description = ?, max_uses = ?, free_queries = ?, valid_until = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).bind(
    body.description || null,
    body.max_uses,
    body.free_queries,
    body.valid_until,
    body.is_active ? 1 : 0,
    id
  ).run();

  return c.json({ success: true });
});

app.delete("/api/admin/coupons/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  
  await c.env.DB.prepare("DELETE FROM coupon_redemptions WHERE coupon_id = ?").bind(id).run();
  await c.env.DB.prepare("DELETE FROM coupons WHERE id = ?").bind(id).run();

  return c.json({ success: true });
});

// User coupon redemption
app.post("/api/coupons/redeem", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const userId = user.id;
  const body = await c.req.json();
  const code = body.code?.toUpperCase();

  if (!code) {
    return c.json({ error: "Código do cupom é obrigatório" }, 400);
  }

  // Get coupon
  const coupon = await c.env.DB.prepare(
    "SELECT * FROM coupons WHERE code = ? AND is_active = 1"
  ).bind(code).first() as any;

  if (!coupon) {
    return c.json({ error: "Cupom inválido ou inativo" }, 400);
  }

  // Check if expired
  if (new Date(coupon.valid_until) < new Date()) {
    return c.json({ error: "Este cupom expirou" }, 400);
  }

  // Check if user already used this coupon
  const existingRedemption = await c.env.DB.prepare(
    "SELECT id FROM coupon_redemptions WHERE coupon_id = ? AND user_id = ?"
  ).bind(coupon.id, userId).first();

  if (existingRedemption) {
    return c.json({ error: "Você já utilizou este cupom" }, 400);
  }

  // Check max uses
  const { results } = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM coupon_redemptions WHERE coupon_id = ?"
  ).bind(coupon.id).all();

  const usesCount = (results[0] as any)?.count || 0;
  if (usesCount >= coupon.max_uses) {
    return c.json({ error: "Este cupom atingiu o limite de usos" }, 400);
  }

  // Redeem coupon
  await c.env.DB.prepare(
    `INSERT INTO coupon_redemptions (coupon_id, user_id, queries_granted)
     VALUES (?, ?, ?)`
  ).bind(coupon.id, userId, coupon.free_queries).run();

  // Get user's current profile
  const profile = await c.env.DB.prepare(
    "SELECT subscription_status, subscription_plan, extra_quota FROM customer_profiles WHERE user_id = ?"
  ).bind(userId).first() as any;

  // If user doesn't have an active subscription, activate them with a 'coupon' plan
  if (!profile || profile.subscription_status !== 'active') {
    const startDate = new Date().toISOString();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 3); // Valid for 3 months
    
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET subscription_status = 'active',
           subscription_plan = 'coupon',
           subscription_start_date = ?,
           subscription_end_date = ?,
           extra_quota = COALESCE(extra_quota, 0) + ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(startDate, endDate.toISOString(), coupon.free_queries, userId).run();
  } else {
    // User already has active subscription, just add extra quota
    await c.env.DB.prepare(
      `UPDATE customer_profiles 
       SET extra_quota = COALESCE(extra_quota, 0) + ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).bind(coupon.free_queries, userId).run();
  }

  return c.json({ 
    success: true, 
    queries_added: coupon.free_queries,
    message: `${coupon.free_queries} consulta${coupon.free_queries > 1 ? 's' : ''} adicionada${coupon.free_queries > 1 ? 's' : ''} à sua conta!`
  });
});

export default app;


