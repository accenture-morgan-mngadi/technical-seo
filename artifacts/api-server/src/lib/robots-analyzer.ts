interface RobotsRule {
  userAgent: string;
  rules: { directive: string; path: string }[];
  crawlDelay: number | null;
}

interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

interface RobotsResult {
  valid: boolean;
  rules: RobotsRule[];
  sitemaps: string[];
  issues: Issue[];
  testUrlResult?: {
    allowed: boolean;
    matchedRule: string | null;
    userAgent: string | null;
  } | null;
}

export function analyzeRobots(content: string, testUrl?: string | null): RobotsResult {
  const lines = content.split("\n");
  const rules: RobotsRule[] = [];
  const sitemaps: string[] = [];
  const issues: Issue[] = [];

  let currentGroup: RobotsRule | null = null;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    const lineNum = i + 1;

    if (!line || line.startsWith("#")) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) {
      issues.push({ severity: "warning", message: `Line ${lineNum}: Unrecognized directive "${line}"`, line: lineNum });
      continue;
    }

    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === "user-agent") {
      if (!value) {
        issues.push({ severity: "error", message: `Line ${lineNum}: Empty User-agent value`, line: lineNum });
        continue;
      }
      if (!currentGroup || currentGroup.rules.length > 0) {
        currentGroup = { userAgent: value, rules: [], crawlDelay: null };
        rules.push(currentGroup);
      } else {
        currentGroup.userAgent = value;
      }
    } else if (directive === "allow" || directive === "disallow") {
      if (!currentGroup) {
        issues.push({ severity: "error", message: `Line ${lineNum}: ${directive} directive without User-agent`, line: lineNum });
        continue;
      }
      if (directive === "disallow" && !value) {
        issues.push({ severity: "info", message: `Line ${lineNum}: Empty Disallow means all URLs are allowed`, line: lineNum });
      }
      currentGroup.rules.push({ directive: directive.charAt(0).toUpperCase() + directive.slice(1), path: value });
    } else if (directive === "sitemap") {
      if (!value) {
        issues.push({ severity: "warning", message: `Line ${lineNum}: Empty Sitemap value`, line: lineNum });
      } else {
        sitemaps.push(value);
        if (!value.startsWith("http://") && !value.startsWith("https://")) {
          issues.push({ severity: "warning", message: `Line ${lineNum}: Sitemap URL should be absolute`, line: lineNum });
        }
      }
    } else if (directive === "crawl-delay") {
      if (currentGroup) {
        const delay = parseFloat(value);
        if (isNaN(delay)) {
          issues.push({ severity: "error", message: `Line ${lineNum}: Invalid Crawl-delay value "${value}"`, line: lineNum });
        } else {
          currentGroup.crawlDelay = delay;
          if (delay > 30) {
            issues.push({ severity: "warning", message: `Line ${lineNum}: High Crawl-delay (${delay}s) may slow crawling significantly`, line: lineNum });
          }
        }
      }
    } else if (directive === "host") {
      issues.push({ severity: "info", message: `Line ${lineNum}: Host directive is non-standard and only supported by Yandex`, line: lineNum });
    } else {
      issues.push({ severity: "warning", message: `Line ${lineNum}: Unknown directive "${directive}"`, line: lineNum });
    }
  }

  if (rules.length === 0) {
    issues.push({ severity: "warning", message: "No User-agent directives found" });
  }

  const wildcardRules = rules.filter((r) => r.userAgent === "*");
  if (wildcardRules.length === 0 && rules.length > 0) {
    issues.push({ severity: "info", message: "No wildcard User-agent (*) rule found. All unspecified bots are allowed by default." });
  }

  let testUrlResult: RobotsResult["testUrlResult"] = null;

  if (testUrl) {
    const urlPath = (() => {
      try {
        return new URL(testUrl).pathname;
      } catch {
        return testUrl.startsWith("/") ? testUrl : `/${testUrl}`;
      }
    })();

    const relevantGroups = [...rules.filter((r) => r.userAgent === "*"), ...rules.filter((r) => r.userAgent.toLowerCase() === "googlebot")];

    let allowed = true;
    let matchedRule: string | null = null;
    let matchedAgent: string | null = null;

    for (const group of relevantGroups) {
      for (const rule of group.rules) {
        const pattern = rule.path.replace(/\*/g, ".*").replace(/\?/g, "\\?");
        try {
          if (new RegExp(`^${pattern}`).test(urlPath)) {
            if (rule.directive === "Disallow") {
              allowed = false;
              matchedRule = `Disallow: ${rule.path}`;
              matchedAgent = group.userAgent;
            } else if (rule.directive === "Allow") {
              allowed = true;
              matchedRule = `Allow: ${rule.path}`;
              matchedAgent = group.userAgent;
            }
          }
        } catch {
          // invalid regex pattern, skip
        }
      }
    }

    testUrlResult = { allowed, matchedRule, userAgent: matchedAgent };
  }

  return {
    valid: issues.filter((i) => i.severity === "error").length === 0,
    rules,
    sitemaps,
    issues,
    testUrlResult,
  };
}
