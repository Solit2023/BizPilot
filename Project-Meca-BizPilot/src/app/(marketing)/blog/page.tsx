import Link from "next/link";
import { Calendar, Clock, Tag, ArrowRight, ArrowLeft } from "lucide-react";
import fs from "fs";
import path from "path";
import matter from "gray-matter";

const postsDirectory = path.join(process.cwd(), "content/blog");

interface PostMeta {
  title: string;
  date: string;
  description: string;
  tags: string[];
  coverImage?: string;
  readingTime?: string;
  slug: string;
}

function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs.readdirSync(postsDirectory).filter((f) => f.endsWith(".mdx"));
  const posts = fileNames.map((fileName) => {
    const fullPath = path.join(postsDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf8");
    const { data } = matter(fileContents);
    const slug = fileName.replace(/\.mdx$/, "");
    return { ...data, slug } as PostMeta;
  });

  return posts.sort((a, b) => (a.date > b.date ? -1 : 1));
}

function getPostBySlug(slug: string): { meta: PostMeta; content: string } | null {
  const fullPath = path.join(postsDirectory, `${slug}.mdx`);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  const fileContents = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContents);
  return { meta: { ...data, slug } as PostMeta, content };
}

export const metadata = {
  title: "Blog | BizPilot",
  description: "Tips, guides, and insights for Kenyan retailers. Learn how to digitize your duka, manage inventory, and grow your business.",
};

function coverImageExists(coverImage?: string): boolean {
  if (!coverImage) return false;
  return fs.existsSync(path.join(process.cwd(), "public", coverImage));
}

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string }>;
}) {
  const { tag: activeTag } = await searchParams;
  const allPosts = getAllPosts();
  const tags = [...new Set(allPosts.flatMap((p) => p.tags || []))].sort();
  const posts = activeTag
    ? allPosts.filter((p) => (p.tags || []).includes(activeTag))
    : allPosts;

  return (
    <>
      {/* Back button */}
      <div className="bg-white dark:bg-navy-950 border-b border-slate-200 dark:border-white/10 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-500 transition-colors">
          <ArrowLeft size={16} aria-hidden />
          Back to home
        </Link>
      </div>

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-slate-50 to-white dark:from-navy-950 dark:to-navy-900 pt-24 pb-16 sm:pt-32 sm:pb-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_10%_0%,rgb(16_185_129/0.15),transparent),radial-gradient(50rem_30rem_at_90%_100%,rgb(37_99_235/0.1),transparent)]" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
              BizPilot Blog
            </h1>
            <p className="mt-6 text-base sm:text-base sm:text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-7">
              Tips, guides, and insights for Kenyan retailers. Learn how to digitize your duka,
              manage inventory, and grow your business with confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Tag filter */}
      <section className="py-8 bg-white dark:bg-navy-950 border-y border-slate-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Tag size={16} className="text-slate-500 dark:text-slate-400" aria-hidden />
            <Link
              href="/blog"
              className={`bp-chip ${!activeTag ? "bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300 transition-colors"}`}
              aria-pressed={!activeTag}
            >
              All
            </Link>
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className={`bp-chip ${activeTag === tag ? "bg-brand-50 text-brand-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300 transition-colors"}`}
                aria-pressed={activeTag === tag}
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Posts grid */}
      <section className="py-20 bg-slate-50 dark:bg-navy-900" aria-labelledby="posts-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="posts-heading" className="sr-only">Blog posts</h2>
          {posts.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-slate-500 dark:text-slate-400">
                No posts yet. Check back soon!
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <article key={post.slug} className="bp-card group overflow-hidden flex flex-col">
                  {coverImageExists(post.coverImage) && (
                    <Link href={`/blog/${post.slug}`} className="block aspect-video overflow-hidden">
                      <img
                        src={post.coverImage}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    </Link>
                  )}
                  <div className="flex-1 flex flex-col p-6">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {post.tags.map((tag) => (
                        <Link
                          key={tag}
                          href={`/blog?tag=${encodeURIComponent(tag)}`}
                          className="bp-chip bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300 text-xs"
                        >
                          {tag}
                        </Link>
                      ))}
                    </div>
                    <Link href={`/blog/${post.slug}`}>
                      <h3 className="text-lg sm:text-xl font-bold text-navy-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-500 transition-colors mb-2 line-clamp-2">
                        {post.title}
                      </h3>
                    </Link>
                    <p className="text-slate-600 dark:text-slate-300 leading-6 mb-4 line-clamp-3 flex-1">
                      {post.description}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
                      <div className="flex items-center gap-2 text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        <Calendar size={14} aria-hidden />
                        <time dateTime={post.date}>{new Date(post.date).toLocaleDateString("en-KE", { year: "numeric", month: "long", day: "numeric" })}</time>
                        {post.readingTime && (
                          <>
                            <span aria-hidden>·</span>
                            <Clock size={14} aria-hidden />
                            <span>{post.readingTime}</span>
                          </>
                        )}
                      </div>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-500 dark:hover:text-brand-400 flex items-center gap-1"
                      >
                        Read more
                        <ArrowRight size={14} aria-hidden />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Newsletter CTA */}
          <div className="mt-16 text-center">
            <div className="bp-card p-8 max-w-2xl mx-auto">
              <h3 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">
                Get retail tips in your inbox
              </h3>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                Weekly insights on inventory, sales, and growing your duka. No spam, unsubscribe anytime.
              </p>
              <Link href="/contact" className="bp-btn-primary whitespace-nowrap inline-flex">
                Get in touch to subscribe
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}