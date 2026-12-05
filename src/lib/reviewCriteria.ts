/**
 * The five criteria customers rate a professional on. Keys must match the
 * backend (review.constants.ts REVIEW_CRITERIA). The overall rating is the
 * average of the five.
 */
export const REVIEW_CRITERIA = [
  { key: "qualityRating", label: "Quality of work", hint: "Was the work done well?" },
  { key: "communicationRating", label: "Communication", hint: "Clear, responsive and easy to reach on Nutsumo?" },
  { key: "timelinessRating", label: "Timeliness", hint: "Arrived and finished when agreed?" },
  { key: "professionalismRating", label: "Professionalism", hint: "Respectful, tidy and trustworthy?" },
  { key: "valueRating", label: "Value for money", hint: "Fair price for the result?" },
] as const;

export type ReviewCriterionKey = (typeof REVIEW_CRITERIA)[number]["key"];
export type ReviewCriteriaScores = Partial<Record<ReviewCriterionKey, number | null>>;

export function averageOfCriteria(scores: ReviewCriteriaScores): number | null {
  const values = REVIEW_CRITERIA.map((c) => scores[c.key]).filter(
    (v): v is number => typeof v === "number" && v > 0,
  );
  if (values.length !== REVIEW_CRITERIA.length) return null;
  return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
}

export function hasCriteria(scores: ReviewCriteriaScores) {
  return REVIEW_CRITERIA.some((c) => typeof scores[c.key] === "number" && (scores[c.key] as number) > 0);
}

export interface ICriterionAverage {
  key: string;
  label: string;
  average: number | null;
  count: number;
}

/** Per-criterion averages over many reviews (unscored criteria are skipped). */
export function criteriaAverages(reviews: ReviewCriteriaScores[]): ICriterionAverage[] {
  return REVIEW_CRITERIA.map((c) => {
    const values = reviews
      .map((r) => r[c.key])
      .filter((v): v is number => typeof v === "number" && v > 0);
    return {
      key: c.key,
      label: c.label,
      average: values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)) : null,
      count: values.length,
    };
  });
}

/** { qualityRating: 4.6, ... } from a criteria-averages list, for ReviewCriteriaScores. */
export function averagesToScores(list: ICriterionAverage[] | undefined | null): ReviewCriteriaScores {
  const out: Record<string, number | null> = {};
  for (const item of list || []) out[item.key] = item.average;
  return out as ReviewCriteriaScores;
}
