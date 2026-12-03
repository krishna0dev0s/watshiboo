import { industries } from "@/data/industries";

// Must match how the onboarding form builds the value:
// `${industry.id}-${subIndustry.toLowerCase().replace(/ /g, "-")}`
export const toIndustrySlug = (industryId, subIndustry) =>
  `${industryId}-${subIndustry.toLowerCase().replace(/ /g, "-")}`;

const VALID_INDUSTRIES = new Set(
  industries.flatMap((industry) =>
    industry.subIndustries.map((sub) => toIndustrySlug(industry.id, sub))
  )
);

export function isValidIndustry(value) {
  return typeof value === "string" && VALID_INDUSTRIES.has(value);
}

const LABELS = new Map(
  industries.flatMap((industry) =>
    industry.subIndustries.map((sub) => [
      toIndustrySlug(industry.id, sub),
      `${industry.name} – ${sub}`,
    ])
  )
);

/** "tech-software-development" -> "Technology – Software Development" */
export function industryLabel(slug) {
  return LABELS.get(slug) ?? slug;
}
