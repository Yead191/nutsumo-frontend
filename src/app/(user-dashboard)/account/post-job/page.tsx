import type { Metadata } from "next";
import {
  getServiceCategories,
  getCatalogServices,
} from "@/helpers/next-fetch/apiActions/artisanActions";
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

  const [categoriesRes, servicesRes] = await Promise.all([
    getServiceCategories({ page: 1, limit: 15 }),
    getCatalogServices({ page: 1, limit: 15 }),
  ]);

  const categories =
    categoriesRes.success && Array.isArray(categoriesRes.data)
      ? categoriesRes.data
      : [];

  // The page only loads the first categories; make sure the drafted category
  // (and its service) are selectable in the wizard.
  if (draft?.categoryId) {
    let category = categories.find((c: { _id: string }) => c._id === draft.categoryId);
    if (!category) {
      category = { _id: draft.categoryId, name: draft.categoryName || "Selected category", services: [] };
      categories.push(category);
    }
    if (draft.serviceId && !(category.services || []).some((s: { _id: string }) => s._id === draft.serviceId)) {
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
