// scripts/validate-data.mjs
import { readFile, readdir, stat } from "node:fs/promises";
import path2 from "node:path";
import process2 from "node:process";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";

// src/config/site.ts
var siteConfig = {
  name: "DIY Cafe Space",
  id: "diy-cafe-space",
  origin: "https://diycafespace.com",
  description: "Practical editorial guidance for better home coffee in limited apartment space."
};
var routeDescriptions = {
  "/": siteConfig.description,
  "/all/": "Browse every DIY Cafe Space story across recipes, compact coffee spaces, equipment, and everyday coffee routines.",
  "/recipes/": "Practical home coffee recipes for apartment kitchens, from caf\xE9-style drinks to low-equipment methods.",
  "/spaces/": "Plan compact, renter-friendly coffee spaces with useful storage, workflow, and counter-space guidance.",
  "/equipment/": "Evaluate right-sized home coffee equipment with practical attention to space, cleanup, noise, and budget.",
  "/lifestyle/": "Build thoughtful home coffee routines for mornings, hosting, journaling, and everyday apartment life.",
  "/about/": `Learn how ${siteConfig.name} helps apartment residents make better home coffee with practical small-space guidance.`,
  "/contact/": `Find the current contact status for ${siteConfig.name}.`,
  "/privacy-policy/": `Read the ${siteConfig.name} Privacy Policy.`,
  "/terms/": `Read the ${siteConfig.name} Terms of Use.`,
  "/user-agreement/": `Read the ${siteConfig.name} User Agreement.`,
  "/affiliate-disclosure/": `Read the ${siteConfig.name} Affiliate Disclosure.`
};
var primaryNavigation = [
  { label: "Home", href: "/" },
  { label: "All", href: "/all/" },
  { label: "Recipes", href: "/recipes/" },
  { label: "Spaces", href: "/spaces/" },
  { label: "Equipment", href: "/equipment/" },
  { label: "Lifestyle", href: "/lifestyle/" },
  { label: "About", href: "/about/" }
];
var legalNavigation = [
  { label: "Privacy Policy", href: "/privacy-policy/" },
  { label: "Terms", href: "/terms/" },
  { label: "User Agreement", href: "/user-agreement/" },
  { label: "Affiliate Disclosure", href: "/affiliate-disclosure/" }
];
var modules = [
  { slug: "recipes", label: "Recipes", href: "/recipes/" },
  { slug: "spaces", label: "Spaces", href: "/spaces/" },
  { slug: "equipment", label: "Equipment", href: "/equipment/" },
  { slug: "lifestyle", label: "Lifestyle", href: "/lifestyle/" }
];
var footerNavigation = [
  primaryNavigation[6],
  { label: "Contact", href: "/contact/" },
  ...legalNavigation
];

// src/lib/validate.ts
import { statSync } from "node:fs";
import path from "node:path";
var requiredTextFields = [
  "slug",
  "title",
  "excerpt",
  "featuredImage",
  "closingImage",
  "publishedAt",
  "seoTitle",
  "seoDescription"
];
var labels = {
  slug: "Article slug",
  title: "Article title",
  excerpt: "Article excerpt",
  featuredImage: "Featured image",
  closingImage: "Closing image",
  publishedAt: "Published date",
  seoTitle: "SEO title",
  seoDescription: "SEO description"
};
var defaultMediaRoots = ["assets/"];
var prohibitedPublicCopyPatterns = [
  /\blaborator(?:y|ies)\b/i,
  /\bengineering (?:staff|team)\b/i,
  /\btest database\b/i,
  /\bindependently purchased\b/i,
  /\b(?:subscriber[- ]funded|print edition)\b/i,
  /\b(?:90[- ]day|300[- ]extraction)\b/i,
  /\btest bays?\b/i,
  /\bacoustic staff\b/i,
  /\b(?:rigorous|autonomous) testing\b/i,
  /\bDelaware\b/i,
  /\barbitration\b/i,
  /\bclass[- ]action\b/i,
  /\bGeneral Counsel\b/i,
  /\bfloor ?plans?\b/i,
  /\bprivacy guarantee(?:s|d)?\b/i,
  /\b\d{1,5}\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*\s+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?)\b/i
];
function requiredIssue(field) {
  return {
    code: "required-field",
    field,
    message: `${labels[field]} is required.`
  };
}
function isParseableDate(value) {
  return typeof value === "string" && value.trim().length > 0 && !Number.isNaN(Date.parse(value));
}
function isLocalMediaPath(value, allowedRoots) {
  if (typeof value !== "string" || value.trim().length === 0) return false;
  const normalized = value.replaceAll("\\", "/");
  if (/^(?:[a-zA-Z]:[\\/]|\\\\|https?:\/\/)/.test(value)) return false;
  if (normalized.split("/").some((segment) => segment === "..")) return false;
  return allowedRoots.some((root) => normalized.startsWith(root));
}
function mediaIssue(value, field, allowedRoots, rootDirectory) {
  const label = field === "featuredImage" ? "Featured" : "Closing";
  if (!isLocalMediaPath(value, allowedRoots)) {
    return { code: "invalid-media-path", field, message: `${label} image must be a local path within an allowed media root.` };
  }
  try {
    const projectRelativeValue = value.replaceAll("\\", "/").replace(/^\//, "");
    if (!statSync(path.resolve(rootDirectory, projectRelativeValue)).isFile()) {
      return { code: "invalid-media-file", field, message: `${label} image must resolve to a regular file.` };
    }
  } catch {
    return { code: "missing-media-file", field, message: `${label} image file does not exist.` };
  }
}
function validateArticle(input, context) {
  const issues = [];
  const candidate = input;
  const allowedMediaRoots = context.allowedMediaRoots ?? defaultMediaRoots;
  const moduleAuthority = context.moduleAuthority ?? modules;
  const rootDirectory = context.rootDirectory ?? process.cwd();
  for (const field of requiredTextFields) {
    if (typeof candidate[field] !== "string" || candidate[field].trim().length === 0) {
      issues.push(requiredIssue(field));
    }
  }
  if (!moduleAuthority.some(({ slug }) => slug === candidate.module)) {
    issues.push({
      code: "invalid-module",
      field: "module",
      message: "Article module must be a configured site module."
    });
  }
  for (const field of ["featuredImage", "closingImage"]) {
    const validationIssue = mediaIssue(candidate[field], field, allowedMediaRoots, rootDirectory);
    if (validationIssue) issues.push(validationIssue);
  }
  if (!isParseableDate(candidate.publishedAt)) {
    issues.push({
      code: "invalid-published-date",
      field: "publishedAt",
      message: "Published date must be parseable."
    });
  }
  if (candidate.updatedAt !== void 0) {
    if (!isParseableDate(candidate.updatedAt)) {
      issues.push({
        code: "invalid-updated-date",
        field: "updatedAt",
        message: "Updated date must be parseable."
      });
    } else if (isParseableDate(candidate.publishedAt) && Date.parse(candidate.updatedAt) < Date.parse(candidate.publishedAt)) {
      issues.push({
        code: "updated-not-later-than-published",
        field: "updatedAt",
        message: "Updated date cannot be earlier than the published date."
      });
    }
  }
  if (typeof candidate.body !== "string") {
    issues.push({
      code: "invalid-body-type",
      field: "body",
      message: "Article body must be a string."
    });
  }
  const publicCopy = ["title", "excerpt", "seoTitle", "seoDescription", "body"].map((field) => candidate[field]).filter((value) => typeof value === "string").join("\n");
  if (prohibitedPublicCopyPatterns.some((pattern) => pattern.test(publicCopy))) {
    issues.push({
      code: "prohibited-content-residue",
      field: "body",
      message: "Article public copy contains a prohibited unsupported claim or internal residue."
    });
  }
  if (!Array.isArray(candidate.tags)) {
    issues.push({ code: "invalid-field-type", field: "tags", message: "Tags must be an array." });
  } else {
    for (const tag of candidate.tags) {
      if (typeof tag !== "string") {
        issues.push({ code: "invalid-tag", field: "tags", message: "Each tag must be a string." });
      }
    }
  }
  if (!Array.isArray(candidate.faq)) {
    issues.push({ code: "invalid-field-type", field: "faq", message: "FAQ must be an array." });
  } else {
    for (const faqEntry of candidate.faq) {
      if (!faqEntry || typeof faqEntry !== "object" || Array.isArray(faqEntry)) {
        issues.push({ code: "invalid-faq", field: "faq", message: "Each FAQ entry must be an object." });
        continue;
      }
      const faq = faqEntry;
      if (typeof faq.question !== "string" || faq.question.trim().length === 0) {
        issues.push({ code: "invalid-faq-question", field: "faq", message: "Each FAQ question must be a nonempty string." });
      }
      if (typeof faq.answer !== "string" || faq.answer.trim().length === 0) {
        issues.push({ code: "invalid-faq-answer", field: "faq", message: "Each FAQ answer must be a nonempty string." });
      }
    }
  }
  const entriesWithSlug = context.entries.filter((entry) => entry.slug === candidate.slug);
  if (typeof candidate.slug === "string" && candidate.slug.trim().length > 0 && entriesWithSlug.length > 1) {
    issues.push({
      code: "duplicate-slug",
      field: "slug",
      message: "Article slug must be unique."
    });
  }
  if (!Array.isArray(candidate.relatedPosts)) {
    issues.push({
      code: "invalid-related-posts",
      field: "relatedPosts",
      message: "Related posts must be an array of article slugs."
    });
  } else {
    for (const relatedSlug of candidate.relatedPosts) {
      if (typeof relatedSlug !== "string" || !context.entries.some((entry) => entry.slug === relatedSlug)) {
        issues.push({
          code: "unresolved-related-slug",
          field: "relatedPosts",
          message: "Related post slug must resolve to an article."
        });
      }
    }
  }
  return issues;
}

// scripts/validate-data.mjs
var workspaceRoot = path2.resolve(process2.env.VALIDATE_DATA_ROOT ?? process2.cwd());
var articleDirectory = path2.join(workspaceRoot, "src", "content", "articles");
var requiredConfigInputs = ["src/config/site.ts", "src/content.config.ts"];
function issue(code, field, message) {
  return { code, field, message };
}
function decodeUtf8(buffer, label, issues) {
  if (buffer.subarray(0, 3).equals(Buffer.from([239, 187, 191]))) {
    issues.push(issue("utf8-bom", label, "Input must be UTF-8 without a BOM."));
    return void 0;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    issues.push(issue("invalid-utf8", label, "Input must be valid UTF-8."));
    return void 0;
  }
}
async function readRequiredInputs(issues) {
  const sources = /* @__PURE__ */ new Map();
  for (const relativePath of requiredConfigInputs) {
    try {
      const source = decodeUtf8(await readFile(path2.join(workspaceRoot, relativePath)), relativePath, issues);
      if (source !== void 0) sources.set(relativePath, source);
    } catch (error) {
      if (error && typeof error === "object" && error.code === "ENOENT") {
        issues.push(issue("missing-required-input", relativePath, "Required configuration input does not exist."));
      } else {
        throw error;
      }
    }
  }
  return sources;
}
async function filesWithin(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path2.join(directory, entry.name);
      return entry.isDirectory() ? filesWithin(entryPath) : [entryPath];
    })
  );
  return nested.flat();
}
function parseMarkdownArticle(source, filename, issues) {
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!frontmatter) {
    issues.push(issue("missing-frontmatter", filename, "Markdown article must begin with YAML frontmatter."));
    return [];
  }
  try {
    const data = parseYaml(frontmatter[1]);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      issues.push(issue("invalid-frontmatter", filename, "Markdown frontmatter must be an object."));
      return [];
    }
    const normalizedFilename = filename.replaceAll("\\", "/");
    const articlePrefix = "src/content/articles/";
    const relativeArticlePath = normalizedFilename.startsWith(articlePrefix) ? normalizedFilename.slice(articlePrefix.length) : normalizedFilename;
    if (relativeArticlePath.includes("/")) {
      issues.push(issue("noncanonical-article-path", filename, "Markdown articles must be top-level files for the /articles/[slug]/ route."));
    }
    const derivedSlug = path2.basename(relativeArticlePath, path2.extname(relativeArticlePath));
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(derivedSlug)) {
      issues.push(issue("invalid-article-slug", filename, "Article filenames must use lowercase kebab-case slugs."));
    }
    if (Object.hasOwn(data, "slug")) {
      issues.push(issue("redundant-frontmatter-slug", filename, "Markdown frontmatter must not duplicate the filename-derived slug."));
    }
    return [{ ...data, slug: derivedSlug, body: frontmatter[2] }];
  } catch {
    issues.push(issue("invalid-frontmatter", filename, "Markdown frontmatter must be valid YAML."));
    return [];
  }
}
function parseJsonArticles(source, filename, issues) {
  try {
    const data = JSON.parse(source);
    if (!Array.isArray(data)) {
      issues.push(issue("invalid-json-root", filename, "Article JSON files must use an array root."));
      return [];
    }
    return data;
  } catch {
    issues.push(issue("invalid-json", filename, "Article JSON must be valid JSON."));
    return [];
  }
}
async function loadModuleAuthority(configInputs, issues) {
  if (!configInputs.has("src/config/site.ts")) return void 0;
  try {
    const config = await import(pathToFileURL(path2.join(workspaceRoot, "src", "config", "site.ts")).href);
    if (Array.isArray(config.modules) && config.modules.every((module) => module && typeof module.slug === "string")) {
      return config.modules;
    }
    issues.push(issue("invalid-module-authority", "src/config/site.ts", "Site module authority must export module slugs."));
  } catch {
    issues.push(issue("invalid-module-authority", "src/config/site.ts", "Site module authority could not be loaded."));
  }
  return void 0;
}
async function main() {
  const issues = [];
  const configInputs = await readRequiredInputs(issues);
  const moduleAuthority = await loadModuleAuthority(configInputs, issues);
  let files = [];
  try {
    if (!(await stat(articleDirectory)).isDirectory()) {
      issues.push(issue("missing-article-directory", "src/content/articles", "Production article directory must exist."));
    } else {
      files = await filesWithin(articleDirectory);
    }
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      issues.push(issue("missing-article-directory", "src/content/articles", "Production article directory must exist."));
    } else {
      throw error;
    }
  }
  const articles = [];
  for (const file of files) {
    const relativeFile = path2.relative(workspaceRoot, file).replaceAll("\\", "/");
    if (path2.basename(file).startsWith(".")) continue;
    if (!(await stat(file)).isFile()) continue;
    const source = decodeUtf8(await readFile(file), relativeFile, issues);
    if (source === void 0) continue;
    const extension = path2.extname(file).toLowerCase();
    const entries2 = extension === ".json" ? parseJsonArticles(source, relativeFile, issues) : extension === ".md" || extension === ".mdx" ? parseMarkdownArticle(source, relativeFile, issues) : [];
    if (![".json", ".md", ".mdx"].includes(extension)) {
      issues.push(issue("unsupported-article-file", relativeFile, "Article inputs must be Markdown, MDX, or JSON files."));
    }
    for (const entry of entries2) articles.push({ entry, source: relativeFile });
  }
  const entries = articles.map(({ entry }) => entry);
  let mediaRoot = workspaceRoot;
  try {
    if ((await stat(path2.join(workspaceRoot, "public"))).isDirectory()) {
      mediaRoot = path2.join(workspaceRoot, "public");
    }
  } catch (error) {
    if (!(error && typeof error === "object" && error.code === "ENOENT")) throw error;
  }
  for (const { entry, source } of articles) {
    for (const validationIssue of validateArticle(entry, {
      entries,
      moduleAuthority,
      rootDirectory: mediaRoot
    })) {
      issues.push({ ...validationIssue, field: `${source}.${validationIssue.field}` });
    }
  }
  if (issues.length === 0) {
    console.log("Data validation PASS");
    return;
  }
  for (const validationIssue of issues) {
    console.error(`${validationIssue.code} ${validationIssue.field}: ${validationIssue.message}`);
  }
  process2.exitCode = 1;
}
await main();
