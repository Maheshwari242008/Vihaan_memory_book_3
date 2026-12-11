
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// CORS CONFIGURATION
// =====================================

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// =====================================
// JSON RESPONSE
// =====================================

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
    },
  });
}

// =====================================
// SHA1 SIGNATURE
// =====================================

async function sha1(value: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// =====================================
// MAIN EDGE FUNCTION
// =====================================

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    // 1. VERIFY AUTHORIZATION HEADER

    const auth = req.headers.get("Authorization");

    if (!auth?.startsWith("Bearer ")) {
      return json({ error: "Sign in is required" }, 401);
    }

    const token = auth.slice(7);

    // 2. SUPABASE CONFIGURATION (NEW API KEYS)

    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    const publishableKeys = JSON.parse(
      Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}"
    );

    const secretKeys = JSON.parse(
      Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"
    );

    const anonKey = publishableKeys.default;
    const serviceRoleKey = secretKeys.default;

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
      error: userError,
    } = await userClient.auth.getUser(token);

    if (userError || !user?.email) {
      console.error("Authentication failed:", userError?.message);

      return json({
        error: "Invalid or expired login session",
      }, 401);
    }

    // 4. CREATE ADMIN CLIENT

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

    // 5. VERIFY AUTHORIZED CREATOR

    const {
      data: allowed,
      error: allowedError,
    } = await admin
      .from("allowed_creators")
      .select("email")
      .ilike("email", user.email)
      .maybeSingle();

    if (allowedError) {
      console.error("Creator lookup failed:", {
        code: allowedError.code,
        message: allowedError.message,
        details: allowedError.details,
        hint: allowedError.hint,
      });

      return json({
        error: "Creator database lookup failed",
      }, 500);
    }

    if (!allowed) {
      return json({
        error: "You are not authorized to delete photos",
      }, 403);
    }

    // 6. READ REQUEST BODY

    let body: {
      public_id?: unknown;
      photo_id?: unknown;
    };

    try {
      body = await req.json();
    } catch {
      return json({
        error: "Invalid JSON request body",
      }, 400);
    }

    const { public_id, photo_id } = body;

    if (
      typeof public_id !== "string" ||
      typeof photo_id !== "string" ||
      !public_id.trim() ||
      !photo_id.trim()
    ) {
      return json({
        error: "photo_id and public_id are required",
      }, 400);
    }

    // 7. VERIFY PHOTO DATABASE RECORD

    const {
      data: photo,
      error: photoError,
    } = await admin
      .from("photos")
      .select("id, cloudinary_public_id")
      .eq("id", photo_id)
      .maybeSingle();

    if (photoError) {
      console.error("Photo lookup failed:", photoError.message);

      return json({
        error: "Could not verify photo record",
      }, 500);
    }

    if (!photo || photo.cloudinary_public_id !== public_id) {
      return json({
        error: "Photo record does not match the requested asset",
      }, 404);
    }

    // 8. CLOUDINARY CONFIGURATION

    const cloud = Deno.env.get("CLOUDINARY_CLOUD_NAME");
    const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
    const secret = Deno.env.get("CLOUDINARY_API_SECRET");

    if (!cloud || !apiKey || !secret) {
      console.error("Cloudinary configuration is incomplete");

      return json({
        error: "Cloudinary server secrets are not configured",
      }, 500);
    }

    // 9. GENERATE CLOUDINARY SIGNATURE

    const timestamp = String(
      Math.floor(Date.now() / 1000)
    );

    const params = {
      invalidate: "true",
      public_id: public_id,
      timestamp: timestamp,
    };

    const signatureString =
      Object.keys(params)
        .sort()
        .map(
          (key) =>
            `${key}=${params[key as keyof typeof params]}`
        )
        .join("&") + secret;

    const signature = await sha1(signatureString);

    // 10. SEND DELETE REQUEST TO CLOUDINARY

    const form = new URLSearchParams({
      public_id: public_id,
      timestamp: timestamp,
      api_key: apiKey,
      signature: signature,
      invalidate: "true",
    });

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloud}/image/destroy`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form,
      }
    );

    const result = await response.json();

    if (
      !response.ok ||
      (result.result !== "ok" && result.result !== "not found")
    ) {
      console.error("Cloudinary deletion failed:", result);

      return json({
        error:
          result.error?.message ||
          `Cloudinary deletion failed: ${result.result || response.status}`,
      }, 502);
    }

    // 11. DELETE PHOTO DATABASE RECORD

    const {
      error: deleteError,
    } = await admin
      .from("photos")
      .delete()
      .eq("id", photo_id);

    if (deleteError) {
      console.error("Database deletion failed:", {
        code: deleteError.code,
        message: deleteError.message,
        details: deleteError.details,
      });

      return json({
        error: "Cloudinary asset deleted but database cleanup failed",
        photo_id: photo_id,
        cleanup_required: true,
      }, 500);
    }

    // 12. SUCCESS RESPONSE

    console.log("Photo successfully deleted:", public_id);

    return json({
      success: true,
      message: "Photo deleted successfully",
      photo_id: photo_id,
    });

  } catch (error) {
    console.error("Unexpected deletion error:", error);

    return json({
      error:
        error instanceof Error
          ? error.message
          : "Unexpected deletion error",
    }, 500);
  }
});
