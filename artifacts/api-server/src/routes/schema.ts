import { Router } from "express";
import { GenerateSchemaBody, ValidateSchemaBody } from "@workspace/api-zod";

const router = Router();

const SCHEMA_REQUIRED_PROPS: Record<string, string[]> = {
  Article: ["headline", "author", "datePublished"],
  Product: ["name"],
  Organization: ["name"],
  FAQPage: ["mainEntity"],
  BreadcrumbList: ["itemListElement"],
  LocalBusiness: ["name", "address"],
  Person: ["name"],
  Event: ["name", "startDate"],
  Review: ["reviewRating", "itemReviewed"],
};

const SCHEMA_OPTIONAL_PROPS: Record<string, string[]> = {
  Article: ["description", "image", "url", "publisher", "dateModified"],
  Product: ["description", "image", "offers", "brand", "sku"],
  Organization: ["url", "logo", "contactPoint", "sameAs"],
  FAQPage: [],
  BreadcrumbList: [],
  LocalBusiness: ["telephone", "openingHours", "url", "geo"],
  Person: ["jobTitle", "email", "url", "sameAs"],
  Event: ["endDate", "location", "description", "offers", "organizer"],
  Review: ["author", "datePublished", "reviewBody"],
};

const SCHEMA_TEMPLATES: Record<string, Record<string, unknown>> = {
  Article: {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Your Article Title",
    description: "A brief description of your article",
    author: { "@type": "Person", name: "Author Name" },
    datePublished: "2024-01-01",
    dateModified: "2024-01-01",
    image: "https://example.com/image.jpg",
    publisher: {
      "@type": "Organization",
      name: "Publisher Name",
      logo: { "@type": "ImageObject", url: "https://example.com/logo.jpg" },
    },
    url: "https://example.com/article",
  },
  Product: {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Product Name",
    description: "Product description",
    image: "https://example.com/product.jpg",
    brand: { "@type": "Brand", name: "Brand Name" },
    sku: "SKU123",
    offers: {
      "@type": "Offer",
      url: "https://example.com/product",
      priceCurrency: "USD",
      price: "29.99",
      availability: "https://schema.org/InStock",
    },
  },
  Organization: {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Organization Name",
    url: "https://example.com",
    logo: "https://example.com/logo.jpg",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+1-800-000-0000",
      contactType: "customer service",
    },
    sameAs: ["https://twitter.com/org", "https://linkedin.com/company/org"],
  },
  FAQPage: {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is your question?",
        acceptedAnswer: { "@type": "Answer", text: "Your answer here." },
      },
    ],
  },
  BreadcrumbList: {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://example.com" },
      { "@type": "ListItem", position: 2, name: "Category", item: "https://example.com/category" },
      { "@type": "ListItem", position: 3, name: "Page Title", item: "https://example.com/category/page" },
    ],
  },
  LocalBusiness: {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Business Name",
    address: {
      "@type": "PostalAddress",
      streetAddress: "123 Main St",
      addressLocality: "City",
      addressRegion: "State",
      postalCode: "12345",
      addressCountry: "US",
    },
    telephone: "+1-800-000-0000",
    openingHours: "Mo-Fr 09:00-17:00",
    url: "https://example.com",
  },
  Person: {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Full Name",
    jobTitle: "Job Title",
    email: "person@example.com",
    url: "https://example.com/person",
    sameAs: ["https://twitter.com/handle", "https://linkedin.com/in/handle"],
  },
  Event: {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "Event Name",
    startDate: "2024-06-01T09:00:00",
    endDate: "2024-06-01T17:00:00",
    location: {
      "@type": "Place",
      name: "Venue Name",
      address: {
        "@type": "PostalAddress",
        streetAddress: "123 Event St",
        addressLocality: "City",
        addressCountry: "US",
      },
    },
    description: "Event description",
    organizer: { "@type": "Organization", name: "Organizer Name" },
  },
  Review: {
    "@context": "https://schema.org",
    "@type": "Review",
    reviewRating: { "@type": "Rating", ratingValue: "4", bestRating: "5" },
    itemReviewed: { "@type": "Product", name: "Product Name" },
    author: { "@type": "Person", name: "Reviewer Name" },
    datePublished: "2024-01-01",
    reviewBody: "This is the review content.",
  },
};

router.post("/schema/generate", async (req, res): Promise<void> => {
  const parsed = GenerateSchemaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { type, data } = parsed.data;
  const template = SCHEMA_TEMPLATES[type] ?? { "@context": "https://schema.org", "@type": type };
  const merged = { ...template, ...(data as Record<string, unknown>), "@context": "https://schema.org", "@type": type };
  const jsonLd = JSON.stringify(merged, null, 2);

  res.json({ jsonLd, type });
});

router.post("/schema/validate", async (req, res): Promise<void> => {
  const parsed = ValidateSchemaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { jsonLd } = parsed.data;
  const issues: Array<{ severity: "error" | "warning" | "info"; message: string; line?: number }> = [];
  let schemaObj: Record<string, unknown>;

  try {
    schemaObj = JSON.parse(jsonLd) as Record<string, unknown>;
  } catch (e) {
    res.json({
      valid: false,
      type: null,
      issues: [{ severity: "error", message: `Invalid JSON: ${(e as Error).message}` }],
      properties: [],
    });
    return;
  }

  if (!schemaObj["@context"]) {
    issues.push({ severity: "error", message: 'Missing "@context" — should be "https://schema.org"' });
  }

  if (!schemaObj["@type"]) {
    issues.push({ severity: "error", message: 'Missing "@type" — specify the schema type (e.g. "Article", "Product")' });
    res.json({ valid: false, type: null, issues, properties: [] });
    return;
  }

  const schemaType = String(schemaObj["@type"]);
  const requiredProps = SCHEMA_REQUIRED_PROPS[schemaType] ?? [];
  const optionalProps = SCHEMA_OPTIONAL_PROPS[schemaType] ?? [];
  const allProps = [...requiredProps, ...optionalProps];
  const properties: Array<{ name: string; present: boolean; required: boolean }> = [];

  for (const prop of requiredProps) {
    const present = prop in schemaObj && schemaObj[prop] != null;
    if (!present) {
      issues.push({ severity: "error", message: `Missing required property "${prop}" for @type "${schemaType}"` });
    }
    properties.push({ name: prop, present, required: true });
  }

  for (const prop of optionalProps) {
    properties.push({ name: prop, present: prop in schemaObj && schemaObj[prop] != null, required: false });
  }

  for (const key of Object.keys(schemaObj)) {
    if (!key.startsWith("@") && allProps.length > 0 && !allProps.includes(key)) {
      issues.push({ severity: "info", message: `Property "${key}" is non-standard for @type "${schemaType}" (may still be valid)` });
    }
  }

  res.json({
    valid: issues.filter(i => i.severity === "error").length === 0,
    type: schemaType,
    issues,
    properties,
  });
});

export default router;
