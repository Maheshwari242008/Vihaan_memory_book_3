
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// -------------------------------
// CORS CONFIGURATION
// -------------------------------

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// -------------------------------
// JSON RESPONSE HELPER
// -------------------------------

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

// -------------------------------
// SHA1 SIGNATURE GENERATOR
// -------------------------------

async function sha1(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);

  const hash = await crypto.subtle.digest("SHA-1", bytes);

  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// -------------------------------
// MAIN EDGE FUNCTION
// -------------------------------

Deno.serve(async (req: Request) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    // 1. CHECK AUTHORIZATION HEADER

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return json({
        error: "Sign in is required",
      }, 401);
    }

    const token = authHeader.substring(7);

    // 2. READ SUPABASE ENVIRONMENT VARIABLES

    
// SUPABASE CONFIGURATION

const supabaseUrl = Deno.env.get("SUPABASE_URL");

const publishableKeys = JSON.parse(
  Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}"
);

const secretKeys = JSON.parse(
  Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"
);

const anonKey = publishableKeys.default;
const serviceRoleKey = secretKeys.default;

// Validate configuration

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  console.error("Missing Supabase configuration", {
    hasUrl: !!supabaseUrl,
    hasPublishableKey: !!anonKey,
    hasSecretKey: !!serviceRoleKey,
  });

  return json({
    error: "Supabase configuration is incomplete",
  }, 500);
}

    // 3. VERIFY USER SESSION

    const userClient = createClient(
      supabaseUrl,
      anonKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(token);

    if (authError || !user || !user.email) {
      console.error("Authentication failed:", authError?.message);

      return json({
        error: "Invalid or expired login session",
      }, 401);
    }

    // 4. VERIFY AUTHORIZED CREATOR

    const admin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: creator,
      error: creatorError,
    } = await admin
      .from("allowed_creators")
      .select("email")
      .ilike("email", user.email)
      .maybeSingle();

    if (creatorError) {
      console.error("Creator lookup failed:", {
        code: creatorError.code,
        message: creatorError.message,
        details: creatorError.details,
        hint: creatorError.hint,
      });

      return json({
        error: "Creator database lookup failed",
        code: creatorError.code,
      }, 500);
    }

    if (!creator) {
      console.error("Unauthorized creator:", user.email);

      return json({
        error: "Your email is not authorized to upload photos",
      }, 403);
    }

    // 5. READ REQUEST BODY

    let body: { folder?: unknown };

    try {
      body = await req.json();
    } catch {
      return json({
        error: "Invalid JSON request body",
      }, 400);
    }

    const folder = body.folder;

    // 6. VALIDATE CLOUDINARY FOLDER

    if (
      typeof folder !== "string" ||
      !/^vihaan-memory-book\/(homepage|month-\d{2}|birthday)$/.test(folder)
    ) {
      return json({
        error: "Invalid upload folder",
      }, 400);
    }

    // 7. READ CLOUDINARY SECRETS

    const cloudName = Deno.env.get(
      "CLOUDINARY_CLOUD_NAME"
    );

    const apiKey = Deno.env.get(
      "CLOUDINARY_API_KEY"
    );

    const apiSecret = Deno.env.get(
      "CLOUDINARY_API_SECRET"
    );

    if (!cloudName || !apiKey || !apiSecret) {
      console.error("Missing Cloudinary secrets");

      return json({
        error: "Cloudinary configuration is incomplete",
      }, 500);
    }

    // 8. GENERATE CLOUDINARY SIGNATURE

    const timestamp = Math.floor(Date.now() / 1000);

    const params = {
      folder: folder,
      timestamp: String(timestamp),
    };

    const signatureString =
      Object.keys(params)
        .sort()
        .map((key) => {
          return `${key}=${params[key as keyof typeof params]}`;
        })
        .join("&") + apiSecret;

    const signature = await sha1(signatureString);

    // 9. RETURN SIGNED UPLOAD DETAILS

    return json({
      cloud_name: cloudName,
      api_key: apiKey,
      folder: folder,
      timestamp: String(timestamp),
      signature: signature,
    });

  } catch (error) {
    console.error("Unexpected Edge Function error:", error);

    return json({
      error: "Unexpected upload signing error",
    }, 500);
  }
});
