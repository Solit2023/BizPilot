import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { isHelpCategory, type HelpMeta } from "./helpCategories";

export { HELP_CATEGORIES, isHelpCategory, type HelpCategory, type HelpMeta } from "./helpCategories";

const helpDirectory = path.join(process.cwd(), "content/help");

export function getAllHelpArticles(): HelpMeta[] {
  if (!fs.existsSync(helpDirectory)) return [];
  const fileNames = fs.readdirSync(helpDirectory).filter((f) => f.endsWith(".mdx"));
  const articles = fileNames.map((fileName) => {
    const fullPath = path.join(helpDirectory, fileName);
    const { data } = matter(fs.readFileSync(fullPath, "utf8"));
    const slug = fileName.replace(/\.mdx$/, "");
    return {
      title: String(data.title ?? slug),
      description: String(data.description ?? ""),
      category: isHelpCategory(data.category) ? data.category : "Getting Started",
      updated: data.updated ? String(data.updated) : undefined,
      keywords: data.keywords ? String(data.keywords) : undefined,
      slug,
    } satisfies HelpMeta;
  });
  return articles.sort((a, b) => a.title.localeCompare(b.title));
}

export function getHelpBySlug(slug: string): { meta: HelpMeta; content: string } | null {
  // Reject anything that is not a plain help slug (blocks ../ traversal).
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const fullPath = path.resolve(helpDirectory, `${slug}.mdx`);
  if (!fullPath.startsWith(path.resolve(helpDirectory) + path.sep)) return null;
  if (!fs.existsSync(fullPath)) return null;

  const { data, content } = matter(fs.readFileSync(fullPath, "utf8"));
  return {
    meta: {
      title: String(data.title ?? slug),
      description: String(data.description ?? ""),
      category: isHelpCategory(data.category) ? data.category : "Getting Started",
      updated: data.updated ? String(data.updated) : undefined,
      keywords: data.keywords ? String(data.keywords) : undefined,
      slug,
    },
    content,
  };
}
