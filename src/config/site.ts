export interface NavigationItem {
  label: string;
  href: string;
}

export type ModuleSlug = 'recipes' | 'spaces' | 'equipment' | 'lifestyle';

export interface SiteModule extends NavigationItem {
  slug: ModuleSlug;
  intro: string;
}

export const siteConfig = {
  name: 'DIY Cafe Space',
  id: 'diy-cafe-space',
  origin: 'https://diycafespace.com',
  description: 'Practical editorial guidance for better home coffee in limited apartment space.',
} as const;

export const routeDescriptions = {
  '/': siteConfig.description,
  '/all/': 'Browse every DIY Cafe Space story across recipes, compact coffee spaces, equipment, and everyday coffee routines.',
  '/recipes/': 'Practical home coffee recipes for apartment kitchens, from café-style drinks to low-equipment methods.',
  '/spaces/': 'Plan compact, renter-friendly coffee spaces with useful storage, workflow, and counter-space guidance.',
  '/equipment/': 'Evaluate right-sized home coffee equipment with practical attention to space, cleanup, noise, and budget.',
  '/lifestyle/': 'Build thoughtful home coffee routines for mornings, hosting, journaling, and everyday apartment life.',
  '/about/': `Learn how ${siteConfig.name} helps apartment residents make better home coffee with practical small-space guidance.`,
  '/contact/': `Find the current contact status for ${siteConfig.name}.`,
  '/privacy-policy/': `Read the ${siteConfig.name} Privacy Policy.`,
  '/terms/': `Read the ${siteConfig.name} Terms of Use.`,
  '/user-agreement/': `Read the ${siteConfig.name} User Agreement.`,
  '/affiliate-disclosure/': `Read the ${siteConfig.name} Affiliate Disclosure.`,
} as const;

export function getRouteDescription(pathname: string): string {
  return routeDescriptions[pathname as keyof typeof routeDescriptions] ?? siteConfig.description;
}

export const primaryNavigation = [
  { label: 'Home', href: '/' },
  { label: 'All', href: '/all/' },
  { label: 'Recipes', href: '/recipes/' },
  { label: 'Spaces', href: '/spaces/' },
  { label: 'Equipment', href: '/equipment/' },
  { label: 'Lifestyle', href: '/lifestyle/' },
  { label: 'About', href: '/about/' },
] as const satisfies readonly NavigationItem[];

export const legalNavigation = [
  { label: 'Privacy Policy', href: '/privacy-policy/' },
  { label: 'Terms', href: '/terms/' },
  { label: 'User Agreement', href: '/user-agreement/' },
  { label: 'Affiliate Disclosure', href: '/affiliate-disclosure/' },
] as const satisfies readonly NavigationItem[];

export const modules = [
  { slug: 'recipes', label: 'Recipes', href: '/recipes/', intro: 'Make café-style drinks at home with clear quantities, practical steps, and options for the equipment you already have.' },
  { slug: 'spaces', label: 'Spaces', href: '/spaces/', intro: 'Plan a compact coffee station around the counter space, storage, and daily workflow available in your home.' },
  { slug: 'equipment', label: 'Equipment', href: '/equipment/', intro: 'Compare home coffee tools by footprint, workflow, cleanup, and published product details.' },
  { slug: 'lifestyle', label: 'Lifestyle', href: '/lifestyle/', intro: 'Find ideas for coffee routines, hosting, and small-space moments that make home coffee easier to enjoy.' },
] as const satisfies readonly SiteModule[];

export const footerNavigation = [
  primaryNavigation[6],
  { label: 'Contact', href: '/contact/' },
  ...legalNavigation,
] as const satisfies readonly NavigationItem[];

export const capabilities = {
  newsletter: false,
  accounts: false,
  comments: false,
  payments: false,
  submissions: false,
  database: false,
} as const;
