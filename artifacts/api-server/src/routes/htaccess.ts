import { Router } from "express";
import { AnalyzeHtaccessBody } from "@workspace/api-zod";

const router = Router();

interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

interface RedirectRule {
  type: string;
  from: string;
  to: string;
  statusCode: number;
  flags: string[];
}

function parseFlags(flagStr: string): string[] {
  const cleaned = flagStr.replace(/^\[/, "").replace(/\]$/, "");
  return cleaned.split(",").map(f => f.trim()).filter(Boolean);
}

function getStatusFromFlags(flags: string[]): number {
  for (const flag of flags) {
    const m = flag.match(/^R(?:=(\d+))?$/i);
    if (m) return m[1] ? parseInt(m[1]) : 302;
  }
  return 302;
}

function parseHtaccess(content: string): { redirects: RedirectRule[]; issues: Issue[] } {
  const lines = content.split("\n");
  const redirects: RedirectRule[] = [];
  const issues: Issue[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    const lineNum = i + 1;

    if (!raw || raw.startsWith("#")) continue;

    // Redirect directive: Redirect [status] from to
    const redirectMatch = raw.match(/^Redirect\s+(?:(\d+|permanent|temp|seeother|gone)\s+)?(\S+)\s+(\S+)/i);
    if (redirectMatch) {
      const statusOrType = redirectMatch[1];
      const from = redirectMatch[2];
      const to = redirectMatch[3];

      let statusCode = 302;
      if (statusOrType) {
        if (statusOrType === "permanent") statusCode = 301;
        else if (statusOrType === "temp") statusCode = 302;
        else if (statusOrType === "seeother") statusCode = 303;
        else if (statusOrType === "gone") statusCode = 410;
        else statusCode = parseInt(statusOrType);
      }

      redirects.push({ type: "Redirect", from, to, statusCode, flags: [] });
      continue;
    }

    // RedirectMatch directive
    const redirectMatchMatch = raw.match(/^RedirectMatch\s+(?:(\d+)\s+)?(\S+)\s+(\S+)/i);
    if (redirectMatchMatch) {
      const status = redirectMatchMatch[1] ? parseInt(redirectMatchMatch[1]) : 302;
      const from = redirectMatchMatch[2];
      const to = redirectMatchMatch[3];
      redirects.push({ type: "RedirectMatch", from, to, statusCode: status, flags: [] });
      continue;
    }

    // RewriteRule
    const rewriteMatch = raw.match(/^RewriteRule\s+(\S+)\s+(\S+)(?:\s+(\[.*?\]))?/i);
    if (rewriteMatch) {
      const from = rewriteMatch[1];
      const to = rewriteMatch[2];
      const flagStr = rewriteMatch[3] || "";
      const flags = parseFlags(flagStr);
      const statusCode = getStatusFromFlags(flags);
      const isRedirect = flags.some(f => /^R(=\d+)?$/i.test(f)) || flags.some(f => f === "L");

      if (isRedirect) {
        redirects.push({ type: "RewriteRule", from, to, statusCode, flags });
      } else {
        issues.push({ severity: "info", message: `Line ${lineNum}: RewriteRule without redirect flags (internal rewrite)`, line: lineNum });
      }
      continue;
    }

    // RewriteCond — just note it
    if (/^RewriteCond\s/i.test(raw)) {
      issues.push({ severity: "info", message: `Line ${lineNum}: RewriteCond detected (conditions affect following RewriteRule)`, line: lineNum });
      continue;
    }

    // RewriteEngine
    if (/^RewriteEngine\s/i.test(raw)) continue;
    if (/^RewriteBase\s/i.test(raw)) continue;
    if (/^Options\s/i.test(raw)) continue;
    if (/^<(\/)?[A-Za-z]/i.test(raw)) continue;
    if (/^AllowOverride\s/i.test(raw)) continue;
    if (/^Require\s/i.test(raw)) continue;
    if (/^ErrorDocument\s/i.test(raw)) continue;
    if (/^Header\s/i.test(raw)) continue;
    if (/^AddType\s/i.test(raw)) continue;
    if (/^ExpiresActive\s/i.test(raw)) continue;
    if (/^ExpiresByType\s/i.test(raw)) continue;

    // Unknown
    issues.push({ severity: "info", message: `Line ${lineNum}: Unrecognized directive "${raw.split(/\s/)[0]}"`, line: lineNum });
  }

  if (redirects.length === 0) {
    issues.push({ severity: "info", message: "No redirect rules found" });
  }

  const chainedRedirects = new Map<string, string>();
  for (const r of redirects) {
    chainedRedirects.set(r.from, r.to);
  }

  // Check for redirect chains
  for (const r of redirects) {
    if (chainedRedirects.has(r.to)) {
      issues.push({ severity: "warning", message: `Redirect chain detected: ${r.from} → ${r.to} → ${chainedRedirects.get(r.to)}` });
    }
  }

  return { redirects, issues };
}

function testUrlAgainstRules(url: string, redirects: RedirectRule[]): { matchedRule: RedirectRule | null; finalDestination: string | null } {
  try {
    const urlPath = new URL(url).pathname;
    for (const rule of redirects) {
      if (rule.type === "Redirect" || rule.type === "RedirectMatch") {
        if (urlPath === rule.from || urlPath.startsWith(rule.from)) {
          const dest = urlPath.replace(rule.from, rule.to);
          return { matchedRule: rule, finalDestination: dest };
        }
      } else if (rule.type === "RewriteRule") {
        try {
          const regex = new RegExp("^" + rule.from + "$");
          if (regex.test(urlPath)) {
            const dest = urlPath.replace(regex, rule.to);
            return { matchedRule: rule, finalDestination: dest };
          }
        } catch { /* ignore bad regex */ }
      }
    }
    return { matchedRule: null, finalDestination: null };
  } catch {
    return { matchedRule: null, finalDestination: null };
  }
}

router.post("/htaccess/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeHtaccessBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { content, testUrl } = parsed.data;
  const { redirects, issues } = parseHtaccess(content);

  const valid = issues.filter(i => i.severity === "error").length === 0;

  let testUrlResult = null;
  if (testUrl) {
    testUrlResult = testUrlAgainstRules(testUrl, redirects);
  }

  res.json({ valid, redirects, issues, testUrlResult });
});

export default router;
