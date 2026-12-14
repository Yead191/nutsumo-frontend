export interface IPostJobCategory {
  _id: string;
  name: string;
  slug?: string;
  image?: string;
  services?: {
    _id: string;
    name: string;
    slug?: string;
  }[];
}

export interface IPostJobService {
  _id: string;
  name: string;
  slug?: string;
  category?: any;
}

export interface PostJobWizardProps {
  categories: IPostJobCategory[];
  initialServices?: IPostJobService[];
  /** Pre-fill from a Nutsumo Assistant draft (?draft= on the page URL). */
  initialDraft?: import("@/lib/job-draft").AssistantJobDraft | null;
}

export interface PostJobFormData {
  title: string;
  description: string;
  category: string;
  /** Display name of the category, kept so the review step can show it even when the category is not in the preloaded list. */
  categoryName?: string;
  service: string;
  serviceName?: string;
  customServiceName: string;
  location: string;
  postCode: string;
  latitude?: number;
  longitude?: number;
  /** ON_SITE: the professional comes to the address (enables live tracking). */
  workMode: "ON_SITE" | "REMOTE";
  budget: string;
  preferredDate: string;
  images: File[];
}
