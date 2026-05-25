import { Router } from "express";
import { db } from "@workspace/db";
import { blogPostsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/blog/stats/summary", async (_req, res): Promise<void> => {
  const [totalResult] = await db.select({ count: sql<number>`count(*)::int` }).from(blogPostsTable);
  const totalPosts = totalResult?.count ?? 0;

  const categoryRows = await db
    .select({ name: blogPostsTable.category, count: sql<number>`count(*)::int` })
    .from(blogPostsTable)
    .groupBy(blogPostsTable.category)
    .orderBy(desc(sql`count(*)`));

  const recentPosts = await db
    .select()
    .from(blogPostsTable)
    .orderBy(desc(blogPostsTable.publishedAt))
    .limit(3);

  res.json({
    totalPosts,
    categories: categoryRows,
    recentPosts: recentPosts.map(formatPost),
  });
});

router.get("/blog", async (req, res): Promise<void> => {
  const { category, limit = "20", offset = "0" } = req.query as Record<string, string>;

  let query = db.select().from(blogPostsTable).$dynamic();

  if (category) {
    query = query.where(eq(blogPostsTable.category, category));
  }

  const posts = await query
    .orderBy(desc(blogPostsTable.publishedAt))
    .limit(parseInt(limit, 10) || 20)
    .offset(parseInt(offset, 10) || 0);

  res.json(posts.map(formatPost));
});

router.get("/blog/:slug", async (req, res): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  if (!slug) {
    res.status(400).json({ error: "Missing slug" });
    return;
  }

  const [post] = await db.select().from(blogPostsTable).where(eq(blogPostsTable.slug, slug));

  if (!post) {
    res.status(404).json({ error: "Blog post not found" });
    return;
  }

  res.json(formatPost(post));
});

function formatPost(post: typeof blogPostsTable.$inferSelect) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    category: post.category,
    author: post.author,
    publishedAt: post.publishedAt.toISOString(),
    readingTime: post.readingTime,
    tags: post.tags,
    featured: post.featured,
  };
}

export default router;
