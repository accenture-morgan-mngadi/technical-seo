import React from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Code, Globe, Search, FileJson, ArrowRight } from "lucide-react";
import { useHealthCheck } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";

const TOOLS = [
  {
    title: "Robots.txt Tester",
    description: "Validate robots.txt syntax and test URL accessibility rules.",
    href: "/robots",
    icon: FileText
  },
  {
    title: ".htaccess Redirect",
    description: "Analyze and validate Apache redirect rules and conditions.",
    href: "/htaccess",
    icon: Code
  },
  {
    title: "XML Sitemap",
    description: "Generate and validate comprehensive XML sitemaps.",
    href: "/sitemap",
    icon: Globe
  },
  {
    title: "Hreflang Validator",
    description: "Ensure correct international targeting and language coverage.",
    href: "/hreflang",
    icon: Globe
  },
  {
    title: "SERP Simulator",
    description: "Preview metadata appearance on Google desktop and mobile.",
    href: "/serp",
    icon: Search
  },
  {
    title: "Schema Generator",
    description: "Build and validate structured data for rich snippets.",
    href: "/schema",
    icon: FileJson
  }
];

export default function Home() {
  const { data: health } = useHealthCheck();

  return (
    <div className="flex flex-col min-h-full">
      <header className="px-8 py-10 border-b border-border bg-card/30">
        <div className="max-w-5xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-6 h-6 bg-primary" />
            <h1 className="text-3xl font-bold tracking-tighter uppercase">Technical SEO Suite</h1>
            {health && (
              <Badge variant="outline" className="ml-4 font-mono text-xs rounded-none border-primary text-primary">
                SYSTEM {health.status.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground text-lg max-w-3xl leading-relaxed">
            Enterprise-grade diagnostic tools for search engine optimization. Precision instruments built to validate, simulate, and generate critical technical requirements.
          </p>
        </div>
      </header>

      <div className="p-8 flex-1 bg-background">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl">
          {TOOLS.map((tool) => (
            <Card key={tool.href} className="rounded-none border-border hover:border-primary/50 transition-colors bg-card">
              <CardHeader className="pb-4">
                <tool.icon className="w-6 h-6 text-primary mb-2" />
                <CardTitle className="text-lg">{tool.title}</CardTitle>
                <CardDescription className="text-sm">{tool.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full rounded-none justify-between group">
                  <Link href={tool.href}>
                    Launch Tool
                    <ArrowRight className="w-4 h-4 ml-2 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 max-w-7xl">
          <Card className="rounded-none border-border bg-sidebar overflow-hidden relative">
            <div className="absolute right-0 top-0 w-64 h-64 bg-primary/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
            <div className="p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
              <div>
                <h3 className="text-2xl font-bold mb-2">Technical SEO Insights</h3>
                <p className="text-muted-foreground max-w-xl">
                  Deep dives into indexing strategies, performance optimization, and algorithmic shifts from Accenture's SEO engineers.
                </p>
              </div>
              <Button asChild size="lg" className="rounded-none shrink-0 bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/blog">Read Insights</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
