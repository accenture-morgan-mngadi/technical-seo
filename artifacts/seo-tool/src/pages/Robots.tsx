import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IssueList } from "@/components/IssueList";
import { useAnalyzeRobots } from "@workspace/api-client-react";
import { exportCsv, exportJson } from "@/lib/export";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";

export default function Robots() {
  const [content, setContent] = useState("User-agent: *\nDisallow: /admin\nAllow: /");
  const [testUrl, setTestUrl] = useState("");
  
  const analyze = useAnalyzeRobots();

  const handleAnalyze = () => {
    analyze.mutate({ data: { content, testUrl: testUrl || undefined } });
  };

  const handleExportCsv = () => {
    if (!analyze.data) return;
    const rules = analyze.data.rules.flatMap(r => 
      r.rules.map(rule => ({
        userAgent: r.userAgent,
        directive: rule.directive,
        path: rule.path
      }))
    );
    exportCsv(rules, "robots-rules.csv");
  };

  const handleExportJson = () => {
    if (!analyze.data) return;
    exportJson(analyze.data, "robots-analysis.json");
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title="Robots.txt Tester" 
        description="Analyze robots.txt syntax and test URL accessibility rules against specified user agents." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Robots.txt Content</label>
            <Textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="font-mono text-sm h-64 rounded-none bg-card border-border focus-visible:ring-primary focus-visible:border-primary resize-none"
              placeholder="User-agent: *"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Test URL (Optional)</label>
            <Input 
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              className="rounded-none bg-card border-border"
              placeholder="https://example.com/admin/settings"
            />
          </div>
          <Button 
            onClick={handleAnalyze} 
            disabled={analyze.isPending}
            className="w-full rounded-none"
          >
            {analyze.isPending ? "Analyzing..." : "Analyze File"}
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
                    <h3 className="font-semibold text-sm mb-2 uppercase tracking-wider text-muted-foreground">Test URL Result</h3>
                    <div className="flex items-center gap-3">
                      <Badge variant={analyze.data.testUrlResult.allowed ? "default" : "destructive"} className="rounded-none">
                        {analyze.data.testUrlResult.allowed ? "ALLOWED" : "DISALLOWED"}
                      </Badge>
                      <span className="text-sm font-mono">{testUrl}</span>
                    </div>
                    {analyze.data.testUrlResult.matchedRule && (
                      <p className="text-xs mt-2 text-muted-foreground font-mono">Matched rule: {analyze.data.testUrlResult.matchedRule}</p>
                    )}
                  </div>
                )}

                <IssueList issues={analyze.data.issues} />

                <div>
                  <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Parsed Rules</h3>
                  {analyze.data.rules.length > 0 ? (
                    <div className="space-y-4">
                      {analyze.data.rules.map((ruleGroup, idx) => (
                        <div key={idx} className="border border-border p-4 bg-background">
                          <div className="font-mono text-sm font-bold text-primary mb-2">User-agent: {ruleGroup.userAgent}</div>
                          <div className="space-y-1">
                            {ruleGroup.rules.map((r, i) => (
                              <div key={i} className="flex items-center text-sm font-mono gap-2">
                                <span className={r.directive.toLowerCase() === 'allow' ? 'text-green-500' : 'text-red-500'}>{r.directive}:</span>
                                <span>{r.path}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No rules parsed.</p>
                  )}
                </div>
                
                {analyze.data.sitemaps.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Sitemaps</h3>
                    <ul className="list-disc list-inside text-sm font-mono space-y-1 pl-4">
                      {analyze.data.sitemaps.map((s, i) => (
                        <li key={i} className="truncate">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
