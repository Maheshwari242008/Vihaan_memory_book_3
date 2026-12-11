# The Wonderful Story of Vihaan

A responsive React + Vite + TypeScript memory book for Vihaan's first year. The public site reads published chapters and photos from your existing Supabase project; the creator area manages chapter content, photos, homepage settings, birthday content, and Cloudinary uploads.

> **Important:** This project was authored against the schema you described. No live Supabase or Cloudinary credentials were supplied, so live service integration, real login, Edge Function deployment, and a production browser test cannot be verified from this package alone. The app deliberately shows empty/setup states rather than fake memories when the database is unavailable.

## Features

- Public homepage, selectable Heirloom / Starry Night / Sky Blue themes, night-sky chapter navigation, monthly chapters, photo lightbox, memory wall, year slideshow, birthday finale, optional background music.
- Creator email/password login through Supabase Auth, authorization via the existing `is_creator()` function, and a protected dashboard.
- Chapter editing, publication status, multi-image upload, photo metadata, featured/published toggles, safe deletion through an Edge Function, and website/birthday settings.
- Cloudinary signed upload and server-side destroy functions. No service-role key or Cloudinary API secret belongs in browser environment variables.
- Responsive layouts, keyboard lightbox controls, loading/empty/error states, toast feedback, reduced dependency on mock content.

## 1. Prerequisites (Windows)

1. Install the current **Node.js LTS** release from https://nodejs.org/ (npm is included).
2. Install VS Code from https://code.visualstudio.com/.
3. Optional: install Git from https://git-scm.com/.

## 2. Extract and open

Extract `vihaan-memory-book.zip`. In VS Code, choose **File → Open Folder** and select the extracted `vihaan-memory-book` folder. Open **Terminal → New Terminal**.

## 3. Install and configure

In the VS Code terminal (PowerShell):

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` and set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
VITE_CLOUDINARY_CLOUD_NAME=YOUR_CLOUD_NAME
```

Use the publishable key (or legacy anon key) from your existing Supabase project. These `VITE_` variables are visible in the browser bundle, so they must contain public values only. **Never add `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, or private credentials to `.env` or any `VITE_` variable.**

## 4. Run locally

```powershell
npm run dev
```

Open the local URL printed in the terminal, usually http://localhost:5173. Stop the server with `Ctrl+C`.

Optional checks:

```powershell
npm run typecheck
npm run build
```

## 5. Existing Supabase database

This app does **not** create or recreate database tables. It expects these existing tables and columns: `allowed_creators`, `monthly_chapters`, `photos`, `website_settings`, `birthday_settings`, as described in your project brief. It also expects the `is_creator()` function and the existing RLS policies.

Run `supabase/SCHEMA_CHECK.sql` in the Supabase SQL Editor to inspect the current schema without modifying it. Check that `photos.month_id` references `monthly_chapters.id`, and that public select policies expose only published content. Creator operations must remain restricted by RLS. Realtime publication should include `monthly_chapters` and `photos` if you want to use subscriptions; the current public pages also fetch fresh data on navigation/refresh.

**No optional migration is needed if the existing schema matches.** Do not run a table-creation script over the existing project.

## 6. Supabase Edge Functions and secrets

Install the Supabase CLI following its current Windows instructions: https://supabase.com/docs/guides/cli. Then sign in and link to your **existing** project (replace the placeholder project reference):

```powershell
npx supabase login
npx supabase link --project-ref YOUR_EXISTING_PROJECT_REF
```

Set server-side secrets. These are stored by Supabase and are not frontend variables:

```powershell
npx supabase secrets set SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
npx supabase secrets set SUPABASE_ANON_KEY="YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
npx supabase secrets set CLOUDINARY_CLOUD_NAME="YOUR_CLOUD_NAME"
npx supabase secrets set CLOUDINARY_API_KEY="YOUR_CLOUDINARY_API_KEY"
npx supabase secrets set CLOUDINARY_API_SECRET="YOUR_CLOUDINARY_API_SECRET"
```

`CLOUDINARY_UPLOAD_PRESET` is not required by the included signed-upload flow; the Edge Function signs the folder and timestamp parameters. Do not create an unsigned preset for private uploads.

Deploy both functions:

```powershell
npx supabase functions deploy cloudinary-sign-upload
npx supabase functions deploy cloudinary-delete-asset
```

The functions verify the caller's Supabase user and check `allowed_creators` server-side. They use the service-role key only inside the Edge Function runtime. Confirm that your existing RLS policies allow creators to insert/update/delete the intended records, and that public users cannot mutate them.

## 7. Cloudinary upload notes

Images are uploaded to `vihaan-memory-book/month-01` through `month-12` folders. Upload is signed server-side. Current dashboard upload validation accepts image MIME types and files up to 15 MB. A database row is created as a draft after upload so a creator can review it before publishing. Deletion asks the server function to destroy the Cloudinary asset before removing its Supabase record. If Cloudinary deletion succeeds but database cleanup fails, the function reports a cleanup warning and photo ID rather than pretending both steps succeeded.

The homepage and birthday image fields currently accept an image URL, so upload a featured image through your Cloudinary account and paste its secure URL there. The public site will show a decorative cover treatment if no featured image is configured; it does not invent a child photograph.

## 8. Deploy frontend to Vercel

1. Push the extracted project to a private or public Git repository, or import it into Vercel.
2. In Vercel, create a project from the repository. Framework preset: **Vite**; build command `npm run build`; output directory `dist`.
3. Under **Project → Settings → Environment Variables**, add the same three public variables from `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`). Do not add service-role or Cloudinary secret keys to Vercel frontend variables.
4. Redeploy after changing environment variables.
5. In Supabase Auth settings, configure the site URL and allowed redirect URLs to include your Vercel domain. Set the password-reset redirect URL appropriately.
6. Test with one of the creator accounts already allowed by your database. Supabase Auth users must exist; being listed in `allowed_creators` authorizes access but does not automatically create an Auth password.

Vite's SPA fallback is handled by Vercel for standard Vite deployments. If deploying elsewhere, configure all application routes to serve `index.html`.

## Security and data notes

- Only the Supabase publishable/anon key is used in the browser.
- No creator self-registration is provided.
- Creator dashboard access is checked with `is_creator()` and the Edge Functions independently verify `allowed_creators`.
- Do not weaken RLS to make a failing request work. Review policies and table constraints first.
- Public queries filter `is_published = true`. If the existing public RLS policies differ, adjust them safely in your existing database.
- Theme choice is stored in local storage. Music plays only after the visitor clicks the play button.
- For the strongest privacy, do not store sensitive personal details in public captions or notes.

## Known integration boundaries

The supplied prompt did not include actual credentials or a directly inspectable copy of the original HTML preview. Therefore, the implementation uses the written design brief as the reference. Real authentication, database schema compatibility, realtime behavior, Cloudinary credentials/signatures, and Vercel deployment still require testing in your existing project. This README does not claim those external services have been tested.
