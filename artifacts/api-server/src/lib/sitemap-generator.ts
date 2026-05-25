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

const VALID_CHANGEFREQ = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"];

export function generateSitemap(entries: SitemapEntry[]): { xml: string; urlCount: number } {
  const urlElements = entries
    .map((entry) => {
      const parts = [`  <url>`, `    <loc>${escapeXml(entry.url)}</loc>`];
      if (entry.lastmod) parts.push(`    <lastmod>${entry.lastmod}</lastmod>`);
      if (entry.changefreq) parts.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (entry.priority != null) parts.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
      parts.push(`  </url>`);
      return parts.join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements}
</urlset>`;

  return { xml, urlCount: entries.length };
}

export function validateSitemap(xml: string): {
  valid: boolean;
  urlCount: number;
  issues: Issue[];
  entries: SitemapEntry[];
} {
  const issues: Issue[] = [];
  const entries: SitemapEntry[] = [];

  if (!xml.trim()) {
    return { valid: false, urlCount: 0, issues: [{ severity: "error", message: "Sitemap content is empty" }], entries: [] };
  }

  if (!xml.includes('<?xml')) {
    issues.push({ severity: "warning", message: "Missing XML declaration (<?xml version=\"1.0\" ...?>)" });
  }

  if (!xml.includes("sitemaps.org/schemas/sitemap")) {
    issues.push({ severity: "warning", message: "Missing or non-standard sitemap namespace declaration" });
  }

  const urlMatches = xml.matchAll(/<url>([\s\S]*?)<\/url>/g);
  let urlIndex = 0;

  for (const match of urlMatches) {
    urlIndex++;
    const block = match[1];

    const locMatch = block.match(/<loc>(.*?)<\/loc>/);
    if (!locMatch) {
      issues.push({ severity: "error", message: `URL #${urlIndex}: Missing <loc> element` });
      continue;
    }

    const url = locMatch[1].trim();
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      issues.push({ severity: "error", message: `URL #${urlIndex}: <loc> must be an absolute URL (found: "${url}")` });
    }

    const entry: SitemapEntry = { url };

    const lastmodMatch = block.match(/<lastmod>(.*?)<\/lastmod>/);
    if (lastmodMatch) {
      const lastmod = lastmodMatch[1].trim();
      if (!/^\d{4}-\d{2}-\d{2}/.test(lastmod)) {
        issues.push({ severity: "warning", message: `URL #${urlIndex}: <lastmod> should be in W3C date format (YYYY-MM-DD)` });
      }
      entry.lastmod = lastmod;
    }

    const changefreqMatch = block.match(/<changefreq>(.*?)<\/changefreq>/);
    if (changefreqMatch) {
      const changefreq = changefreqMatch[1].trim().toLowerCase();
      if (!VALID_CHANGEFREQ.includes(changefreq)) {
        issues.push({ severity: "error", message: `URL #${urlIndex}: Invalid <changefreq> value "${changefreq}". Must be one of: ${VALID_CHANGEFREQ.join(", ")}` });
      }
      entry.changefreq = changefreq;
    }

    const priorityMatch = block.match(/<priority>(.*?)<\/priority>/);
    if (priorityMatch) {
      const priority = parseFloat(priorityMatch[1].trim());
      if (isNaN(priority) || priority < 0 || priority > 1) {
        issues.push({ severity: "error", message: `URL #${urlIndex}: <priority> must be a number between 0.0 and 1.0` });
      }
      entry.priority = priority;
    }

    entries.push(entry);
  }

  if (entries.length === 0) {
    issues.push({ severity: "error", message: "No <url> elements found in sitemap" });
  }

  if (entries.length > 50000) {
    issues.push({ severity: "error", message: `Sitemap contains ${entries.length} URLs, which exceeds the 50,000 URL limit` });
  }

  const xmlBytes = Buffer.byteLength(xml, "utf8");
  if (xmlBytes > 50 * 1024 * 1024) {
    issues.push({ severity: "error", message: `Sitemap file size (${(xmlBytes / 1024 / 1024).toFixed(1)}MB) exceeds the 50MB limit` });
  }

  const urls = entries.map((e) => e.url);
  const duplicates = urls.filter((url, idx) => urls.indexOf(url) !== idx);
  if (duplicates.length > 0) {
    issues.push({ severity: "warning", message: `Found ${duplicates.length} duplicate URLs in sitemap` });
  }

  return {
    valid: issues.filter((i) => i.severity === "error").length === 0,
    urlCount: entries.length,
    issues,
    entries,
  };
}

function escapeXml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
