import type { Metadata } from "next";
import {
  getServiceCategories,
  getCatalogServices,
} from "@/helpers/next-fetch/apiActions/artisanActions";
import { getMarketplaceCategories } from "@/helpers/next-fetch/apiActions/marketplaceActions";
import { PostJobWizard } from "@/components/web-pages/customer-dashboard/post-job";
import { decodeJobDraft } from "@/lib/job-draft";

export const metadata: Metadata = {
  title: "Post a Service Request · Nutsumo",
  description:
    "Post any job  household help, driving, catering, childcare, security, repairs, office or creative work  and receive fast competitive quotes from verified professionals.",
};

export default async function PostJobPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  // Draft prepared by the Nutsumo Assistant (see AssistantWidget).
  const draft = decodeJobDraft((await searchParams).draft);

  // Every active category (searchable in the wizard; no slicing). Falls back
  // to the first page of /service-category if the full list fails.
  const [allCategoriesRes, servicesRes] = await Promise.all([
    getMarketplaceCategories(),
    getCatalogServices({ page: 1, limit: 15 }),
  ]);

  let categories: { _id: string; name: string; slug?: string; image?: string; services?: { _id: string; name: string }[] }[] =
    allCategoriesRes.success && Array.isArray(allCategoriesRes.data) && allCategoriesRes.data.length
      ? allCategoriesRes.data.map((c) => ({ _id: c._id, name: c.name, slug: c.slug, image: c.image }))
      : [];
  if (!categories.length) {
    const fallback = await getServiceCategories({ page: 1, limit: 100 });
    categories = fallback.success && Array.isArray(fallback.data) ? fallback.data : [];
  }
  categories = [...categories].sort((a, b) => a.name.localeCompare(b.name));

  // Make sure the drafted category (and its service) are selectable in the wizard.
  if (draft?.categoryId) {
    let category = categories.find((c) => c._id === draft.categoryId);
    if (!category) {
      category = { _id: draft.categoryId, name: draft.categoryName || "Selected category", services: [] };
      categories.push(category);
    }
    if (draft.serviceId && !(category.services || []).some((s) => s._id === draft.serviceId)) {
      category.services = [...(category.services || []), { _id: draft.serviceId, name: draft.serviceName || "Selected service" }];
    }
  }

  const initialServices =
    servicesRes.success && Array.isArray(servicesRes.data)
      ? servicesRes.data
      : [];

  return (
    <PostJobWizard
      categories={categories}
      initialServices={initialServices}
      initialDraft={draft}
    />
  );
}
