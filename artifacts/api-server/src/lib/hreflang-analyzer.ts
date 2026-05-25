interface HreflangTag {
  lang: string;
  url: string;
  region?: string | null;
}

interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

interface HreflangResult {
  valid: boolean;
  tags: HreflangTag[];
  hasXDefault: boolean;
  issues: Issue[];
  languageCoverage: string[];
}

const VALID_LANGUAGE_CODES = new Set([
  "aa","ab","ae","af","ak","am","an","ar","as","av","ay","az","ba","be","bg","bh","bi","bm","bn","bo",
  "br","bs","ca","ce","ch","co","cr","cs","cu","cv","cy","da","de","dv","dz","ee","el","en","eo","es",
  "et","eu","fa","ff","fi","fj","fo","fr","fy","ga","gd","gl","gn","gu","gv","ha","he","hi","ho","hr",
  "ht","hu","hy","hz","ia","id","ie","ig","ii","ik","io","is","it","iu","ja","jv","ka","kg","ki","kj",
  "kk","kl","km","kn","ko","kr","ks","ku","kv","kw","ky","la","lb","lg","li","ln","lo","lt","lu","lv",
  "mg","mh","mi","mk","ml","mn","mr","ms","mt","my","na","nb","nd","ne","ng","nl","nn","no","nr","nv",
  "ny","oc","oj","om","or","os","pa","pi","pl","ps","pt","qu","rm","rn","ro","ru","rw","sa","sc","sd",
  "se","sg","si","sk","sl","sm","sn","so","sq","sr","ss","st","su","sv","sw","ta","te","tg","th","ti",
  "tk","tl","tn","to","tr","ts","tt","tw","ty","ug","uk","ur","uz","va","vi","vo","wa","wo","xh","yi",
  "yo","za","zh","zu","x-default"
]);

export function analyzeHreflang(tags: HreflangTag[], pageUrl?: string | null): HreflangResult {
  const issues: Issue[] = [];

  if (tags.length === 0) {
    return {
      valid: false,
      tags: [],
      hasXDefault: false,
      issues: [{ severity: "error", message: "No hreflang tags provided" }],
      languageCoverage: [],
    };
  }

  const hasXDefault = tags.some((t) => t.lang.toLowerCase() === "x-default");
  const languageCoverage: string[] = [];
  const seenLangs = new Set<string>();

  for (const tag of tags) {
    const lang = tag.lang.toLowerCase();
    const parts = lang.split("-");
    const langCode = parts[0];
    const regionCode = parts[1] || null;

    if (lang !== "x-default" && !VALID_LANGUAGE_CODES.has(langCode)) {
      issues.push({ severity: "error", message: `Invalid language code "${langCode}" in hreflang="${tag.lang}"` });
    }

    if (regionCode && regionCode !== "x-default" && !/^[a-z]{2}$/i.test(regionCode)) {
      issues.push({ severity: "warning", message: `Region code "${regionCode}" in hreflang="${tag.lang}" may be invalid. Region codes should be 2-letter ISO 3166-1 alpha-2.` });
    }

    if (seenLangs.has(lang)) {
      issues.push({ severity: "error", message: `Duplicate hreflang="${tag.lang}" found. Each language/region combination should appear only once.` });
    }
    seenLangs.add(lang);

    if (!tag.url) {
      issues.push({ severity: "error", message: `Missing URL for hreflang="${tag.lang}"` });
    } else if (!tag.url.startsWith("http://") && !tag.url.startsWith("https://")) {
      issues.push({ severity: "error", message: `URL for hreflang="${tag.lang}" must be absolute (found: "${tag.url}")` });
    }

    if (lang !== "x-default") {
      languageCoverage.push(tag.lang);
    }
  }

  if (!hasXDefault) {
    issues.push({ severity: "warning", message: 'Missing x-default hreflang tag. This tag indicates the page to show when no other language/region matches.' });
  }

  if (tags.length === 1 && !hasXDefault) {
    issues.push({ severity: "info", message: "Only one language tag found. Hreflang is typically used for sites targeting multiple languages or regions." });
  }

  const processedTags = tags.map((t) => {
    const parts = t.lang.split("-");
    return { ...t, region: parts.length > 1 ? parts[1].toUpperCase() : null };
  });

  if (pageUrl) {
    const currentPageTag = tags.find((t) => t.url === pageUrl);
    if (!currentPageTag) {
      issues.push({ severity: "warning", message: "The current page URL is not included in its own hreflang tag set. Self-referencing hreflang is required." });
    }
  }

  return {
    valid: issues.filter((i) => i.severity === "error").length === 0,
    tags: processedTags,
    hasXDefault,
    issues,
    languageCoverage,
  };
}
