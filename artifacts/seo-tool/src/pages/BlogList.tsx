import React, { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useListBlogPosts, useGetBlogStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export default function BlogList() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  
  const { data: posts, isLoading: postsLoading } = useListBlogPosts(
    { category }, 
    { query: { queryKey: ['blogList', category] } }
  );
  
  const { data: stats } = useGetBlogStats();

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <PageHeader 
        title="Technical SEO Insights" 
        description="Engineering deep dives, algorithm analysis, and automation workflows from Accenture's SEO team." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
          {postsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-48 bg-card border border-border animate-pulse" />
              ))}
            </div>
          ) : posts?.length ? (
            <div className="space-y-6">
              {posts.map(post => (
                <Card key={post.id} className="rounded-none border-border bg-card group hover:border-primary/50 transition-colors">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <Badge variant="outline" className="rounded-none border-primary text-primary bg-primary/5 font-mono text-[10px] uppercase">
                        {post.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono">{format(new Date(post.publishedAt), 'MMM dd, yyyy')}</span>
                      <span className="text-xs text-muted-foreground font-mono ml-auto">{post.readingTime} MIN READ</span>
                    </div>
                    <CardTitle className="text-2xl group-hover:text-primary transition-colors">
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </CardContent>
                  <CardFooter className="border-t border-border pt-4 bg-background/50 flex justify-between items-center">
                    <span className="text-sm font-mono text-muted-foreground uppercase tracking-wider">BY {post.author}</span>
                    <Button asChild variant="ghost" size="sm" className="rounded-none hover:text-primary">
                      <Link href={`/blog/${post.slug}`}>Read Article →</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center border border-border text-muted-foreground">
              No articles found in this category.
            </div>
          )}
        </div>

        <div className="space-y-8">
          {stats && (
            <>
              <div className="p-6 border border-border bg-card">
                <h3 className="font-bold uppercase tracking-wider text-sm mb-4 border-b border-border pb-2">Categories</h3>
                <div className="space-y-2">
                  <button 
                    onClick={() => setCategory(undefined)}
                    className={`w-full text-left text-sm font-mono flex justify-between items-center p-2 hover:bg-accent ${!category ? 'text-primary border-l-2 border-primary bg-primary/5' : 'text-muted-foreground'}`}
                  >
                    <span>ALL</span>
                    <span>{stats.totalPosts}</span>
                  </button>
                  {stats.categories.map(c => (
                    <button 
                      key={c.name}
                      onClick={() => setCategory(c.name)}
                      className={`w-full text-left text-sm font-mono flex justify-between items-center p-2 hover:bg-accent ${category === c.name ? 'text-primary border-l-2 border-primary bg-primary/5' : 'text-muted-foreground'}`}
                    >
                      <span>{c.name.toUpperCase()}</span>
                      <span>{c.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-6 border border-border bg-card">
                <h3 className="font-bold uppercase tracking-wider text-sm mb-4 border-b border-border pb-2">Recent Reports</h3>
                <div className="space-y-4">
                  {stats.recentPosts.map(p => (
                    <Link key={p.id} href={`/blog/${p.slug}`} className="block group">
                      <div className="text-xs text-primary font-mono mb-1">{format(new Date(p.publishedAt), 'MMM dd')}</div>
                      <div className="text-sm font-medium group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                        {p.title}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
