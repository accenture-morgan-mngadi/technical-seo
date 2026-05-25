interface Issue {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
}

interface SchemaProperty {
  name: string;
  present: boolean;
  required: boolean;
}

type SchemaData = Record<string, unknown>;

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
  WebPage: ["name"],
  VideoObject: ["name", "description", "thumbnailUrl", "uploadDate"],
};

const SCHEMA_OPTIONAL_PROPS: Record<string, string[]> = {
  Article: ["description", "image", "url", "publisher"],
  Product: ["description", "image", "offers", "brand", "sku"],
  Organization: ["url", "logo", "contactPoint", "sameAs"],
  FAQPage: [],
  BreadcrumbList: [],
  LocalBusiness: ["telephone", "openingHours", "url", "geo"],
  Person: ["jobTitle", "email", "url", "sameAs"],
  Event: ["endDate", "location", "description", "offers", "organizer"],
  Review: ["author", "datePublished", "reviewBody"],
  WebPage: ["description", "url"],
  VideoObject: ["duration", "contentUrl", "embedUrl"],
};

const SCHEMA_TEMPLATES: Record<string, SchemaData> = {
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
      { "@type": "ListItem", position: 3, name: "Page", item: "https://example.com/category/page" },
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
    sameAs: ["https://twitter.com/person", "https://linkedin.com/in/person"],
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
    itemReviewed: { "@type": "Product", name: "Product Being Reviewed" },
    author: { "@type": "Person", name: "Reviewer Name" },
    datePublished: "2024-01-01",
    reviewBody: "This is the review content.",
  },
};

export function generateSchema(type: string, data: SchemaData): { jsonLd: string; type: string } {
  const template = SCHEMA_TEMPLATES[type] ?? {
    "@context": "https://schema.org",
    "@type": type,
    name: "Your Name",
  };

  const merged = { ...template, ...data, "@context": "https://schema.org", "@type": type };
  const jsonLd = JSON.stringify(merged, null, 2);
  return { jsonLd, type };
}

export function validateSchema(jsonLd: string): {
  valid: boolean;
  type: string | null;
  issues: Issue[];
  properties: SchemaProperty[];
} {
  const issues: Issue[] = [];
  let parsed: SchemaData | null = null;

  try {
    parsed = JSON.parse(jsonLd) as SchemaData;
  } catch (e) {
    return {
      valid: false,
      type: null,
      issues: [{ severity: "error", message: `Invalid JSON: ${(e as Error).message}` }],
      properties: [],
    };
  }

  if (!parsed["@context"]) {
    issues.push({ severity: "error", message: 'Missing "@context" property. Should be "https://schema.org".' });
  } else if (parsed["@context"] !== "https://schema.org" && parsed["@context"] !== "http://schema.org") {
    issues.push({ severity: "warning", message: `"@context" should be "https://schema.org" (found: "${parsed["@context"]}")` });
  }

  if (!parsed["@type"]) {
    issues.push({ severity: "error", message: 'Missing "@type" property. Specify the schema type (e.g., "Article", "Product").' });
    return { valid: false, type: null, issues, properties: [] };
  }

  const schemaType = String(parsed["@type"]);
  const requiredProps = SCHEMA_REQUIRED_PROPS[schemaType] ?? [];
  const optionalProps = SCHEMA_OPTIONAL_PROPS[schemaType] ?? [];
  const allProps = [...requiredProps, ...optionalProps];
  const properties: SchemaProperty[] = [];

  for (const prop of requiredProps) {
    const present = prop in parsed && parsed[prop] != null;
    if (!present) {
      issues.push({ severity: "error", message: `Missing required property "${prop}" for @type "${schemaType}"` });
    }
    properties.push({ name: prop, present, required: true });
  }

  for (const prop of optionalProps) {
    const present = prop in parsed && parsed[prop] != null;
    properties.push({ name: prop, present, required: false });
  }

  for (const key of Object.keys(parsed)) {
    if (!key.startsWith("@") && allProps.length > 0 && !allProps.includes(key)) {
      issues.push({ severity: "info", message: `Property "${key}" is not in the standard set for @type "${schemaType}" but may still be valid` });
    }
  }

  if (schemaType === "Article" && typeof parsed["datePublished"] === "string") {
    if (!/^\d{4}-\d{2}-\d{2}/.test(parsed["datePublished"])) {
      issues.push({ severity: "warning", message: '"datePublished" should use ISO 8601 date format (YYYY-MM-DD)' });
    }
  }

  return {
    valid: issues.filter((i) => i.severity === "error").length === 0,
    type: schemaType,
    issues,
    properties,
  };
}
