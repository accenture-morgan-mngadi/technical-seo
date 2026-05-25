import { Router } from "express";
import { PreviewSerpBody } from "@workspace/api-zod";

const router = Router();

const DESKTOP_TITLE_MAX = 60;
const DESKTOP_TITLE_MIN = 30;
const DESKTOP_DESC_MAX = 160;
const DESKTOP_DESC_MIN = 120;
const MOBILE_TITLE_MAX = 70;
const MOBILE_TITLE_MIN = 20;
const MOBILE_DESC_MAX = 130;
const MOBILE_DESC_MIN = 100;

router.post("/serp/preview", async (req, res): Promise<void> => {
  const parsed = PreviewSerpBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { title, description, url, isMobile } = parsed.data;
  const mobile = isMobile ?? false;

  const titleMax = mobile ? MOBILE_TITLE_MAX : DESKTOP_TITLE_MAX;
  const titleMin = mobile ? MOBILE_TITLE_MIN : DESKTOP_TITLE_MIN;
  const descMax = mobile ? MOBILE_DESC_MAX : DESKTOP_DESC_MAX;
  const descMin = mobile ? MOBILE_DESC_MIN : DESKTOP_DESC_MIN;

  const titleLength = title.length;
  const descriptionLength = description.length;
  const urlLength = url.length;
  const warnings: string[] = [];

  const titleStatus: "optimal" | "too_short" | "too_long" =
    titleLength < titleMin ? "too_short" : titleLength > titleMax ? "too_long" : "optimal";

  const descriptionStatus: "optimal" | "too_short" | "too_long" =
    descriptionLength < descMin ? "too_short" : descriptionLength > descMax ? "too_long" : "optimal";

  if (titleStatus === "too_short") {
    warnings.push(`Title is too short (${titleLength} chars). Aim for ${titleMin}–${titleMax} characters for best visibility.`);
  } else if (titleStatus === "too_long") {
    warnings.push(`Title is too long (${titleLength} chars). Google may truncate after ~${titleMax} characters.`);
  }

  if (descriptionStatus === "too_short") {
    warnings.push(`Meta description is too short (${descriptionLength} chars). Aim for ${descMin}–${descMax} characters.`);
  } else if (descriptionStatus === "too_long") {
    warnings.push(`Meta description is too long (${descriptionLength} chars). Google may truncate after ~${descMax} characters.`);
  }

  if (urlLength > 80) {
    warnings.push(`URL is long (${urlLength} chars). Shorter, descriptive URLs improve click-through rates.`);
  }

  if (title === title.toUpperCase() && titleLength > 5) {
    warnings.push("Title is in ALL CAPS. This may appear aggressive to users.");
  }

  if (/click here|read more|learn more/i.test(description)) {
    warnings.push('Avoid generic CTAs like "click here" or "read more" in meta descriptions.');
  }

  const truncatedTitle = titleLength > titleMax ? title.slice(0, titleMax - 3) + "..." : null;
  const truncatedDescription = descriptionLength > descMax ? description.slice(0, descMax - 3) + "..." : null;

  res.json({
    titleLength,
    descriptionLength,
    urlLength,
    titleStatus,
    descriptionStatus,
    warnings,
    truncatedTitle,
    truncatedDescription,
  });
});

export default router;
