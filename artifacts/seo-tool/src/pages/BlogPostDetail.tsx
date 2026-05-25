import React from "react";
import { useRoute, Link } from "wouter";
import { useGetBlogPost } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Calendar, User } from "lucide-react";
import { format } from "date-fns";

export default function BlogPostDetail() {
  const [, params] = useRoute("/blog/:slug");
  const slug = params?.slug || "";

  const { data: post, isLoading, isError } = useGetBlogPost(slug, {
    query: {
      enabled: !!slug,
      queryKey: ['blogPost', slug]
    }
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto w-full animate-pulse">
        <div className="h-8 w-32 bg-card mb-8" />
        <div className="h-16 w-3/4 bg-card mb-4" />
        <div className="h-4 w-full bg-card mb-12" />
        <div className="space-y-4">
          <div className="h-4 w-full bg-card" />
          <div className="h-4 w-full bg-card" />
          <div className="h-4 w-3/4 bg-card" />
        </div>
      </div>
    );
  }

  if (isError || !post) {
    return (
      <div className="p-8 max-w-4xl mx-auto w-full text-center">
        <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
        <Button asChild variant="outline" className="rounded-none">
          <Link href="/blog">Return to Insights</Link>
        </Button>
      </div>
    );
  }

  return (
    <article className="p-8 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <Button asChild variant="ghost" size="sm" className="rounded-none mb-8 hover:text-primary -ml-3">
          <Link href="/blog"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Insights</Link>
        </Button>

        <div className="flex items-center gap-3 mb-6">
          <Badge variant="outline" className="rounded-none border-primary text-primary bg-primary/5 font-mono text-xs uppercase px-3 py-1">
            {post.category}
          </Badge>
          {post.featured && (
            <Badge className="rounded-none bg-foreground text-background font-mono text-xs uppercase px-3 py-1">
              Featured Report
            </Badge>
          )}
        </div>

        <h1 className="text-4xl lg:text-5xl font-bold tracking-tight mb-6 leading-tight">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground font-mono uppercase tracking-wider border-b border-border pb-8">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <span>{post.author}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span>{format(new Date(post.publishedAt), 'MMMM dd, yyyy')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span>{post.readingTime} min read</span>
          </div>
        </div>
      </div>

      <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-[#0a0a0a] prose-pre:border prose-pre:border-border prose-pre:rounded-none max-w-none">
        {/* We use a simple div to render the content for mockup purposes, usually this would be MDX/Markdown processing */}
        <div dangerouslySetContent={{ __html: post.content.replace(/\n/g, '<br/>') }} />
      </div>

      <div className="mt-16 pt-8 border-t border-border flex items-center gap-2 flex-wrap">
        <span className="text-sm font-mono text-muted-foreground mr-4 uppercase">Tags:</span>
        {post.tags.map(tag => (
          <Badge key={tag} variant="secondary" className="rounded-none font-mono text-xs bg-sidebar">
            #{tag}
          </Badge>
        ))}
      </div>
    </article>
  );
}
