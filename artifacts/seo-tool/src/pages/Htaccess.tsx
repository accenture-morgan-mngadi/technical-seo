import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IssueList } from "@/components/IssueList";
import { useAnalyzeHtaccess } from "@workspace/api-client-react";
import { exportCsv, exportJson } from "@/lib/export";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";

export default function Htaccess() {
  const [content, setContent] = useState("RewriteEngine On\nRewriteRule ^old-page\\.html$ /new-page [R=301,L]");
  const [testUrl, setTestUrl] = useState("");
  
  const analyze = useAnalyzeHtaccess();

  const handleAnalyze = () => {
    analyze.mutate({ data: { content, testUrl: testUrl || undefined } });
  };

  const handleExportCsv = () => {
    if (!analyze.data) return;
    exportCsv(analyze.data.redirects, "htaccess-rules.csv");
  };

  const handleExportJson = () => {
    if (!analyze.data) return;
    exportJson(analyze.data, "htaccess-analysis.json");
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title=".htaccess Redirect Tester" 
        description="Analyze Apache .htaccess rules and simulate URL redirect chains." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">.htaccess Content</label>
            <Textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="font-mono text-sm h-64 rounded-none bg-card border-border focus-visible:ring-primary focus-visible:border-primary resize-none whitespace-pre"
              placeholder="RewriteEngine On"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Test URL (Optional)</label>
            <Input 
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              className="rounded-none bg-card border-border font-mono text-sm"
              placeholder="https://example.com/old-page.html"
            />
          </div>
          <Button 
            onClick={handleAnalyze} 
            disabled={analyze.isPending}
            className="w-full rounded-none"
          >
            {analyze.isPending ? "Analyzing..." : "Analyze Rules"}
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
                {analyze.data.testUrlResult && (
                  <div className="p-4 border border-border bg-background">
                    <h3 className="font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">Test URL Simulation</h3>
                    {analyze.data.testUrlResult.finalDestination ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-mono opacity-60">
                          <span>{testUrl}</span>
                        </div>
                        <div className="text-primary ml-4 border-l-2 border-primary/30 pl-4 py-2 text-sm font-mono break-all">
                          ↳ {analyze.data.testUrlResult.finalDestination}
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm font-mono opacity-80">No redirect matched.</div>
                    )}
                  </div>
                )}

                <IssueList issues={analyze.data.issues} />

                <div>
                  <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Parsed Redirects</h3>
                  {analyze.data.redirects.length > 0 ? (
                    <div className="space-y-2">
                      {analyze.data.redirects.map((r, i) => (
                        <div key={i} className="border border-border p-3 bg-background font-mono text-sm grid grid-cols-[auto_1fr] gap-4">
                          <div className="text-primary font-bold">[{r.statusCode}]</div>
                          <div className="space-y-1 overflow-hidden">
                            <div className="truncate text-muted-foreground">{r.from}</div>
                            <div className="truncate text-foreground">→ {r.to}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No redirect rules found.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
