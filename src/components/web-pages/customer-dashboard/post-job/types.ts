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
  category?: { _id: string; name: string } | string | null;
}

export interface PostJobWizardProps {
  categories: IPostJobCategory[];
  initialServices?: IPostJobService[];
  /** Pre-fill from a Nutsumo Assistant draft (?draft= on the page URL). */
  initialDraft?: import("@/lib/job-draft").AssistantJobDraft | null;
}

/** What kind of work: a catalog service, a category, or the customer's own words. */
export interface PostJobSelection {
  category: string;
  categoryName?: string;
  service: string;
  serviceName?: string;
  customServiceName: string;
  /** "Not listed": posted in the customer's own words, without a category. */
  notListed: boolean;
}

export interface PostJobFormData extends PostJobSelection {
  title: string;
  description: string;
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
