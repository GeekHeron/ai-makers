import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { ContentReviewPanel } from "@/components/admin/content-review-panel";
import { requireAdminPage } from "@/lib/admin-page";
import { loadContentPage, parseAdminParams } from "@/lib/admin-content-page";
import type { ContentKind } from "@/types";

export const metadata: Metadata = { title: "项目审核" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const KIND: ContentKind = "project";

export default async function AdminProjectsPage({ searchParams }: Props) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="项目审核" />;

  const { status, page } = parseAdminParams(await searchParams);
  const data = await loadContentPage(KIND, status, page);

  return (
    <AdminShell user={ctx.user}>
      <ContentReviewPanel kind={KIND} title="项目审核" initial={data} status={status} />
    </AdminShell>
  );
}
