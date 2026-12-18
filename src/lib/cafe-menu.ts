export const ingredients = {
  coffee: 'Coffee',
  milk: 'Milk',
  matcha: 'Matcha',
  strawberry: 'Strawberry',
  'brown-sugar': 'Brown sugar',
  vanilla: 'Vanilla',
  cocoa: 'Cocoa',
  caramel: 'Caramel',
  foam: 'Cold foam',
} as const;

export type Ingredient = keyof typeof ingredients;

interface MenuEntry {
  name: string;
  required: readonly Ingredient[];
  optional?: readonly Ingredient[];
  slug: string;
  fragment?: string;
  photo?: string;
  tip: string;
}

const budgetRecipe = 'cafe-drinks-under-2-dollars';

export const cafeMenu: readonly MenuEntry[] = [
  {
    name: 'Strawberry Matcha Latte',
    required: ['strawberry', 'milk', 'matcha'],
    slug: 'strawberry-matcha-latte-at-home',
    photo: 'assets/images/cafe-mixer/strawberry-matcha-latte.png',
    tip: 'Pour the matcha over the back of a spoon to leave a more defined green layer.',
  },
  {
    name: 'Strawberry Matcha Iced Coffee',
    required: ['strawberry', 'milk', 'matcha', 'coffee'],
    slug: 'strawberry-matcha-iced-coffee',
    tip: 'Start with half a shot of cooled espresso, stir and taste before adding the rest.',
  },
  {
    name: 'Iced Matcha Latte',
    required: ['matcha', 'milk'],
    slug: 'easy-matcha-latte-without-expensive-equipment',
    tip: 'Sift the matcha first, then shake it with water in a jar to break up clumps.',
  },
  {
    name: 'Strawberry Matcha Cloud',
    required: ['strawberry', 'milk', 'matcha', 'foam'],
    slug: 'strawberry-matcha-cloud-drink',
    tip: 'Froth the matcha with cold milk to give the drink its soft green top.',
  },
  {
    name: 'Vanilla Cold Foam Matcha',
    required: ['matcha', 'milk', 'vanilla', 'foam'],
    slug: 'cold-foam-matcha-latte',
    tip: 'Pour the thinner foam first, then spoon the thicker foam over it.',
  },
  {
    name: 'Iced Mocha',
    required: ['coffee', 'milk', 'cocoa'],
    slug: budgetRecipe,
    fragment: '2-quick-iced-mocha--about-054',
    photo: 'assets/images/cafe-mixer/iced-mocha.webp',
    tip: 'Whisk the cocoa into warm coffee before adding milk and ice so it mixes smoothly.',
  },
  {
    name: 'Iced Vanilla Latte',
    required: ['coffee', 'milk', 'vanilla'],
    slug: budgetRecipe,
    fragment: '1-iced-vanilla-latte--about-059',
    photo: 'assets/images/cafe-mixer/iced-vanilla-latte.webp',
    tip: 'Stir the vanilla syrup into the coffee before pouring it over milk and ice.',
  },
  {
    name: 'Brown Sugar Cold Foam Latte',
    required: ['coffee', 'milk', 'brown-sugar', 'foam'],
    slug: 'brown-sugar-cold-foam-iced-latte',
    tip: 'Froth the brown sugar syrup with cold milk so the sweetness sits in the topping.',
  },
  {
    name: 'Salted Caramel Cold Foam Coffee',
    required: ['coffee', 'caramel', 'foam'],
    optional: ['milk'],
    slug: 'salted-caramel-cold-foam-coffee',
    tip: 'Loosen thick caramel sauce with a little warm water before mixing it into the cold foam.',
  },
];

export type CafeDrink = Omit<MenuEntry, 'slug' | 'fragment' | 'photo'> & {
  href: string;
  photo: string;
  closeUp: boolean;
};
