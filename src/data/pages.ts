export interface TrustPageData {
  title: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  introduction: string;
  sections: readonly {
    title: string;
    body: string;
  }[];
}

export const aboutPage = {
  title: 'About DIY Cafe Space',
  seoTitle: 'About DIY Cafe Space | Small-Space Home Coffee',
  seoDescription: 'Learn how DIY Cafe Space helps apartment residents create better home coffee routines with practical recipes, compact setups, and thoughtful equipment guidance.',
  eyebrow: 'About',
  introduction: 'DIY Cafe Space is an independent guide for apartment residents and renters who want a better home coffee experience without giving up an entire kitchen counter or overspending.',
  sections: [
    {
      title: 'What we cover',
      body: 'Recipes explains approachable café-style drinks. Spaces covers compact coffee bars and renter-friendly storage. Equipment helps readers evaluate right-sized tools. Lifestyle explores routines, hosting, and the everyday pleasure of making coffee at home.',
    },
    {
      title: 'Our approach',
      body: 'We organize pages around practical reader questions, explain constraints and tradeoffs, and distinguish documented testing from research. We do not claim hands-on experience without evidence.',
    },
  ],
} as const satisfies TrustPageData;

export const contactPage = {
  title: 'Contact DIY Cafe Space',
  seoTitle: 'Contact DIY Cafe Space',
  seoDescription: 'Find the current contact status for DIY Cafe Space.',
  eyebrow: 'Contact',
  introduction: 'Official contact information will be published when contact channels are enabled for this site.',
  sections: [
    {
      title: 'Before sending information',
      body: 'DIY Cafe Space does not currently offer user accounts, comments, payments, or email subscriptions. Do not send passwords, payment-card information, government identifiers, medical records, or other sensitive personal information.',
    },
  ],
} as const satisfies TrustPageData;
