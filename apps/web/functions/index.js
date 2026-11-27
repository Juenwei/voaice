import { onRequest } from "firebase-functions/v2/https";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { getRequest, setResponse } from "better-call/node";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

let authInstance = null;

function getAuth() {
  if (authInstance) {
    return authInstance;
  }

  authInstance = betterAuth({
    baseURL:
      process.env.BETTER_AUTH_URL || "https://gaia-capstonekl07-prd.web.app",
    secret: process.env.BETTER_AUTH_SECRET,
    database: new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    user: {
      fields: {
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    session: {
      fields: {
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    account: {
      fields: {
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    verification: {
      fields: {
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      },
    },
    plugins: [
      jwt({
        jwks: {
          keyPairConfig: {
            alg: "EdDSA",
          },
        },
      }),
    ],
    trustedOrigins: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:8000",
      "http://127.0.0.1:8000",
      "https://gaia-capstonekl07-prd.web.app",
      "https://gaia-capstonekl07-prd.firebaseapp.com",
    ],
  });

  return authInstance;
}

/**
 * Firebase Hosting strips all incoming request cookies except `__session`.
 * These helpers pack and unpack Better Auth cookies inside `__session` so all
 * OAuth state and session cookies survive Firebase Hosting's CDN rewrite proxy.
 */
function unpackSessionCookies(cookieHeader) {
  const store = {};
  const passthroughPairs = [];

  if (typeof cookieHeader === "string" && cookieHeader.trim()) {
    for (const part of cookieHeader.split(";")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const name = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();

      if (name === "__session") {
        try {
          const decoded = JSON.parse(
            Buffer.from(val, "base64url").toString("utf8")
          );
          if (decoded && typeof decoded === "object") {
            for (const [k, v] of Object.entries(decoded)) {
              if (typeof v === "string") {
                store[k] = v;
              }
            }
          }
        } catch {
          // Ignore malformed __session cookie
        }
      } else {
        passthroughPairs.push(`${name}=${val}`);
        store[name] = val;
      }
    }
  }

  const allPairs = [
    ...Object.entries(store).map(([k, v]) => `${k}=${v}`),
    ...passthroughPairs.filter((p) => {
      const k = p.slice(0, p.indexOf("="));
      return !(k in store);
    }),
  ];

  return {
    store,
    reconstructedCookieHeader: allPairs.join("; "),
  };
}

function applySetCookiesToSessionStore(setCookieHeaders, store) {
  if (!Array.isArray(setCookieHeaders) || setCookieHeaders.length === 0) {
    return null;
  }

  const updated = { ...store };

  for (const rawCookie of setCookieHeaders) {
    if (typeof rawCookie !== "string" || !rawCookie.trim()) continue;
    const segments = rawCookie.split(";").map((s) => s.trim());
    const first = segments[0];
    const eqIdx = first.indexOf("=");
    if (eqIdx === -1) continue;

    const name = first.slice(0, eqIdx).trim();
    const val = first.slice(eqIdx + 1).trim();
    if (!name || name === "__session") continue;

    const isCleared =
      val === "" ||
      segments.slice(1).some((attr) => {
        const lower = attr.toLowerCase();
        if (lower.startsWith("max-age=")) {
          const maxAge = Number(lower.slice("max-age=".length));
          return !Number.isNaN(maxAge) && maxAge <= 0;
        }
        return false;
      });

    if (isCleared) {
      delete updated[name];
    } else {
      updated[name] = val;
    }
  }

  const keys = Object.keys(updated);
  if (keys.length === 0) {
    return "__session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
  }

  const encoded = Buffer.from(JSON.stringify(updated), "utf8").toString(
    "base64url"
  );
  return `__session=${encoded}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`;
}

export const authServer = onRequest({ cors: true }, async (req, res) => {
  try {
    // 1. Preserve original Firebase Hosting domain so Better Auth validates origin & callbacks properly
    const forwardedHost = req.headers["x-forwarded-host"];
    if (forwardedHost) {
      req.headers.host = String(forwardedHost).split(",")[0].trim();
    }
    const proto =
      String(req.headers["x-forwarded-proto"] || "https")
        .split(",")[0]
        .trim() || "https";
    const host = req.headers.host || "gaia-capstonekl07-prd.web.app";

    // 2. Unpack Better Auth cookies from Firebase Hosting's allowed `__session` cookie
    const { store, reconstructedCookieHeader } = unpackSessionCookies(
      req.headers.cookie
    );
    if (reconstructedCookieHeader) {
      req.headers.cookie = reconstructedCookieHeader;
    }

    // 3. Build Web Request & invoke Better Auth handler
    // Firebase Cloud Functions pre-parses `req.body` and stores the raw Buffer on `req.rawBody`
    const auth = getAuth();
    let webRequest;
    const method = (req.method || "GET").toUpperCase();

    if (
      method !== "GET" &&
      method !== "HEAD" &&
      (req.rawBody !== undefined || req.body !== undefined)
    ) {
      const rawBodyBuffer =
        req.rawBody instanceof Buffer
          ? req.rawBody
          : typeof req.body === "string"
            ? Buffer.from(req.body, "utf8")
            : Buffer.from(JSON.stringify(req.body ?? {}), "utf8");

      const reqHeaders = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v === undefined) continue;
        if (k.toLowerCase() === "content-length") continue;
        if (Array.isArray(v)) {
          v.forEach((item) => reqHeaders.append(k, String(item)));
        } else {
          reqHeaders.set(k, String(v));
        }
      }

      const relativeUrl = req.originalUrl || req.url || "/";
      webRequest = new Request(`${proto}://${host}${relativeUrl}`, {
        method,
        headers: reqHeaders,
        body: rawBodyBuffer,
      });
    } else {
      webRequest = getRequest({
        base: `${proto}://${host}`,
        request: req,
      });
    }

    const webResponse = await auth.handler(webRequest);

    // 4. Mirror all Set-Cookie updates into `__session` so Firebase Hosting CDN forwards them on subsequent requests
    const setCookies =
      typeof webResponse.headers.getSetCookie === "function"
        ? webResponse.headers.getSetCookie()
        : [];
    const sessionCookieHeader = applySetCookiesToSessionStore(
      setCookies,
      store
    );

    const responseHeaders = new Headers(webResponse.headers);
    if (sessionCookieHeader) {
      responseHeaders.append("set-cookie", sessionCookieHeader);
    }
    responseHeaders.set(
      "cache-control",
      "private, no-store, no-cache, must-revalidate"
    );

    const patchedResponse = new Response(webResponse.body, {
      status: webResponse.status,
      statusText: webResponse.statusText,
      headers: responseHeaders,
    });

    await setResponse(res, patchedResponse);
  } catch (err) {
    console.error("[authServer] Unhandled error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Internal Auth Server Error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
});
