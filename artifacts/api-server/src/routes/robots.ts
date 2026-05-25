import { Router } from "express";
import { AnalyzeRobotsBody } from "@workspace/api-zod";

const router = Router();

interface ParsedRule {
  directive: string;
  path: string;
}

interface ParsedGroup {
  userAgent: string;
  rules: ParsedRule[];
  crawlDelay: number | null;
}

interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

function parseRobots(content: string): { groups: ParsedGroup[]; sitemaps: string[]; issues: Issue[] } {
  const lines = content.split("\n");
  const groups: ParsedGroup[] = [];
  const sitemaps: string[] = [];
  const issues: Issue[] = [];
  let currentGroup: ParsedGroup | null = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const lineNum = i + 1;

    if (!line || line.startsWith("#")) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) {
      issues.push({ severity: "warning", message: `Line ${lineNum}: Invalid directive (no colon found)`, line: lineNum });
      continue;
    }

    const directive = line.substring(0, colonIdx).trim().toLowerCase();
    const value = line.substring(colonIdx + 1).trim();

    if (directive === "user-agent") {
      if (!currentGroup || currentGroup.rules.length > 0) {
        currentGroup = { userAgent: value, rules: [], crawlDelay: null };
        groups.push(currentGroup);
      } else {
        currentGroup.userAgent = value;
      }
    } else if (directive === "allow" || directive === "disallow") {
      if (!currentGroup) {
        issues.push({ severity: "error", message: `Line ${lineNum}: ${directive} without User-agent`, line: lineNum });
        currentGroup = { userAgent: "*", rules: [], crawlDelay: null };
        groups.push(currentGroup);
      }
      currentGroup.rules.push({ directive: directive === "allow" ? "Allow" : "Disallow", path: value });
    } else if (directive === "crawl-delay") {
      const delay = parseFloat(value);
      if (isNaN(delay)) {
        issues.push({ severity: "warning", message: `Line ${lineNum}: Invalid crawl-delay value`, line: lineNum });
      } else {
        if (currentGroup) currentGroup.crawlDelay = delay;
        if (delay > 30) {
          issues.push({ severity: "warning", message: `Crawl-delay of ${delay} seconds may severely limit crawling`, line: lineNum });
        }
      }
    } else if (directive === "sitemap") {
      sitemaps.push(value);
    } else {
      issues.push({ severity: "info", message: `Line ${lineNum}: Unknown directive "${directive}"`, line: lineNum });
    }
  }

  if (groups.length === 0) {
    issues.push({ severity: "warning", message: "No User-agent groups found" });
  }

  const hasWildcard = groups.some(g => g.userAgent === "*");
  if (!hasWildcard && groups.length > 0) {
    issues.push({ severity: "info", message: "No wildcard User-agent (*) found — robots without specific rules will have unrestricted access" });
  }

  return { groups, sitemaps, issues };
}

function testUrl(url: string, groups: ParsedGroup[]): { allowed: boolean; matchedRule: string | null; userAgent: string | null } {
  try {
    const urlPath = new URL(url).pathname;
    const wildcardGroup = groups.find(g => g.userAgent === "*");
    if (!wildcardGroup) return { allowed: true, matchedRule: null, userAgent: null };

    let longestMatch = -1;
    let matchedRule: ParsedRule | null = null;

    for (const rule of wildcardGroup.rules) {
      if (!rule.path) {
        if (rule.directive === "Disallow" && longestMatch < 0) {
          longestMatch = 0;
          matchedRule = rule;
        }
        continue;
      }
      const pattern = rule.path.replace(/\$/g, "$").replace(/\*/g, ".*");
      try {
        if (new RegExp("^" + pattern).test(urlPath) && rule.path.length > longestMatch) {
          longestMatch = rule.path.length;
          matchedRule = rule;
        }
      } catch { /* ignore bad regex */ }
    }

    if (!matchedRule) return { allowed: true, matchedRule: null, userAgent: "*" };
    return {
      allowed: matchedRule.directive === "Allow",
      matchedRule: `${matchedRule.directive}: ${matchedRule.path}`,
      userAgent: "*"
    };
  } catch {
    return { allowed: true, matchedRule: null, userAgent: null };
  }
}

router.post("/robots/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeRobotsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { content, testUrl: urlToTest } = parsed.data;
  const { groups, sitemaps, issues } = parseRobots(content);

  const rules = groups.map(g => ({
    userAgent: g.userAgent,
    rules: g.rules,
    crawlDelay: g.crawlDelay,
  }));

  const valid = issues.filter(i => i.severity === "error").length === 0;

  let testUrlResult = null;
  if (urlToTest) {
    testUrlResult = testUrl(urlToTest, groups);
  }

  res.json({ valid, rules, sitemaps, issues, testUrlResult });
});

export default router;
