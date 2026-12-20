import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { getSiteSettings, saveSiteSettings } from "@/lib/content/settings";
import { okJson, serverError, zodFail } from "@/lib/shared/http";

const friendSchema = z.object({
  name: z.string().trim().min(1).max(40),
  desc: z.string().trim().max(160).default(""),
  url: z.string().trim().url().max(300),
});

const patchSchema = z
  .object({
    title: z.string().trim().min(1).max(40),
    tagline: z.string().trim().max(80),
    description: z.string().trim().max(300),
    authorName: z.string().trim().min(1).max(40),
    authorBio: z.string().trim().max(300),
    email: z.union([z.string().trim().email().max(120), z.literal("")]),
    github: z.union([z.string().trim().url().max(200), z.literal("")]),
    footerBlurb: z.string().trim().max(300),
    footerNote: z.string().trim().max(160),
    aboutHeading: z.string().trim().max(80),
    aboutText: z.string().max(4000),
    friends: z.array(friendSchema).max(40),
  })
  .partial();

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return okJson({ settings: getSiteSettings() });
  } catch (e) {
    return serverError(e);
  }
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const parsed = patchSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    return okJson({ settings: saveSiteSettings(parsed.data) });
  } catch (e) {
    return serverError(e);
  }
}
