import { requireAdminPage } from "@/lib/admin/auth";
import { Editor } from "@/components/editor";

export const dynamic = "force-dynamic";
export const metadata = { title: "写新文章" };

export default async function NewPostPage() {
  await requireAdminPage();
  return <Editor />;
}
