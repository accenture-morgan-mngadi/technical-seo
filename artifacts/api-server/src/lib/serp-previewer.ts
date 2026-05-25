interface SerpInput {
  title: string;
  description: string;
  url: string;
  favicon?: string | null;
  breadcrumbs?: string[] | null;
  isMobile?: boolean;
}

interface SerpResult {
  titleLength: number;
  descriptionLength: number;
  urlLength: number;
  titleStatus: "optimal" | "too_short" | "too_long";
  descriptionStatus: "optimal" | "too_short" | "too_long";
  warnings: string[];
  truncatedTitle: string | null;
  truncatedDescription: string | null;
}

const DESKTOP_TITLE_MIN = 30;
const DESKTOP_TITLE_MAX = 60;
const DESKTOP_DESC_MIN = 120;
const DESKTOP_DESC_MAX = 160;

const MOBILE_TITLE_MIN = 20;
const MOBILE_TITLE_MAX = 70;
const MOBILE_DESC_MIN = 100;
const MOBILE_DESC_MAX = 130;

export function previewSerp(input: SerpInput): SerpResult {
  const isMobile = input.isMobile ?? false;
  const titleMin = isMobile ? MOBILE_TITLE_MIN : DESKTOP_TITLE_MIN;
  const titleMax = isMobile ? MOBILE_TITLE_MAX : DESKTOP_TITLE_MAX;
  const descMin = isMobile ? MOBILE_DESC_MIN : DESKTOP_DESC_MIN;
  const descMax = isMobile ? MOBILE_DESC_MAX : DESKTOP_DESC_MAX;

  const titleLength = input.title.length;
  const descriptionLength = input.description.length;
  const urlLength = input.url.length;
  const warnings: string[] = [];

  let titleStatus: SerpResult["titleStatus"];
  if (titleLength < titleMin) titleStatus = "too_short";
  else if (titleLength > titleMax) titleStatus = "too_long";
  else titleStatus = "optimal";

  let descriptionStatus: SerpResult["descriptionStatus"];
  if (descriptionLength < descMin) descriptionStatus = "too_short";
  else if (descriptionLength > descMax) descriptionStatus = "too_long";
  else descriptionStatus = "optimal";

  if (titleStatus === "too_short") {
    warnings.push(`Title is too short (${titleLength} chars). Aim for ${titleMin}-${titleMax} characters.`);
  } else if (titleStatus === "too_long") {
    warnings.push(`Title is too long (${titleLength} chars). Google may truncate after ~${titleMax} characters.`);
  }

  if (descriptionStatus === "too_short") {
    warnings.push(`Meta description is too short (${descriptionLength} chars). Aim for ${descMin}-${descMax} characters.`);
  } else if (descriptionStatus === "too_long") {
    warnings.push(`Meta description is too long (${descriptionLength} chars). Google may truncate after ~${descMax} characters.`);
  }

  if (urlLength > 75) {
    warnings.push(`URL is long (${urlLength} chars). Consider using shorter, keyword-rich URLs.`);
  }

  if (input.title.toUpperCase() === input.title && input.title.length > 5) {
    warnings.push("Title is in ALL CAPS. This may appear spammy to users.");
  }

  if (input.title.split("|").length > 3 || input.title.split("-").length > 4) {
    warnings.push("Title contains many separators. Keep it concise and focused.");
  }

  if (input.description.toLowerCase().includes("click here") || input.description.toLowerCase().includes("read more")) {
    warnings.push('Avoid generic phrases like "click here" or "read more" in your meta description.');
  }

  const truncatedTitle = titleLength > titleMax ? input.title.slice(0, titleMax - 3) + "..." : null;
  const truncatedDescription = descriptionLength > descMax ? input.description.slice(0, descMax - 3) + "..." : null;

  return {
    titleLength,
    descriptionLength,
    urlLength,
    titleStatus,
    descriptionStatus,
    warnings,
    truncatedTitle,
    truncatedDescription,
  };
}
