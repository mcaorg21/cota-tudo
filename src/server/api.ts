import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import db from "./db.js";
import {
  authMiddleware,
  SESSION_COOKIE,
  getGoogleOAuthUrl,
  exchangeGoogleCode,
  getGoogleUserInfo,
} from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve(__dirname, "../../uploads");

async function ensureUploadsDir(subDir: string) {
  const dir = path.join(UPLOADS_DIR, subDir);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

const api = new Hono();

function getBaseUrl(c: any): string {
  const proto = c.req.header("x-forwarded-proto") || "http";
  const host = c.req.header("x-forwarded-host") || c.req.header("host") || "localhost:3000";
  return `${proto}://${host}`;
}

// Auth endpoints
api.get("/oauth/google/redirect_url", async (c) => {
  const baseUrl = getBaseUrl(c);
  const redirectUri = `${baseUrl}/auth/callback`;
  const redirectUrl = getGoogleOAuthUrl(redirectUri);
  return c.json({ redirectUrl }, 200);
});

api.post("/sessions", async (c) => {
  try {
    const body = await c.req.json();

    if (!body.code) {
      return c.json({ error: "No authorization code provided" }, 400);
    }

    const baseUrl = getBaseUrl(c);
    const redirectUri = `${baseUrl}/auth/callback`;

    let tokens;
    try {
      tokens = await exchangeGoogleCode(body.code, redirectUri);
    } catch (exchangeError) {
      console.error("Failed to exchange code:", exchangeError);
      return c.json(
        { error: "Authentication failed", message: "Unable to complete login. Please try again." },
        401
      );
    }

    const googleUser = await getGoogleUserInfo(tokens.access_token);
    const googleSub = googleUser.sub as string;
    const email = googleUser.email as string;

    // Upsert user
    const userResult = await db.query(
      `INSERT INTO users (id, email, google_sub, google_user_data, last_signed_in_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (google_sub) DO UPDATE SET
         email = EXCLUDED.email,
         google_user_data = EXCLUDED.google_user_data,
         last_signed_in_at = NOW(),
         updated_at = NOW()
       RETURNING id, email, google_user_data`,
      [crypto.randomUUID(), email, googleSub, JSON.stringify(googleUser)]
    );

    const user = userResult.rows[0];
    const sessionToken = crypto.randomUUID();

    await db.query(
      `INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '60 days')`,
      [sessionToken, user.id]
    );

    setCookie(c, SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      path: "/",
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 24 * 60 * 60,
    });

    // Create customer profile if not exists
    try {
      const existingProfile = await db.query(
        "SELECT id FROM customer_profiles WHERE user_id = $1",
        [user.id]
      );

      if (existingProfile.rows.length === 0) {
        await db.query(
          `INSERT INTO customer_profiles (user_id, email, subscription_status) VALUES ($1, $2, 'pending')`,
          [user.id, email]
        );
      } else {
        await db.query(
          `UPDATE customer_profiles SET email = $1, updated_at = NOW() WHERE user_id = $2`,
          [email, user.id]
        );
      }
    } catch (error) {
      console.error("Error creating customer profile:", error);
    }

    return c.json({ success: true }, 200);
  } catch (error) {
    console.error("Error in /sessions:", error);
    return c.json(
      { error: "Failed to authenticate", message: error instanceof Error ? error.message : "Unknown error" },
      500
    );
  }
});

api.get("/users/me", authMiddleware, async (c) => {
  return c.json(c.get("user"));
});

api.get("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);

  if (token) {
    await db.query("DELETE FROM sessions WHERE token = $1", [token]);
  }

  setCookie(c, SESSION_COOKIE, "", {
    httpOnly: true,
    path: "/",
    sameSite: "Lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Customer profile endpoints
const CustomerProfileSchema = z.object({
  customer_type: z.enum(["individual", "business"]).optional(),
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

function getNextMonday(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + daysUntilMonday);
  nextMonday.setHours(0, 0, 0, 0);
  return nextMonday;
}

api.get("/profile", authMiddleware, async (c) => {
  const user = c.get("user")!;

  let result = await db.query("SELECT * FROM customer_profiles WHERE user_id = $1", [user.id]);
  let profile = result.rows[0] as any;

  if (!profile) {
    await db.query(
      `INSERT INTO customer_profiles (user_id, email, subscription_status) VALUES ($1, $2, 'pending')`,
      [user.id, user.email]
    );
    result = await db.query("SELECT * FROM customer_profiles WHERE user_id = $1", [user.id]);
    profile = result.rows[0] as any;
  } else {
    await db.query(
      `UPDATE customer_profiles SET email = $1, updated_at = NOW() WHERE user_id = $2`,
      [user.email, user.id]
    );
  }

  if (profile && profile.subscription_status === "active") {
    const extraQuota = profile.extra_quota || 0;

    if (profile.subscription_plan === "one_time") {
      const countResult = await db.query(
        "SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1",
        [user.id]
      );
      const totalCount = parseInt(countResult.rows[0]?.count || "0");
      const totalLimit = 1 + extraQuota;

      return c.json({
        ...profile,
        quota: { limit: totalLimit, used: totalCount, remaining: Math.max(0, totalLimit - totalCount), extra_quota: extraQuota, type: "lifetime" },
      });
    } else if (profile.subscription_plan === "coupon") {
      const countResult = await db.query(
        "SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1",
        [user.id]
      );
      const totalCount = parseInt(countResult.rows[0]?.count || "0");
      const totalLimit = extraQuota;

      return c.json({
        ...profile,
        quota: { limit: totalLimit, used: totalCount, remaining: Math.max(0, totalLimit - totalCount), extra_quota: extraQuota, type: "lifetime" },
      });
    } else {
      const weeklyLimit = profile.subscription_plan === "gold" ? 5 : 3;
      const now = new Date();
      const dayOfWeek = now.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - daysToMonday);
      weekStart.setHours(0, 0, 0, 0);

      const countResult = await db.query(
        "SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1 AND created_at >= $2",
        [user.id, weekStart.toISOString()]
      );
      const weeklyCount = parseInt(countResult.rows[0]?.count || "0");
      const totalLimit = weeklyLimit + extraQuota;

      return c.json({
        ...profile,
        quota: {
          limit: totalLimit, used: weeklyCount, remaining: Math.max(0, totalLimit - weeklyCount),
          extra_quota: extraQuota, next_reset: getNextMonday().toISOString(), type: "weekly",
        },
      });
    }
  }

  return c.json(profile);
});

api.post("/profile", authMiddleware, zValidator("json", CustomerProfileSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid("json");

  const existing = await db.query("SELECT id FROM customer_profiles WHERE user_id = $1", [user.id]);

  if (existing.rows.length > 0) {
    await db.query(
      `UPDATE customer_profiles
       SET customer_type = $1, full_name = $2, tax_id = $3, company_name = $4, phone = $5,
           cep = $6, street = $7, number = $8, complement = $9, neighborhood = $10, city = $11, state = $12,
           updated_at = NOW()
       WHERE user_id = $13`,
      [
        data.customer_type || null, data.full_name || null, data.tax_id || null,
        data.company_name || null, data.phone || null, data.cep || null,
        data.street || null, data.number || null, data.complement || null,
        data.neighborhood || null, data.city || null, data.state || null, user.id,
      ]
    );
  } else {
    await db.query(
      `INSERT INTO customer_profiles (user_id, customer_type, full_name, tax_id, company_name, phone,
                                      cep, street, number, complement, neighborhood, city, state, subscription_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')`,
      [
        user.id, data.customer_type || null, data.full_name || null, data.tax_id || null,
        data.company_name || null, data.phone || null, data.cep || null,
        data.street || null, data.number || null, data.complement || null,
        data.neighborhood || null, data.city || null, data.state || null,
      ]
    );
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

api.get("/delivery-addresses", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const result = await db.query(
    "SELECT * FROM delivery_addresses WHERE user_id = $1 ORDER BY created_at DESC",
    [user.id]
  );
  return c.json(result.rows);
});

api.post("/delivery-addresses", authMiddleware, zValidator("json", DeliveryAddressSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid("json");

  const result = await db.query(
    `INSERT INTO delivery_addresses (user_id, address_name, cep, street, number, complement, neighborhood, city, state)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [user.id, data.address_name || null, data.cep, data.street, data.number, data.complement || null, data.neighborhood, data.city, data.state]
  );

  return c.json({ id: result.rows[0].id, success: true });
});

// Quotation request endpoints
const QuotationRequestSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  delivery_address_id: z.number().optional(),
  new_delivery_address: DeliveryAddressSchema.optional(),
});

api.get("/requests", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const result = await db.query(
    "SELECT * FROM quotation_requests WHERE user_id = $1 ORDER BY created_at DESC",
    [user.id]
  );
  return c.json(result.rows);
});

api.get("/requests/:id", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const id = c.req.param("id");

  const reqResult = await db.query(
    "SELECT * FROM quotation_requests WHERE id = $1 AND user_id = $2",
    [id, user.id]
  );
  const request = reqResult.rows[0] as any;

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  const filesResult = await db.query(
    "SELECT * FROM uploaded_files WHERE quotation_request_id = $1",
    [id]
  );

  const quotesResult = await db.query(
    "SELECT * FROM quotes WHERE quotation_request_id = $1 ORDER BY price ASC",
    [id]
  );

  let deliveryAddress = null;
  if (request.delivery_address_id) {
    const addrResult = await db.query("SELECT * FROM delivery_addresses WHERE id = $1", [request.delivery_address_id]);
    deliveryAddress = addrResult.rows[0] || null;
  }

  return c.json({ ...request, files: filesResult.rows, quotes: quotesResult.rows, delivery_address: deliveryAddress });
});

api.post("/requests", authMiddleware, zValidator("json", QuotationRequestSchema), async (c) => {
  const user = c.get("user")!;
  const data = c.req.valid("json");

  const profileResult = await db.query(
    "SELECT subscription_status, subscription_plan, extra_quota FROM customer_profiles WHERE user_id = $1",
    [user.id]
  );
  const profile = profileResult.rows[0] as any;

  if (!profile || profile.subscription_status !== "active") {
    return c.json({ error: "Active subscription required" }, 403);
  }

  const extraQuota = profile.extra_quota || 0;

  if (profile.subscription_plan === "one_time") {
    const countResult = await db.query("SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1", [user.id]);
    const totalCount = parseInt(countResult.rows[0]?.count || "0");
    const totalLimit = 1 + extraQuota;
    if (totalCount >= totalLimit) {
      return c.json({
        error: "Quota exceeded",
        message: "Você já utilizou sua cotação do Plano Avulso. Para criar mais cotações, faça upgrade para o Plano Prata ou Ouro.",
        limit: totalLimit, used: totalCount,
      }, 403);
    }
  } else if (profile.subscription_plan === "coupon") {
    const countResult = await db.query("SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1", [user.id]);
    const totalCount = parseInt(countResult.rows[0]?.count || "0");
    const totalLimit = extraQuota;
    if (totalCount >= totalLimit) {
      return c.json({
        error: "Quota exceeded",
        message: "Você já utilizou todas as consultas do seu cupom. Para criar mais cotações, escolha um plano.",
        limit: totalLimit, used: totalCount,
      }, 403);
    }
  } else {
    const weeklyLimit = profile.subscription_plan === "gold" ? 5 : 3;
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - daysToMonday);
    weekStart.setHours(0, 0, 0, 0);

    const countResult = await db.query(
      "SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1 AND created_at >= $2",
      [user.id, weekStart.toISOString()]
    );
    const weeklyCount = parseInt(countResult.rows[0]?.count || "0");
    const totalLimit = weeklyLimit + extraQuota;

    if (weeklyCount >= totalLimit) {
      return c.json({
        error: "Weekly quota exceeded",
        message: `Você atingiu o limite de ${totalLimit} cotações ${extraQuota > 0 ? "(incluindo " + extraQuota + " extras)" : ""} nesta semana. O limite será renovado na próxima segunda-feira.`,
        weeklyLimit, weeklyCount, totalLimit, nextReset: getNextMonday().toISOString(),
      }, 403);
    }
  }

  let deliveryAddressId = data.delivery_address_id || null;

  if (data.new_delivery_address) {
    const addrResult = await db.query(
      `INSERT INTO delivery_addresses (user_id, address_name, cep, street, number, complement, neighborhood, city, state)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        user.id, data.new_delivery_address.address_name || null,
        data.new_delivery_address.cep, data.new_delivery_address.street,
        data.new_delivery_address.number, data.new_delivery_address.complement || null,
        data.new_delivery_address.neighborhood, data.new_delivery_address.city,
        data.new_delivery_address.state,
      ]
    );
    deliveryAddressId = addrResult.rows[0].id;
  }

  const result = await db.query(
    `INSERT INTO quotation_requests (user_id, title, description, status, delivery_address_id)
     VALUES ($1, $2, $3, 'pending', $4) RETURNING id`,
    [user.id, data.title, data.description || null, deliveryAddressId]
  );

  return c.json({ id: result.rows[0].id, success: true });
});

api.patch("/requests/:id/select-quote", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const id = c.req.param("id");
  const body = await c.req.json();

  const reqResult = await db.query(
    "SELECT * FROM quotation_requests WHERE id = $1 AND user_id = $2",
    [id, user.id]
  );
  if (reqResult.rows.length === 0) {
    return c.json({ error: "Request not found" }, 404);
  }

  await db.query(
    `UPDATE quotation_requests SET selected_quote_id = $1, status = 'closed', updated_at = NOW() WHERE id = $2`,
    [body.quote_id, id]
  );

  return c.json({ success: true });
});

// File upload/download endpoints
api.post("/requests/:id/files", authMiddleware, async (c) => {
  const user = c.get("user")!;
  const requestId = c.req.param("id");

  const reqResult = await db.query(
    "SELECT * FROM quotation_requests WHERE id = $1 AND user_id = $2",
    [requestId, user.id]
  );
  if (reqResult.rows.length === 0) {
    return c.json({ error: "Request not found" }, 404);
  }

  const formData = await c.req.formData();
  const file = formData.get("file") as File;
  if (!file) {
    return c.json({ error: "No file provided" }, 400);
  }

  const fileKey = `requests/${requestId}/${Date.now()}-${file.name}`;
  const dir = await ensureUploadsDir(`requests/${requestId}`);
  const filePath = path.join(UPLOADS_DIR, fileKey);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);

  const result = await db.query(
    `INSERT INTO uploaded_files (quotation_request_id, filename, file_key, file_size, content_type)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [requestId, file.name, fileKey, file.size, file.type]
  );

  return c.json({ id: result.rows[0].id, success: true });
});

api.get("/files/:id", authMiddleware, async (c) => {
  const fileId = c.req.param("id");

  const result = await db.query("SELECT * FROM uploaded_files WHERE id = $1", [fileId]);
  const file = result.rows[0] as any;
  if (!file) {
    return c.json({ error: "File not found" }, 404);
  }

  const filePath = path.join(UPLOADS_DIR, file.file_key);
  try {
    const data = await fs.readFile(filePath);
    return new Response(data, {
      headers: {
        "Content-Type": file.content_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${file.filename}"`,
      },
    });
  } catch {
    return c.json({ error: "File not found in storage" }, 404);
  }
});

// Admin authentication middleware
const adminAuthMiddleware = async (c: any, next: any) => {
  const adminSession = getCookie(c, "admin_session_token");
  if (!adminSession) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const result = await db.query(
    "SELECT id, email, name FROM admin_users WHERE id = $1 AND is_active = true",
    [adminSession]
  );
  if (result.rows.length === 0) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("admin", result.rows[0]);
  await next();
};

// Admin login
api.post("/admin/login", async (c) => {
  const body = await c.req.json();
  const { email, password } = body;

  if (!email || !password) {
    return c.json({ error: "Email and password required" }, 400);
  }

  const result = await db.query(
    "SELECT * FROM admin_users WHERE email = $1 AND is_active = true",
    [email]
  );
  const admin = result.rows[0] as any;

  if (!admin) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const validPassword = await bcrypt.compare(password, admin.password_hash);
  if (!validPassword) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  setCookie(c, "admin_session_token", admin.id.toString(), {
    httpOnly: true,
    path: "/",
    sameSite: "Lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 24 * 60 * 60,
  });

  return c.json({ success: true });
});

api.post("/admin/logout", async (c) => {
  setCookie(c, "admin_session_token", "", {
    httpOnly: true,
    path: "/",
    sameSite: "Lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return c.json({ success: true });
});

api.get("/admin/check", adminAuthMiddleware, async (c) => {
  return c.json({ authenticated: true });
});

// Admin get all requests
api.get("/admin/requests", adminAuthMiddleware, async (c) => {
  const result = await db.query(
    `SELECT qr.*, cp.customer_type, cp.full_name, cp.company_name, cp.tax_id, cp.phone, cp.email as customer_email
     FROM quotation_requests qr
     LEFT JOIN customer_profiles cp ON qr.user_id = cp.user_id
     ORDER BY qr.created_at DESC`
  );
  return c.json(result.rows);
});

// Admin get request detail
api.get("/admin/requests/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");

  const reqResult = await db.query(
    `SELECT qr.*, cp.customer_type, cp.full_name, cp.company_name, cp.phone,
            cp.cep, cp.street, cp.number, cp.complement, cp.neighborhood, cp.city, cp.state, cp.tax_id, cp.email as customer_email
     FROM quotation_requests qr
     LEFT JOIN customer_profiles cp ON qr.user_id = cp.user_id
     WHERE qr.id = $1`,
    [id]
  );
  const request = reqResult.rows[0] as any;

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  const filesResult = await db.query(
    "SELECT * FROM uploaded_files WHERE quotation_request_id = $1",
    [id]
  );
  const quotesResult = await db.query(
    "SELECT * FROM quotes WHERE quotation_request_id = $1 ORDER BY price ASC",
    [id]
  );

  let deliveryAddress = null;
  if (request.delivery_address_id) {
    const addrResult = await db.query("SELECT * FROM delivery_addresses WHERE id = $1", [request.delivery_address_id]);
    deliveryAddress = addrResult.rows[0] || null;
  }

  return c.json({ ...request, files: filesResult.rows, quotes: quotesResult.rows, delivery_address: deliveryAddress });
});

// Admin update request status
api.patch("/admin/requests/:id/status", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();

  if (body.status === "cancelled" && !body.cancellation_reason) {
    return c.json({ error: "Cancellation reason is required" }, 400);
  }

  await db.query(
    `UPDATE quotation_requests SET status = $1, cancellation_reason = $2, updated_at = NOW() WHERE id = $3`,
    [body.status, body.cancellation_reason || null, id]
  );

  return c.json({ success: true });
});

// Admin update response deadline
api.patch("/admin/requests/:id/deadline", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();

  if (!body.response_deadline_days || body.response_deadline_days < 1 || body.response_deadline_days > 30) {
    return c.json({ error: "Response deadline must be between 1 and 30 days" }, 400);
  }

  await db.query(
    `UPDATE quotation_requests SET response_deadline_days = $1, updated_at = NOW() WHERE id = $2`,
    [body.response_deadline_days, id]
  );

  return c.json({ success: true });
});

// Admin add quote
api.post("/admin/requests/:id/quotes", adminAuthMiddleware, async (c) => {
  const requestId = c.req.param("id");

  const countResult = await db.query(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = $1",
    [requestId]
  );
  if (parseInt(countResult.rows[0]?.count || "0") >= 3) {
    return c.json({ error: "Maximum 3 quotes allowed per request" }, 400);
  }

  const formData = await c.req.formData();
  const supplierName = formData.get("supplier_name") as string;
  const price = parseFloat(formData.get("price") as string);
  const deliveryDays = formData.get("delivery_days") ? parseInt(formData.get("delivery_days") as string) : null;
  const conditions = formData.get("conditions") as string | null;
  const file = formData.get("file") as File | null;

  if (!supplierName || !price) {
    return c.json({ error: "Supplier name and price are required" }, 400);
  }

  let fileKey = null;
  let filename = null;
  let fileSize = null;
  let contentType = null;

  if (file) {
    fileKey = `quotes/${requestId}/${Date.now()}-${file.name}`;
    filename = file.name;
    fileSize = file.size;
    contentType = file.type;

    await ensureUploadsDir(`quotes/${requestId}`);
    const filePath = path.join(UPLOADS_DIR, fileKey);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);
  }

  await db.query(
    `INSERT INTO quotes (quotation_request_id, supplier_name, price, delivery_days, conditions, file_key, filename, file_size, content_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [requestId, supplierName, price, deliveryDays, conditions, fileKey, filename, fileSize, contentType]
  );

  const allCountResult = await db.query(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = $1",
    [requestId]
  );
  if (parseInt(allCountResult.rows[0]?.count || "0") > 0) {
    await db.query(
      `UPDATE quotation_requests SET status = 'quotes_received', updated_at = NOW() WHERE id = $1`,
      [requestId]
    );
  }

  return c.json({ success: true });
});

// Admin get all users with profiles
api.get("/admin/users", adminAuthMiddleware, async (c) => {
  const result = await db.query("SELECT * FROM customer_profiles ORDER BY created_at DESC");

  const usersWithQuota = await Promise.all(
    result.rows.map(async (user: any) => {
      if (user.subscription_status === "active") {
        const extraQuota = user.extra_quota || 0;

        if (user.subscription_plan === "one_time") {
          const countResult = await db.query("SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1", [user.user_id]);
          const totalCount = parseInt(countResult.rows[0]?.count || "0");
          const totalLimit = 1 + extraQuota;
          return { ...user, quota: { limit: totalLimit, used: totalCount, remaining: Math.max(0, totalLimit - totalCount), extra_quota: extraQuota, type: "lifetime" } };
        } else if (user.subscription_plan === "coupon") {
          const countResult = await db.query("SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1", [user.user_id]);
          const totalCount = parseInt(countResult.rows[0]?.count || "0");
          const totalLimit = extraQuota;
          return { ...user, quota: { limit: totalLimit, used: totalCount, remaining: Math.max(0, totalLimit - totalCount), extra_quota: extraQuota, type: "lifetime" } };
        } else {
          const weeklyLimit = user.subscription_plan === "gold" ? 5 : 3;
          const now = new Date();
          const dayOfWeek = now.getDay();
          const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - daysToMonday);
          weekStart.setHours(0, 0, 0, 0);

          const countResult = await db.query(
            "SELECT COUNT(*) as count FROM quotation_requests WHERE user_id = $1 AND created_at >= $2",
            [user.user_id, weekStart.toISOString()]
          );
          const weeklyCount = parseInt(countResult.rows[0]?.count || "0");
          const totalLimit = weeklyLimit + extraQuota;
          return { ...user, quota: { limit: totalLimit, used: weeklyCount, remaining: Math.max(0, totalLimit - weeklyCount), extra_quota: extraQuota, type: "weekly" } };
        }
      }
      return user;
    })
  );

  return c.json(usersWithQuota);
});

// Admin update user subscription
api.patch("/admin/users/:userId/subscription", adminAuthMiddleware, async (c) => {
  const userId = c.req.param("userId");
  const body = await c.req.json();

  const profileResult = await db.query("SELECT * FROM customer_profiles WHERE user_id = $1", [userId]);
  if (profileResult.rows.length === 0) {
    await db.query(`INSERT INTO customer_profiles (user_id, subscription_status) VALUES ($1, 'pending')`, [userId]);
  }

  if (body.action === "activate") {
    const startDate = new Date().toISOString();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const plan = body.plan || "silver";
    await db.query(
      `UPDATE customer_profiles SET subscription_status = 'active', subscription_plan = $1, subscription_start_date = $2, subscription_end_date = $3, updated_at = NOW() WHERE user_id = $4`,
      [plan, startDate, endDate.toISOString(), userId]
    );
  } else if (body.action === "reactivate") {
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const plan = body.plan || "silver";
    await db.query(
      `UPDATE customer_profiles SET subscription_status = 'active', subscription_plan = $1, subscription_end_date = $2, updated_at = NOW() WHERE user_id = $3`,
      [plan, endDate.toISOString(), userId]
    );
  } else if (body.action === "update_plan") {
    const plan = body.plan || "silver";
    await db.query(`UPDATE customer_profiles SET subscription_plan = $1, updated_at = NOW() WHERE user_id = $2`, [plan, userId]);
  } else if (body.action === "cancel") {
    await db.query(`UPDATE customer_profiles SET subscription_status = 'cancelled', updated_at = NOW() WHERE user_id = $1`, [userId]);
  } else if (body.action === "add_extra_quota") {
    const amount = body.amount || 1;
    await db.query(`UPDATE customer_profiles SET extra_quota = COALESCE(extra_quota, 0) + $1, updated_at = NOW() WHERE user_id = $2`, [amount, userId]);
  } else if (body.action === "remove_extra_quota") {
    const amount = body.amount || 1;
    await db.query(`UPDATE customer_profiles SET extra_quota = GREATEST(0, COALESCE(extra_quota, 0) - $1), updated_at = NOW() WHERE user_id = $2`, [amount, userId]);
  } else if (body.action === "set_extra_quota") {
    const amount = body.amount || 0;
    await db.query(`UPDATE customer_profiles SET extra_quota = $1, updated_at = NOW() WHERE user_id = $2`, [amount, userId]);
  }

  return c.json({ success: true });
});

// Download quote file
api.get("/quotes/:id/file", authMiddleware, async (c) => {
  const quoteId = c.req.param("id");

  const result = await db.query("SELECT * FROM quotes WHERE id = $1", [quoteId]);
  const quote = result.rows[0] as any;

  if (!quote || !quote.file_key) {
    return c.json({ error: "Quote file not found" }, 404);
  }

  const filePath = path.join(UPLOADS_DIR, quote.file_key);
  try {
    const data = await fs.readFile(filePath);
    return new Response(data, {
      headers: {
        "Content-Type": quote.content_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${quote.filename}"`,
      },
    });
  } catch {
    return c.json({ error: "File not found in storage" }, 404);
  }
});

// Admin delete quote
api.delete("/admin/quotes/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");

  const result = await db.query("SELECT quotation_request_id, file_key FROM quotes WHERE id = $1", [id]);
  const quote = result.rows[0] as any;

  if (!quote) {
    return c.json({ error: "Quote not found" }, 404);
  }

  if (quote.file_key) {
    try {
      await fs.unlink(path.join(UPLOADS_DIR, quote.file_key));
    } catch (error) {
      console.error("Failed to delete quote file:", error);
    }
  }

  await db.query("DELETE FROM quotes WHERE id = $1", [id]);

  const countResult = await db.query(
    "SELECT COUNT(*) as count FROM quotes WHERE quotation_request_id = $1",
    [quote.quotation_request_id]
  );
  if (parseInt(countResult.rows[0]?.count || "0") === 0) {
    await db.query(
      `UPDATE quotation_requests SET status = 'under_evaluation', updated_at = NOW() WHERE id = $1`,
      [quote.quotation_request_id]
    );
  }

  return c.json({ success: true });
});

// Admin coupon management
api.get("/admin/coupons", adminAuthMiddleware, async (c) => {
  const result = await db.query(`
    SELECT c.*, COUNT(cr.id) as uses_count
    FROM coupons c
    LEFT JOIN coupon_redemptions cr ON c.id = cr.coupon_id
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `);
  return c.json(result.rows);
});

api.post("/admin/coupons", adminAuthMiddleware, async (c) => {
  const body = await c.req.json();
  await db.query(
    `INSERT INTO coupons (code, description, max_uses, free_queries, valid_until, is_active)
     VALUES ($1, $2, $3, $4, $5, true)`,
    [body.code, body.description || null, body.max_uses, body.free_queries, body.valid_until]
  );
  return c.json({ success: true });
});

api.put("/admin/coupons/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
  await db.query(
    `UPDATE coupons SET description = $1, max_uses = $2, free_queries = $3, valid_until = $4, is_active = $5, updated_at = NOW() WHERE id = $6`,
    [body.description || null, body.max_uses, body.free_queries, body.valid_until, body.is_active ? true : false, id]
  );
  return c.json({ success: true });
});

api.delete("/admin/coupons/:id", adminAuthMiddleware, async (c) => {
  const id = c.req.param("id");
  await db.query("DELETE FROM coupon_redemptions WHERE coupon_id = $1", [id]);
  await db.query("DELETE FROM coupons WHERE id = $1", [id]);
  return c.json({ success: true });
});

// User coupon redemption
api.post("/coupons/redeem", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: "Unauthorized" }, 401);
  const userId = user.id;
  const body = await c.req.json();
  const code = body.code?.toUpperCase();

  if (!code) return c.json({ error: "Código do cupom é obrigatório" }, 400);

  const couponResult = await db.query("SELECT * FROM coupons WHERE code = $1 AND is_active = true", [code]);
  const coupon = couponResult.rows[0] as any;

  if (!coupon) return c.json({ error: "Cupom inválido ou inativo" }, 400);
  if (new Date(coupon.valid_until) < new Date()) return c.json({ error: "Este cupom expirou" }, 400);

  const existingResult = await db.query(
    "SELECT id FROM coupon_redemptions WHERE coupon_id = $1 AND user_id = $2",
    [coupon.id, userId]
  );
  if (existingResult.rows.length > 0) return c.json({ error: "Você já utilizou este cupom" }, 400);

  const usesResult = await db.query("SELECT COUNT(*) as count FROM coupon_redemptions WHERE coupon_id = $1", [coupon.id]);
  const usesCount = parseInt(usesResult.rows[0]?.count || "0");
  if (usesCount >= coupon.max_uses) return c.json({ error: "Este cupom atingiu o limite de usos" }, 400);

  await db.query(
    `INSERT INTO coupon_redemptions (coupon_id, user_id, queries_granted) VALUES ($1, $2, $3)`,
    [coupon.id, userId, coupon.free_queries]
  );

  const profileResult = await db.query(
    "SELECT subscription_status, subscription_plan, extra_quota FROM customer_profiles WHERE user_id = $1",
    [userId]
  );
  const profile = profileResult.rows[0] as any;

  if (!profile || profile.subscription_status !== "active") {
    const startDate = new Date().toISOString();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 3);
    await db.query(
      `UPDATE customer_profiles SET subscription_status = 'active', subscription_plan = 'coupon',
       subscription_start_date = $1, subscription_end_date = $2,
       extra_quota = COALESCE(extra_quota, 0) + $3, updated_at = NOW() WHERE user_id = $4`,
      [startDate, endDate.toISOString(), coupon.free_queries, userId]
    );
  } else {
    await db.query(
      `UPDATE customer_profiles SET extra_quota = COALESCE(extra_quota, 0) + $1, updated_at = NOW() WHERE user_id = $2`,
      [coupon.free_queries, userId]
    );
  }

  return c.json({
    success: true,
    queries_added: coupon.free_queries,
    message: `${coupon.free_queries} consulta${coupon.free_queries > 1 ? "s" : ""} adicionada${coupon.free_queries > 1 ? "s" : ""} à sua conta!`,
  });
});

export default api;
