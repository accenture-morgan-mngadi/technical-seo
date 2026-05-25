import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IssueList } from "@/components/IssueList";
import { useGenerateSitemap, useValidateSitemap } from "@workspace/api-client-react";
import { exportCsv, exportJson, downloadData } from "@/lib/export";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download } from "lucide-react";

export default function Sitemap() {
  // Generator State
  const [urlList, setUrlList] = useState("https://example.com/\nhttps://example.com/about\nhttps://example.com/contact");
  const generate = useGenerateSitemap();

  // Validator State
  const [xmlContent, setXmlContent] = useState(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://example.com/</loc>\n  </url>\n</urlset>`);
  const validate = useValidateSitemap();

  const handleGenerate = () => {
    const urls = urlList.split("\n").map(u => u.trim()).filter(Boolean);
    const entries = urls.map(url => ({ url }));
    generate.mutate({ data: { entries } });
  };

  const handleValidate = () => {
    validate.mutate({ data: { xml: xmlContent } });
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title="XML Sitemap Tool" 
        description="Generate robust XML sitemaps from URL lists or validate existing sitemap syntax against standards." 
      />

      <Tabs defaultValue="generator" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-none bg-sidebar border border-border p-0 h-auto">
          <TabsTrigger value="generator" className="rounded-none py-3 data-[state=active]:bg-card data-[state=active]:text-primary border-r border-transparent data-[state=active]:border-border font-mono uppercase tracking-wider text-xs">Generator</TabsTrigger>
          <TabsTrigger value="validator" className="rounded-none py-3 data-[state=active]:bg-card data-[state=active]:text-primary border-l border-transparent data-[state=active]:border-border font-mono uppercase tracking-wider text-xs">Validator</TabsTrigger>
        </TabsList>
        
        <TabsContent value="generator" className="mt-6 border border-border p-6 bg-card space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">URL List (One per line)</label>
            <Textarea 
              value={urlList}
              onChange={(e) => setUrlList(e.target.value)}
              className="font-mono text-sm h-64 rounded-none bg-background border-border focus-visible:ring-primary focus-visible:border-primary resize-none whitespace-pre"
              placeholder="https://example.com/"
            />
          </div>
          <Button 
            onClick={handleGenerate} 
            disabled={generate.isPending || !urlList.trim()}
            className="w-full rounded-none"
          >
            {generate.isPending ? "Generating..." : "Generate XML"}
          </Button>

          {generate.data && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Generated XML Sitemap ({generate.data.urlCount} URLs)</h3>
                <Button variant="outline" size="sm" onClick={() => downloadData(generate.data.xml, "sitemap.xml", "application/xml")} className="rounded-none">
                  <Download className="w-4 h-4 mr-2" /> Download XML
                </Button>
              </div>
              <Textarea 
                readOnly
                value={generate.data.xml}
                className="font-mono text-sm h-64 rounded-none bg-background border-border"
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="validator" className="mt-6 border border-border p-6 bg-card space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Sitemap XML Content</label>
            <Textarea 
              value={xmlContent}
              onChange={(e) => setXmlContent(e.target.value)}
              className="font-mono text-sm h-64 rounded-none bg-background border-border focus-visible:ring-primary focus-visible:border-primary resize-none whitespace-pre"
              placeholder="<?xml version='1.0' encoding='UTF-8'?>"
            />
          </div>
          <Button 
            onClick={handleValidate} 
            disabled={validate.isPending || !xmlContent.trim()}
            className="w-full rounded-none"
          >
            {validate.isPending ? "Validating..." : "Validate Sitemap"}
          </Button>

          {validate.data && (
            <div className="mt-8 space-y-6">
              <div className="flex items-center gap-4 border-b border-border pb-4">
                <Badge variant={validate.data.valid ? "default" : "destructive"} className="rounded-none">
                  {validate.data.valid ? "VALID" : "INVALID"}
                </Badge>
                <div className="font-mono text-sm">URL Count: {validate.data.urlCount}</div>
                <div className="flex gap-2 ml-auto">
                  <Button variant="outline" size="sm" onClick={() => exportJson(validate.data, "sitemap-validation.json")} className="rounded-none h-8">JSON</Button>
                  {validate.data.entries && validate.data.entries.length > 0 && (
                    <Button variant="outline" size="sm" onClick={() => exportCsv(validate.data.entries!, "sitemap-entries.csv")} className="rounded-none h-8">CSV</Button>
                  )}
                </div>
              </div>
              <IssueList issues={validate.data.issues} />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
