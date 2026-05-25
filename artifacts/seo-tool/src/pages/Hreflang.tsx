import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IssueList } from "@/components/IssueList";
import { useAnalyzeHreflang } from "@workspace/api-client-react";
import { exportCsv, exportJson } from "@/lib/export";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";

export default function Hreflang() {
  const [content, setContent] = useState("<link rel=\"alternate\" hreflang=\"en\" href=\"https://example.com/en\" />\n<link rel=\"alternate\" hreflang=\"x-default\" href=\"https://example.com/\" />");
  const [pageUrl, setPageUrl] = useState("https://example.com/en");
  
  const analyze = useAnalyzeHreflang();

  const handleAnalyze = () => {
    // Basic regex to extract tags from raw HTML input
    const linkRegex = /<link[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
    const tags = [];
    let match;
    while ((match = linkRegex.exec(content)) !== null) {
      tags.push({ lang: match[1], url: match[2] });
    }
    analyze.mutate({ data: { tags, pageUrl: pageUrl || undefined } });
  };

  const handleExportCsv = () => {
    if (!analyze.data) return;
    exportCsv(analyze.data.tags, "hreflang-tags.csv");
  };

  const handleExportJson = () => {
    if (!analyze.data) return;
    exportJson(analyze.data, "hreflang-analysis.json");
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title="Hreflang Tag Tester" 
        description="Ensure correct international targeting and language coverage." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Hreflang HTML Tags</label>
            <Textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="font-mono text-sm h-64 rounded-none bg-card border-border focus-visible:ring-primary focus-visible:border-primary resize-none whitespace-pre"
              placeholder='<link rel="alternate" hreflang="en" href="..." />'
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Current Page URL (Optional for self-reference check)</label>
            <Input 
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              className="rounded-none bg-card border-border font-mono text-sm"
              placeholder="https://example.com/en"
            />
          </div>
          <Button 
            onClick={handleAnalyze} 
            disabled={analyze.isPending}
            className="w-full rounded-none"
          >
            {analyze.isPending ? "Analyzing..." : "Analyze Tags"}
          </Button>
        </div>

        <div>
          {analyze.data && (
            <Card className="rounded-none border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border">
                <CardTitle className="text-lg font-bold">Analysis Results</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant={analyze.data.valid ? "default" : "destructive"} className="rounded-none">
                    {analyze.data.valid ? "VALID" : "INVALID"}
                  </Badge>
                  <Button variant="outline" size="icon" onClick={handleExportCsv} title="Export CSV" className="h-8 w-8 rounded-none">
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={handleExportJson} title="Export JSON" className="h-8 w-8 rounded-none">
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border border-border bg-background">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Total Tags</div>
                    <div className="text-2xl font-mono text-foreground">{analyze.data.tags.length}</div>
                  </div>
                  <div className="p-4 border border-border bg-background">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">x-default</div>
                    <div className="text-lg font-mono mt-1">
                       {analyze.data.hasXDefault ? <span className="text-green-500">Present</span> : <span className="text-red-500">Missing</span>}
                    </div>
                  </div>
                </div>

                <IssueList issues={analyze.data.issues} />

                {analyze.data.languageCoverage && analyze.data.languageCoverage.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Language Coverage</h3>
                    <div className="flex flex-wrap gap-2">
                      {analyze.data.languageCoverage.map((lang, i) => (
                        <Badge key={i} variant="outline" className="rounded-none border-primary text-primary bg-primary/10 font-mono">
                          {lang}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                <div>
                  <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Extracted Tags</h3>
                  <div className="space-y-2">
                    {analyze.data.tags.map((t, i) => (
                      <div key={i} className="border border-border p-3 bg-background flex flex-col gap-1">
                        <div className="font-mono text-sm font-bold text-primary">{t.lang}</div>
                        <div className="font-mono text-xs opacity-80 break-all">{t.url}</div>
                      </div>
                    ))}
                  </div>
                </div>

              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
