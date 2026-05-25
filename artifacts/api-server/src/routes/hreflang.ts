import { Router } from "express";
import { AnalyzeHreflangBody } from "@workspace/api-zod";

const router = Router();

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

const VALID_ISO_639 = new Set([
  "aa","ab","ae","af","ak","am","an","ar","as","av","ay","az","ba","be","bg","bi","bm","bn","bo",
  "br","bs","ca","ce","ch","co","cr","cs","cu","cv","cy","da","de","dv","dz","ee","el","en","eo","es",
  "et","eu","fa","ff","fi","fj","fo","fr","fy","ga","gd","gl","gn","gu","gv","ha","he","hi","ho","hr",
  "ht","hu","hy","ia","id","ie","ig","ii","ik","io","is","it","iu","ja","jv","ka","kg","ki","kj",
  "kk","kl","km","kn","ko","kr","ks","ku","kv","kw","ky","la","lb","lg","li","ln","lo","lt","lu","lv",
  "mg","mh","mi","mk","ml","mn","mr","ms","mt","my","na","nb","nd","ne","ng","nl","nn","no","nr","nv",
  "ny","oc","oj","om","or","os","pa","pi","pl","ps","pt","qu","rm","rn","ro","ru","rw","sa","sc","sd",
  "se","sg","si","sk","sl","sm","sn","so","sq","sr","ss","st","su","sv","sw","ta","te","tg","th","ti",
  "tk","tl","tn","to","tr","ts","tt","tw","ty","ug","uk","ur","uz","va","vi","vo","wa","wo","xh","yi",
  "yo","za","zh","zu","x-default"
]);

function analyzeHreflang(tags: HreflangTag[], pageUrl?: string | null) {
  const issues: Issue[] = [];

  if (tags.length === 0) {
    return {
      valid: false,
      tags: [],
      hasXDefault: false,
      issues: [{ severity: "error" as const, message: "No hreflang tags provided" }],
      languageCoverage: [],
    };
  }

  const hasXDefault = tags.some(t => t.lang.toLowerCase() === "x-default");
  const languageCoverage: string[] = [];
  const seenLangs = new Set<string>();

  const processedTags: HreflangTag[] = tags.map(tag => {
    const lang = tag.lang.toLowerCase();
    const parts = lang.split("-");
    const langCode = parts[0];
    const regionCode = parts[1] ?? null;

    if (lang !== "x-default" && !VALID_ISO_639.has(langCode)) {
      issues.push({ severity: "error", message: `Unknown language code "${langCode}" in hreflang="${tag.lang}"` });
    }

    if (seenLangs.has(lang)) {
      issues.push({ severity: "error", message: `Duplicate hreflang="${tag.lang}" — each language/region combination must be unique` });
    }
    seenLangs.add(lang);

    if (!tag.url) {
      issues.push({ severity: "error", message: `hreflang="${tag.lang}" has no URL` });
    } else if (!tag.url.startsWith("http://") && !tag.url.startsWith("https://")) {
      issues.push({ severity: "error", message: `hreflang="${tag.lang}" URL must be absolute (found: "${tag.url}")` });
    }

    if (lang !== "x-default") {
      languageCoverage.push(tag.lang);
    }

    return {
      ...tag,
      region: regionCode ? regionCode.toUpperCase() : null,
    };
  });

  if (!hasXDefault) {
    issues.push({ severity: "warning", message: "Missing x-default hreflang — recommended to signal a fallback page when no language matches" });
  }

  if (pageUrl) {
    const selfTag = tags.find(t => t.url === pageUrl);
    if (!selfTag) {
      issues.push({ severity: "warning", message: "This page's URL is not included in its own hreflang set — self-referencing hreflang is required" });
    }
  }

  if (tags.length === 1 && !hasXDefault) {
    issues.push({ severity: "info", message: "Only one language tag found. Hreflang is typically used for multilingual sites." });
  }

  return {
    valid: issues.filter(i => i.severity === "error").length === 0,
    tags: processedTags,
    hasXDefault,
    issues,
    languageCoverage,
  };
}

router.post("/hreflang/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeHreflangBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = analyzeHreflang(parsed.data.tags, parsed.data.pageUrl);
  res.json(result);
});

export default router;
