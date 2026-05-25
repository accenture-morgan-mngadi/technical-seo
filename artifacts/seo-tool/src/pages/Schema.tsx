import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IssueList } from "@/components/IssueList";
import { useGenerateSchema, useValidateSchema } from "@workspace/api-client-react";
import { exportJson, downloadData } from "@/lib/export";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download } from "lucide-react";

const SCHEMA_TYPES = [
  "Article", "Product", "Organization", "FAQPage", 
  "BreadcrumbList", "LocalBusiness", "Person", "Event", "Review"
];

const DEFAULT_DATA = {
  Article: { headline: "Guide to Technical SEO", datePublished: "2024-01-01", author: "Accenture" },
  Product: { name: "SEO Suite Tool", description: "Enterprise tools", price: "99", currency: "USD" },
  Organization: { name: "Accenture", url: "https://accenture.com", logo: "https://example.com/logo.png" },
};

export default function Schema() {
  const [schemaType, setSchemaType] = useState("Article");
  const [jsonData, setJsonData] = useState(JSON.stringify(DEFAULT_DATA.Article, null, 2));
  
  const generate = useGenerateSchema();
  const [validatorContent, setValidatorContent] = useState("");
  const validate = useValidateSchema();

  const handleGenerate = () => {
    try {
      const parsed = JSON.parse(jsonData);
      generate.mutate({ data: { type: schemaType, data: parsed } });
    } catch (e) {
      alert("Invalid JSON data");
    }
  };

  const handleValidate = () => {
    validate.mutate({ data: { jsonLd: validatorContent } });
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title="Schema Markup Tool" 
        description="Generate JSON-LD structured data and validate existing markup against Schema.org types." 
      />

      <Tabs defaultValue="generator" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-none bg-sidebar border border-border p-0 h-auto">
          <TabsTrigger value="generator" className="rounded-none py-3 data-[state=active]:bg-card data-[state=active]:text-primary border-r border-transparent data-[state=active]:border-border font-mono uppercase tracking-wider text-xs">Generator</TabsTrigger>
          <TabsTrigger value="validator" className="rounded-none py-3 data-[state=active]:bg-card data-[state=active]:text-primary border-l border-transparent data-[state=active]:border-border font-mono uppercase tracking-wider text-xs">Validator</TabsTrigger>
        </TabsList>
        
        <TabsContent value="generator" className="mt-6 border border-border p-6 bg-card space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Schema Type</label>
                <Select value={schemaType} onValueChange={(v) => {
                  setSchemaType(v);
                  if (DEFAULT_DATA[v as keyof typeof DEFAULT_DATA]) {
                    setJsonData(JSON.stringify(DEFAULT_DATA[v as keyof typeof DEFAULT_DATA], null, 2));
                  } else {
                    setJsonData("{\n  \n}");
                  }
                }}>
                  <SelectTrigger className="rounded-none bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-none border-border">
                    {SCHEMA_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Properties (JSON)</label>
                <Textarea 
                  value={jsonData}
                  onChange={(e) => setJsonData(e.target.value)}
                  className="font-mono text-sm h-48 rounded-none bg-background border-border"
                />
              </div>
              <Button onClick={handleGenerate} disabled={generate.isPending} className="w-full rounded-none">
                {generate.isPending ? "Generating..." : "Generate JSON-LD"}
              </Button>
            </div>
            
            <div>
              {generate.data && (
                <div className="h-full flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-sm uppercase tracking-wider">Output</h3>
                    <Button variant="outline" size="sm" onClick={() => downloadData(generate.data.jsonLd, "schema.jsonld", "application/ld+json")} className="rounded-none h-8">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                  <Textarea 
                    readOnly
                    value={generate.data.jsonLd}
                    className="font-mono text-sm flex-1 rounded-none bg-[#0a0a0a] text-primary border-border min-h-[250px]"
                  />
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="validator" className="mt-6 border border-border p-6 bg-card space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">JSON-LD Script</label>
            <Textarea 
              value={validatorContent}
              onChange={(e) => setValidatorContent(e.target.value)}
              className="font-mono text-sm h-48 rounded-none bg-background border-border"
              placeholder='<script type="application/ld+json">{...}</script>'
            />
          </div>
          <Button onClick={handleValidate} disabled={validate.isPending || !validatorContent.trim()} className="w-full rounded-none">
            {validate.isPending ? "Validating..." : "Validate Markup"}
          </Button>

          {validate.data && (
            <div className="mt-8 space-y-6">
              <div className="flex items-center gap-4 border-b border-border pb-4">
                <Badge variant={validate.data.valid ? "default" : "destructive"} className="rounded-none">
                  {validate.data.valid ? "VALID" : "INVALID"}
                </Badge>
                {validate.data.type && <div className="font-mono text-sm">Type: {validate.data.type}</div>}
              </div>
              
              <IssueList issues={validate.data.issues} />

              {validate.data.properties && validate.data.properties.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-muted-foreground">Properties Found</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {validate.data.properties.map((p, i) => (
                      <div key={i} className={`p-2 border border-border text-xs font-mono flex items-center justify-between ${p.present ? 'bg-primary/5 text-primary' : 'bg-destructive/5 text-destructive'}`}>
                        <span>{p.name}</span>
                        {p.required && <Badge variant="outline" className="rounded-none text-[10px] uppercase h-5">Req</Badge>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
