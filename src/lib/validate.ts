import { modules, type ModuleSlug } from '../config/site.ts';
import { statSync } from 'node:fs';
import path from 'node:path';

export interface ArticleFaq {
  question: string;
  answer: string;
}

export interface ArticleInput {
  slug: string;
  module: ModuleSlug;
  title: string;
  excerpt: string;
  featuredImage: string;
  closingImage: string;
  tags: string[];
  faq: ArticleFaq[];
  relatedPosts: string[];
  publishedAt: string;
  updatedAt?: string;
  seoTitle: string;
  seoDescription: string;
  body: string;
}

export interface ValidationIssue {
  code: string;
  field: string;
  message: string;
}

export interface ArticleValidationContext {
  entries: readonly ArticleInput[];
  allowedMediaRoots?: readonly string[];
  moduleAuthority?: readonly { slug: string }[];
  rootDirectory?: string;
}

const requiredTextFields: Array<keyof Pick<
  ArticleInput,
  'slug' | 'title' | 'excerpt' | 'featuredImage' | 'closingImage' | 'publishedAt' | 'seoTitle' | 'seoDescription'
>> = [
  'slug',
  'title',
  'excerpt',
  'featuredImage',
  'closingImage',
  'publishedAt',
  'seoTitle',
  'seoDescription',
];

const labels: Record<(typeof requiredTextFields)[number], string> = {
  slug: 'Article slug',
  title: 'Article title',
  excerpt: 'Article excerpt',
  featuredImage: 'Featured image',
  closingImage: 'Closing image',
  publishedAt: 'Published date',
  seoTitle: 'SEO title',
  seoDescription: 'SEO description',
};

const defaultMediaRoots = ['assets/'];

const prohibitedPublicCopyPatterns = [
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
  /\b\d{1,5}\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*\s+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?)\b/i,
] as const;

function requiredIssue(field: (typeof requiredTextFields)[number]): ValidationIssue {
  return {
    code: 'required-field',
    field,
    message: `${labels[field]} is required.`,
  };
}

function isParseableDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value));
}

function isLocalMediaPath(value: unknown, allowedRoots: readonly string[]): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) return false;

  const normalized = value.replaceAll('\\', '/');
  if (/^(?:[a-zA-Z]:[\\/]|\\\\|https?:\/\/)/.test(value)) return false;
  if (normalized.split('/').some((segment) => segment === '..')) return false;

  return allowedRoots.some((root) => normalized.startsWith(root));
}

function mediaIssue(
  value: unknown,
  field: 'featuredImage' | 'closingImage',
  allowedRoots: readonly string[],
  rootDirectory: string,
): ValidationIssue | undefined {
  const label = field === 'featuredImage' ? 'Featured' : 'Closing';
  if (!isLocalMediaPath(value, allowedRoots)) {
    return { code: 'invalid-media-path', field, message: `${label} image must be a local path within an allowed media root.` };
  }
  try {
    const projectRelativeValue = value.replaceAll('\\', '/').replace(/^\//, '');
    if (!statSync(path.resolve(rootDirectory, projectRelativeValue)).isFile()) {
      return { code: 'invalid-media-file', field, message: `${label} image must resolve to a regular file.` };
    }
  } catch {
    return { code: 'missing-media-file', field, message: `${label} image file does not exist.` };
  }
}

export function validateArticle(input: ArticleInput, context: ArticleValidationContext): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const candidate = input as unknown as Record<string, unknown>;
  const allowedMediaRoots = context.allowedMediaRoots ?? defaultMediaRoots;
  const moduleAuthority = context.moduleAuthority ?? modules;
  const rootDirectory = context.rootDirectory ?? process.cwd();

  for (const field of requiredTextFields) {
    if (typeof candidate[field] !== 'string' || candidate[field].trim().length === 0) {
      issues.push(requiredIssue(field));
    }
  }

  if (!moduleAuthority.some(({ slug }) => slug === candidate.module)) {
    issues.push({
      code: 'invalid-module',
      field: 'module',
      message: 'Article module must be a configured site module.',
    });
  }

  for (const field of ['featuredImage', 'closingImage'] as const) {
    const validationIssue = mediaIssue(candidate[field], field, allowedMediaRoots, rootDirectory);
    if (validationIssue) issues.push(validationIssue);
  }

  if (!isParseableDate(candidate.publishedAt)) {
    issues.push({
      code: 'invalid-published-date',
      field: 'publishedAt',
      message: 'Published date must be parseable.',
    });
  }

  if (candidate.updatedAt !== undefined) {
    if (!isParseableDate(candidate.updatedAt)) {
      issues.push({
        code: 'invalid-updated-date',
        field: 'updatedAt',
        message: 'Updated date must be parseable.',
      });
    } else if (isParseableDate(candidate.publishedAt) && Date.parse(candidate.updatedAt) < Date.parse(candidate.publishedAt)) {
      issues.push({
        code: 'updated-not-later-than-published',
        field: 'updatedAt',
        message: 'Updated date cannot be earlier than the published date.',
      });
    }
  }

  if (typeof candidate.body !== 'string') {
    issues.push({
      code: 'invalid-body-type',
      field: 'body',
      message: 'Article body must be a string.',
    });
  }

  const publicCopy = ['title', 'excerpt', 'seoTitle', 'seoDescription', 'body']
    .map((field) => candidate[field])
    .filter((value): value is string => typeof value === 'string')
    .join('\n');
  if (prohibitedPublicCopyPatterns.some((pattern) => pattern.test(publicCopy))) {
    issues.push({
      code: 'prohibited-content-residue',
      field: 'body',
      message: 'Article public copy contains a prohibited unsupported claim or internal residue.',
    });
  }

  if (!Array.isArray(candidate.tags)) {
    issues.push({ code: 'invalid-field-type', field: 'tags', message: 'Tags must be an array.' });
  } else {
    for (const tag of candidate.tags) {
      if (typeof tag !== 'string') {
        issues.push({ code: 'invalid-tag', field: 'tags', message: 'Each tag must be a string.' });
      }
    }
  }

  if (!Array.isArray(candidate.faq)) {
    issues.push({ code: 'invalid-field-type', field: 'faq', message: 'FAQ must be an array.' });
  } else {
    for (const faqEntry of candidate.faq) {
      if (!faqEntry || typeof faqEntry !== 'object' || Array.isArray(faqEntry)) {
        issues.push({ code: 'invalid-faq', field: 'faq', message: 'Each FAQ entry must be an object.' });
        continue;
      }
      const faq = faqEntry as Record<string, unknown>;
      if (typeof faq.question !== 'string' || faq.question.trim().length === 0) {
        issues.push({ code: 'invalid-faq-question', field: 'faq', message: 'Each FAQ question must be a nonempty string.' });
      }
      if (typeof faq.answer !== 'string' || faq.answer.trim().length === 0) {
        issues.push({ code: 'invalid-faq-answer', field: 'faq', message: 'Each FAQ answer must be a nonempty string.' });
      }
    }
  }

  const entriesWithSlug = context.entries.filter((entry) => entry.slug === candidate.slug);
  if (typeof candidate.slug === 'string' && candidate.slug.trim().length > 0 && entriesWithSlug.length > 1) {
    issues.push({
      code: 'duplicate-slug',
      field: 'slug',
      message: 'Article slug must be unique.',
    });
  }

  if (!Array.isArray(candidate.relatedPosts)) {
    issues.push({
      code: 'invalid-related-posts',
      field: 'relatedPosts',
      message: 'Related posts must be an array of article slugs.',
    });
  } else {
    for (const relatedSlug of candidate.relatedPosts) {
      if (typeof relatedSlug !== 'string' || !context.entries.some((entry) => entry.slug === relatedSlug)) {
        issues.push({
          code: 'unresolved-related-slug',
          field: 'relatedPosts',
          message: 'Related post slug must resolve to an article.',
        });
      }
    }
  }

  return issues;
}
