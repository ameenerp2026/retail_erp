export type SeedNode = {
  code: string;
  name: string;
  children?: SeedNode[];
};

export const sampleHierarchy: SeedNode[] = [
  {
    code: "ELEC",
    name: "Electronics",
    children: [
      {
        code: "MOB",
        name: "Mobiles",
        children: [
          { code: "SMART", name: "Smartphones" },
          { code: "FEATURE", name: "Feature Phones" },
          { code: "TAB", name: "Tablets" },
        ],
      },
      {
        code: "AUDIO",
        name: "Audio",
        children: [
          { code: "HEAD", name: "Headphones" },
          { code: "SPEAK", name: "Speakers" },
        ],
      },
      {
        code: "APPL",
        name: "Appliances",
        children: [
          { code: "TV", name: "Televisions" },
          { code: "FRIDGE", name: "Refrigerators" },
          { code: "WASH", name: "Washing Machines" },
        ],
      },
    ],
  },
  {
    code: "APP",
    name: "Apparel",
    children: [
      {
        code: "CLO",
        name: "Clothing",
        children: [
          { code: "TSHIRT", name: "T-Shirts" },
          { code: "JEANS", name: "Jeans" },
          { code: "SHIRT", name: "Shirts" },
        ],
      },
      {
        code: "FOOT",
        name: "Footwear",
        children: [
          { code: "SNEAK", name: "Sneakers" },
          { code: "SANDAL", name: "Sandals" },
        ],
      },
    ],
  },
  {
    code: "GROC",
    name: "Grocery",
    children: [
      {
        code: "STAPLE",
        name: "Staples",
        children: [
          { code: "RICE", name: "Rice" },
          { code: "ATTA", name: "Atta & Flour" },
          { code: "DAL", name: "Pulses" },
        ],
      },
      {
        code: "BEV",
        name: "Beverages",
        children: [
          { code: "TEA", name: "Tea" },
          { code: "COFFEE", name: "Coffee" },
          { code: "JUICE", name: "Juices" },
        ],
      },
    ],
  },
  {
    code: "HPC",
    name: "Home & Personal Care",
    children: [
      {
        code: "PERS",
        name: "Personal Care",
        children: [
          { code: "SOAP", name: "Soaps" },
          { code: "SHAMPOO", name: "Shampoos" },
        ],
      },
      {
        code: "CLEAN",
        name: "Cleaning",
        children: [
          { code: "DETERG", name: "Detergents" },
          { code: "FLOOR", name: "Floor Cleaners" },
        ],
      },
    ],
  },
];
