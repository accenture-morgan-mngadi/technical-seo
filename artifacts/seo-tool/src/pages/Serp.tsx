import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { usePreviewSerp } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Serp() {
  const [title, setTitle] = useState("Technical SEO Suite - Enterprise Tools for Engineers");
  const [description, setDescription] = useState("Enterprise-grade diagnostic tools for search engine optimization. Precision instruments built to validate, simulate, and generate critical technical requirements.");
  const [url, setUrl] = useState("https://seosuite.accenture.com/tools");
  const [isMobile, setIsMobile] = useState(false);
  
  const preview = usePreviewSerp();

  const handlePreview = () => {
    preview.mutate({ data: { title, description, url, isMobile } });
  };

  React.useEffect(() => {
    handlePreview();
  }, [isMobile]);

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <PageHeader 
        title="SERP Snippet Simulator" 
        description="Preview how your metadata will appear in Google search results and optimize character counts." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">Page Title</label>
              {preview.data && (
                <span className={`text-xs font-mono ${preview.data.titleStatus === 'too_long' ? 'text-destructive' : preview.data.titleStatus === 'too_short' ? 'text-yellow-500' : 'text-green-500'}`}>
                  {preview.data.titleLength}px
                </span>
              )}
            </div>
            <Input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-none bg-card border-border"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">Meta Description</label>
              {preview.data && (
                <span className={`text-xs font-mono ${preview.data.descriptionStatus === 'too_long' ? 'text-destructive' : preview.data.descriptionStatus === 'too_short' ? 'text-yellow-500' : 'text-green-500'}`}>
                  {preview.data.descriptionLength}px
                </span>
              )}
            </div>
            <Textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-24 rounded-none bg-card border-border resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">URL</label>
            <Input 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="rounded-none bg-card border-border font-mono text-sm"
            />
          </div>
          <Button 
            onClick={handlePreview} 
            disabled={preview.isPending}
            className="w-full rounded-none"
          >
            {preview.isPending ? "Generating Preview..." : "Update Preview"}
          </Button>
          
          {preview.data?.warnings && preview.data.warnings.length > 0 && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-sm">
              <ul className="list-disc list-inside space-y-1">
                {preview.data.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="flex items-center gap-2 mb-4 border-b border-border pb-4">
            <Button 
              variant={isMobile ? "outline" : "default"} 
              size="sm" 
              onClick={() => setIsMobile(false)}
              className="rounded-none uppercase tracking-wider text-xs font-bold"
            >
              Desktop
            </Button>
            <Button 
              variant={!isMobile ? "outline" : "default"} 
              size="sm" 
              onClick={() => setIsMobile(true)}
              className="rounded-none uppercase tracking-wider text-xs font-bold"
            >
              Mobile
            </Button>
          </div>

          <Card className="rounded-none border-border bg-card p-6 min-h-[200px]">
            {preview.data ? (
              <div className={`google-preview-wrapper ${isMobile ? 'max-w-[375px] mx-auto border-x border-b border-t-8 border-t-border rounded-t-xl pb-4' : ''}`}>
                <div className="font-sans text-left bg-white dark:bg-[#202124] p-4 text-[#4d5156] dark:text-[#bdc1c6]">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-7 h-7 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-xs font-bold overflow-hidden">
                      <span className="text-gray-500 dark:text-gray-300">W</span>
                    </div>
                    <div>
                      <div className="text-sm text-[#202124] dark:text-[#dadce0] truncate max-w-[280px]">
                        {new URL(url).hostname}
                      </div>
                      <div className="text-[12px] text-[#4d5156] dark:text-[#bdc1c6] truncate max-w-[280px]">
                        {url}
                      </div>
                    </div>
                  </div>
                  <h3 className="text-xl text-[#1a0dab] dark:text-[#8ab4f8] hover:underline cursor-pointer mb-1 leading-tight">
                    {preview.data.truncatedTitle || title}
                  </h3>
                  <div className="text-sm text-[#4d5156] dark:text-[#bdc1c6] leading-snug">
                    {preview.data.truncatedDescription || description}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground text-sm uppercase tracking-wider">
                Click Update Preview to simulate SERP
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
