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

interface HtaccessResult {
  valid: boolean;
  redirects: RedirectRule[];
  issues: Issue[];
  testUrlResult?: {
    matchedRule: RedirectRule | null;
    finalDestination: string | null;
  } | null;
}

export function analyzeHtaccess(content: string, testUrl?: string | null): HtaccessResult {
  const lines = content.split("\n");
  const redirects: RedirectRule[] = [];
  const issues: Issue[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const lineNum = i + 1;

    if (!line || line.startsWith("#")) continue;

    const lowerLine = line.toLowerCase();

    // Handle Redirect directive
    if (lowerLine.startsWith("redirect ")) {
      const parts = line.split(/\s+/);
      let statusCode = 302;
      let fromIdx = 1;
      let toIdx = 2;

      if (parts[1] && /^\d{3}$/.test(parts[1])) {
        statusCode = parseInt(parts[1], 10);
        fromIdx = 2;
        toIdx = 3;
      } else if (parts[1]?.toLowerCase() === "permanent") {
        statusCode = 301;
        fromIdx = 2;
        toIdx = 3;
      } else if (parts[1]?.toLowerCase() === "temp") {
        statusCode = 302;
        fromIdx = 2;
        toIdx = 3;
      } else if (parts[1]?.toLowerCase() === "gone") {
        statusCode = 410;
        fromIdx = 2;
        toIdx = 3;
      }

      const from = parts[fromIdx];
      const to = parts[toIdx];

      if (!from) {
        issues.push({ severity: "error", message: `Line ${lineNum}: Redirect directive missing source path`, line: lineNum });
        continue;
      }
      if (!to && statusCode !== 410) {
        issues.push({ severity: "error", message: `Line ${lineNum}: Redirect directive missing destination`, line: lineNum });
        continue;
      }

      redirects.push({ type: "Redirect", from, to: to || "", statusCode, flags: [] });
    }

    // Handle RewriteRule
    else if (lowerLine.startsWith("rewriterule ")) {
      const parts = line.split(/\s+/);
      if (parts.length < 3) {
        issues.push({ severity: "error", message: `Line ${lineNum}: RewriteRule requires pattern, substitution, and optionally flags`, line: lineNum });
        continue;
      }

      const pattern = parts[1];
      const substitution = parts[2];
      const flagStr = parts[3] || "";
      const flags = flagStr
        .replace(/^\[|\]$/g, "")
        .split(",")
        .filter(Boolean);

      let statusCode = 200;
      for (const flag of flags) {
        const upperFlag = flag.toUpperCase();
        if (upperFlag.startsWith("R=")) {
          statusCode = parseInt(upperFlag.slice(2), 10) || 302;
        } else if (upperFlag === "R") {
          statusCode = 302;
        }
      }

      if (flags.some((f) => f.toUpperCase().startsWith("R"))) {
        redirects.push({ type: "RewriteRule", from: pattern, to: substitution, statusCode, flags });
      } else {
        redirects.push({ type: "RewriteRule (internal)", from: pattern, to: substitution, statusCode: 200, flags });
      }
    }

    // Handle RedirectMatch
    else if (lowerLine.startsWith("redirectmatch ")) {
      const parts = line.split(/\s+/);
      let statusCode = 302;
      let fromIdx = 1;

      if (parts[1] && /^\d{3}$/.test(parts[1])) {
        statusCode = parseInt(parts[1], 10);
        fromIdx = 2;
      } else if (parts[1]?.toLowerCase() === "permanent") {
        statusCode = 301;
        fromIdx = 2;
      }

      const from = parts[fromIdx];
      const to = parts[fromIdx + 1];

      if (!from || !to) {
        issues.push({ severity: "error", message: `Line ${lineNum}: RedirectMatch requires pattern and destination`, line: lineNum });
        continue;
      }

      redirects.push({ type: "RedirectMatch", from, to, statusCode, flags: [] });
    }

    // RewriteEngine / RewriteBase / RewriteCond — just info
    else if (lowerLine.startsWith("rewriteengine ") || lowerLine.startsWith("rewritebase ") || lowerLine.startsWith("rewritecond ")) {
      // no-op — informational
    }

    // Options, ErrorDocument, etc.
    else if (
      lowerLine.startsWith("options ") ||
      lowerLine.startsWith("errordocument ") ||
      lowerLine.startsWith("allowoverride ") ||
      lowerLine.startsWith("order ") ||
      lowerLine.startsWith("deny ") ||
      lowerLine.startsWith("allow ") ||
      lowerLine.startsWith("require ") ||
      lowerLine.startsWith("header ") ||
      lowerLine.startsWith("addtype ") ||
      lowerLine.startsWith("directoryindex ") ||
      lowerLine.startsWith("indexignore ") ||
      lowerLine.startsWith("expires") ||
      lowerLine.startsWith("filesmatch") ||
      lowerLine.startsWith("<") ||
      lowerLine.startsWith("php_value") ||
      lowerLine.startsWith("php_flag") ||
      lowerLine.startsWith("setenvif") ||
      lowerLine.startsWith("authtype") ||
      lowerLine.startsWith("authuserfile") ||
      lowerLine.startsWith("authname") ||
      lowerLine.startsWith("satisfy")
    ) {
      // known directives, no-op
    } else {
      issues.push({ severity: "info", message: `Line ${lineNum}: Directive "${line.split(" ")[0]}" not analyzed`, line: lineNum });
    }
  }

  if (redirects.length === 0) {
    issues.push({ severity: "info", message: "No redirect rules found in this .htaccess file" });
  }

  // Check for redirect chains
  const redirectMap = new Map<string, string>();
  for (const r of redirects) {
    if (r.type === "Redirect" || r.type === "RedirectMatch") {
      redirectMap.set(r.from, r.to);
    }
  }
  for (const [from, to] of redirectMap) {
    if (redirectMap.has(to)) {
      issues.push({ severity: "warning", message: `Potential redirect chain: "${from}" → "${to}" → "${redirectMap.get(to)}"` });
    }
  }

  let testUrlResult: HtaccessResult["testUrlResult"] = null;

  if (testUrl) {
    const urlPath = (() => {
      try {
        return new URL(testUrl).pathname;
      } catch {
        return testUrl.startsWith("/") ? testUrl : `/${testUrl}`;
      }
    })();

    let matchedRule: RedirectRule | null = null;

    for (const rule of redirects) {
      if (rule.type === "Redirect") {
        if (urlPath === rule.from || urlPath.startsWith(rule.from + "/")) {
          matchedRule = rule;
          break;
        }
      } else if (rule.type === "RedirectMatch" || rule.type === "RewriteRule") {
        try {
          if (new RegExp(rule.from).test(urlPath)) {
            matchedRule = rule;
            break;
          }
        } catch {
          // invalid regex, skip
        }
      }
    }

    let finalDestination: string | null = null;
    if (matchedRule) {
      let dest = matchedRule.to;
      let hops = 0;
      while (redirectMap.has(dest) && hops < 10) {
        dest = redirectMap.get(dest)!;
        hops++;
      }
      finalDestination = dest;
    }

    testUrlResult = { matchedRule, finalDestination };
  }

  return {
    valid: issues.filter((i) => i.severity === "error").length === 0,
    redirects,
    issues,
    testUrlResult,
  };
}
