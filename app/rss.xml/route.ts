import { listPublished } from "@/lib/content/posts";
import { buildRss } from "@/lib/content/rss";

export const dynamic = "force-dynamic";

export async function GET() {
  const { items } = await listPublished({ pageSize: 20 });
  return new Response(buildRss(items), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
