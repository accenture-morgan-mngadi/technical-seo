import { Router } from "express";
import { GenerateSitemapBody, ValidateSitemapBody } from "@workspace/api-zod";

const router = Router();

interface SitemapEntry {
  url: string;
  lastmod?: string | null;
  changefreq?: string | null;
  priority?: number | null;
}

interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

const VALID_CHANGEFREQS = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"];

function generateSitemapXml(entries: SitemapEntry[]): string {
  const urlTags = entries.map(e => {
    const parts = [`  <url>`, `    <loc>${escapeXml(e.url)}</loc>`];
    if (e.lastmod) parts.push(`    <lastmod>${e.lastmod}</lastmod>`);
    if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
    if (e.priority != null) parts.push(`    <priority>${e.priority.toFixed(1)}</priority>`);
    parts.push(`  </url>`);
    return parts.join("\n");
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlTags.join("\n")}
</urlset>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function validateSitemapXml(xml: string): { valid: boolean; urlCount: number; issues: Issue[]; entries: SitemapEntry[] } {
  const issues: Issue[] = [];
  const entries: SitemapEntry[] = [];

  if (!xml.trim().startsWith("<?xml")) {
    issues.push({ severity: "warning", message: "Missing XML declaration" });
  }

  if (!xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')) {
    issues.push({ severity: "error", message: "Missing or incorrect sitemap namespace (http://www.sitemaps.org/schemas/sitemap/0.9)" });
  }

  if (!xml.includes("<urlset")) {
    issues.push({ severity: "error", message: "Missing <urlset> root element" });
    return { valid: false, urlCount: 0, issues, entries };
  }

  const urlMatches = xml.matchAll(/<url>([\s\S]*?)<\/url>/g);
  let urlCount = 0;

  for (const match of urlMatches) {
    urlCount++;
    const urlBlock = match[1];

    const locMatch = urlBlock.match(/<loc>(.*?)<\/loc>/);
    if (!locMatch) {
      issues.push({ severity: "error", message: `URL entry #${urlCount} is missing <loc> element` });
      continue;
    }

    const url = locMatch[1];
    const entry: SitemapEntry = { url };

    try {
      new URL(url);
    } catch {
      issues.push({ severity: "error", message: `URL entry #${urlCount}: Invalid URL "${url}"` });
    }

    const lastmodMatch = urlBlock.match(/<lastmod>(.*?)<\/lastmod>/);
    if (lastmodMatch) {
      entry.lastmod = lastmodMatch[1];
      if (!/^\d{4}-\d{2}-\d{2}/.test(lastmodMatch[1])) {
        issues.push({ severity: "warning", message: `URL entry #${urlCount}: lastmod "${lastmodMatch[1]}" is not in W3C datetime format (YYYY-MM-DD)` });
      }
    }

    const changefreqMatch = urlBlock.match(/<changefreq>(.*?)<\/changefreq>/);
    if (changefreqMatch) {
      entry.changefreq = changefreqMatch[1];
      if (!VALID_CHANGEFREQS.includes(changefreqMatch[1])) {
        issues.push({ severity: "warning", message: `URL entry #${urlCount}: Invalid changefreq value "${changefreqMatch[1]}"` });
      }
    }

    const priorityMatch = urlBlock.match(/<priority>(.*?)<\/priority>/);
    if (priorityMatch) {
      const p = parseFloat(priorityMatch[1]);
      entry.priority = p;
      if (isNaN(p) || p < 0 || p > 1) {
        issues.push({ severity: "warning", message: `URL entry #${urlCount}: priority must be between 0.0 and 1.0` });
      }
    }

    entries.push(entry);
  }

  if (urlCount === 0) {
    issues.push({ severity: "warning", message: "Sitemap contains no URLs" });
  }

  if (urlCount > 50000) {
    issues.push({ severity: "error", message: `Sitemap exceeds the 50,000 URL limit (found ${urlCount})` });
  }

  const xmlSize = Buffer.byteLength(xml, "utf8");
  if (xmlSize > 50 * 1024 * 1024) {
    issues.push({ severity: "error", message: "Sitemap exceeds the 50MB uncompressed size limit" });
  }

  return {
    valid: issues.filter(i => i.severity === "error").length === 0,
    urlCount,
    issues,
    entries,
  };
}

router.post("/sitemap/generate", async (req, res): Promise<void> => {
  const parsed = GenerateSitemapBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { entries } = parsed.data;
  const xml = generateSitemapXml(entries);
  res.json({ xml, urlCount: entries.length });
});

router.post("/sitemap/validate", async (req, res): Promise<void> => {
  const parsed = ValidateSitemapBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = validateSitemapXml(parsed.data.xml);
  res.json(result);
});

export default router;
