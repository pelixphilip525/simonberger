import { readFileSync, readdirSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { preferWebpFilenames } from "../lib/files";

for (const line of readFileSync(path.join(process.cwd(), ".env"), "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)="(.*)"$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
}

const prisma = new PrismaClient();
const worksDir = path.join(process.cwd(), "images", "WORKS");

const works = [
  {
    slug: "jupiter",
    title: "Jupiter",
    match: "Jupiter_web",
    category: "portraits",
    material: "Glass, black frame",
    description:
      "A framed glass portrait. A frontal face is held in a dense field of impacts, photographed on a warm grey ground.",
    featured: true,
    sortOrder: 1,
  },
  {
    slug: "vulcanus",
    title: "Vulcanus",
    match: "Vulcanus_web",
    category: "portraits",
    material: "Glass, black frame",
    description: "A framed glass portrait in profile. The hair and beard are drawn entirely by the fracture pattern.",
    featured: true,
    sortOrder: 2,
  },
  {
    slug: "neptune",
    title: "Neptune",
    match: "Neptune_web",
    category: "portraits",
    material: "Glass, black frame",
    description: "A framed glass portrait. The face turns slightly, with the features carried by fine radiating fractures.",
    featured: false,
    sortOrder: 3,
  },
  {
    slug: "eagle",
    title: "Eagle",
    match: "Eagle_web",
    category: "portraits",
    material: "Glass, black frame",
    description: "A framed glass portrait of an eagle’s head. The feathers and the eye are built from controlled impacts.",
    featured: false,
    sortOrder: 4,
  },
  {
    slug: "gorilla",
    title: "Gorilla",
    match: "Gorilla_web",
    category: "portraits",
    material: "Glass, black frame",
    description: "A framed glass portrait. A gorilla’s face emerges from a web of bright fractures on a black ground.",
    featured: false,
    sortOrder: 5,
  },
  {
    slug: "cat",
    title: "Cat",
    match: "Cat_web",
    category: "portraits",
    material: "Glass, black frame",
    description: "A framed glass portrait of a cat, with the whiskers and the markings carried in the fracture lines.",
    featured: false,
    sortOrder: 6,
  },
  {
    slug: "untitled-h9j2",
    title: "Untitled H9J2",
    match: "Untitled_H9J2",
    category: "portraits",
    material: "Glass",
    description:
      "A glass portrait recorded in the archive as Untitled H9J2. A frontal face, photographed on a black ground. Dimensions were not included in the filename.",
    featured: false,
    sortOrder: 7,
  },
  {
    slug: "untitled-q8g6",
    title: "Untitled Q8G6",
    match: "Untitled_Q8G6",
    category: "portraits",
    material: "Glass",
    description:
      "A glass portrait recorded in the archive as Untitled Q8G6. The face is turned, and the fractures spread past the contour. Dimensions were not included in the filename.",
    featured: false,
    sortOrder: 8,
  },
  {
    slug: "untitled-y7n5",
    title: "Untitled Y7N5",
    match: "Untitled_Y7N5",
    category: "portraits",
    material: "Glass",
    description:
      "A glass portrait recorded in the archive as Untitled Y7N5. A frontal face, photographed on a black ground. Dimensions were not included in the filename.",
    featured: false,
    sortOrder: 9,
  },
  {
    slug: "skull",
    title: "Skull",
    match: "Skull_40-40-36cm",
    category: "sculptures",
    material: "Glass",
    description:
      "A glass sculpture. A skull is held inside a clear turquoise block, with fractures radiating through the volume. The archive records the dimensions as 40 × 40 × 36 cm.",
    featured: true,
    sortOrder: 10,
  },
  {
    slug: "sphere",
    title: "Sphere",
    match: "Sphere_30-30-26cm",
    category: "sculptures",
    material: "Glass",
    description:
      "A glass sculpture. A single radiant impact sits at the centre of a clear block. The archive records the dimensions as 30 × 30 × 26 cm.",
    featured: false,
    sortOrder: 11,
  },
  {
    slug: "half-sphere",
    title: "Half-Sphere",
    match: "Half-Sphere_40-40-36cm",
    category: "sculptures",
    material: "Glass",
    description:
      "A glass sculpture. A half-sphere rises through the fractures of a clear block. The archive records the dimensions as 40 × 40 × 36 cm.",
    featured: false,
    sortOrder: 12,
  },
  {
    slug: "tower",
    title: "Tower",
    match: "Tower_150-50-20cm",
    category: "glass-panels",
    material: "Glass",
    description:
      "A tall glass panel. A face is carried in horizontal fractures across a turquoise pane, shown on a low plinth. The archive records the dimensions as 150 × 50 × 20 cm.",
    featured: true,
    sortOrder: 13,
  },
];

const categories = [
  ["portraits", "Portraits", "Framed and unframed glass portraits.", 1],
  ["sculptures", "Sculptures", "Glass sculptures in the round.", 2],
  ["glass-panels", "Glass Panels", "Freestanding and wall-scaled glass panels.", 3],
  ["installations", "Installations", "Site projects and large-scale work.", 4],
  ["limited-editions", "Limited Editions", "Editioned works, when the studio publishes them.", 5],
] as const;

const collections = [
  {
    slug: "portraits",
    title: "Portraits",
    kind: "catalog",
    introduction: "Faces drawn into glass. Each portrait is a field of fractures that resolves at a distance.",
    cover: "archive/WORKS/Jupiter_web.webp",
    members: ["jupiter", "vulcanus", "neptune", "eagle", "gorilla", "cat", "untitled-h9j2", "untitled-q8g6", "untitled-y7n5"],
  },
  {
    slug: "sculptures",
    title: "Sculptures",
    kind: "catalog",
    introduction: "Clear and turquoise blocks. The impact is visible through the volume, not only on a surface.",
    cover: null,
    members: ["skull", "sphere", "half-sphere"],
  },
  {
    slug: "installations",
    title: "Installations",
    kind: "archive",
    introduction: "Public and architectural projects from the studio archive. These photographs are a record, not a shop listing.",
    cover: null as string | null,
    members: [] as string[],
  },
  {
    slug: "limited-works",
    title: "Limited Works",
    kind: "catalog",
    introduction: "Editioned works appear here only after the studio enters the edition. Nothing on this page is assumed to be an edition.",
    cover: null as string | null,
    members: [] as string[],
  },
];

const optionGroups: [string, string, string[]][] = [
  ["artworkType", "Artwork", ["Framed portrait", "Glass sculpture", "Glass panel", "Installation or special project"]],
  ["scale", "Scale", ["Within 50 cm", "Within 100 cm", "Within 150 cm", "Larger — the studio will advise"]],
  ["orientation", "Orientation", ["Vertical", "Horizontal", "Square", "Freestanding"]],
  ["glass", "Glass", ["Clear", "Turquoise", "Studio selection"]],
  ["frame", "Framing", ["Black frame", "No frame", "Studio recommendation"]],
  ["presentation", "Presentation", ["Wall mounted", "Plinth", "Site specific"]],
];

function rank(name: string) {
  if (/front/i.test(name)) return 0;
  if (/left/i.test(name)) return 1;
  if (/right/i.test(name)) return 2;
  if (/back/i.test(name)) return 3;
  if (/detail/i.test(name)) return 4;
  return 5;
}

function creditFrom(file: string) {
  if (file.includes("©")) {
    let rest = file.slice(file.lastIndexOf("©") + 1).replace(/\.[a-z0-9.]+$/i, "");
    rest = rest.replace(/[_-]?web\d*$/i, "").replace(/[_-]\d{4}.*/, "").replace(/[_-]\d+$/, "");
    rest = rest.replace(/[_+-]/g, " ").replace(/\s+/g, " ").trim();
    return rest || null;
  }
  return null;
}

function dimensions(files: string[]) {
  for (const file of files) {
    const match = file.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)cm/i);
    if (match) {
      return { widthCm: Number(match[1]), heightCm: Number(match[2]), depthCm: Number(match[3]) };
    }
  }
  return { widthCm: null, heightCm: null, depthCm: null };
}

async function main() {
  const files = preferWebpFilenames(readdirSync(worksDir));
  const categoryIds = new Map<string, string>();

  for (const [slug, name, description, sortOrder] of categories) {
    const row = await prisma.category.upsert({
      where: { slug },
      create: { slug, name, description, sortOrder },
      update: { name, description, sortOrder },
    });
    categoryIds.set(slug, row.id);
  }

  for (const work of works) {
    const matched = files.filter((file) => file.includes(work.match)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    if (!matched.length) throw new Error(`No photographs matched ${work.slug}`);
    const dims = dimensions(matched);
    const credit = matched.map(creditFrom).find(Boolean) || null;
    const categoryId = categoryIds.get(work.category);
    if (!categoryId) throw new Error(`Missing category ${work.category}`);

    const product = await prisma.product.upsert({
      where: { slug: work.slug },
      create: {
        slug: work.slug,
        title: work.title,
        description: work.description,
        categoryId,
        material: work.material,
        ...dims,
        availability: "ON_REQUEST",
        priceCents: null,
        featured: work.featured,
        published: true,
        isUnique: true,
        sortOrder: work.sortOrder,
        credit,
        shippingNotes: "Freight is quoted for the destination. Collection by appointment can be arranged.",
      },
      update: {
        title: work.title,
        description: work.description,
        categoryId,
        material: work.material,
        ...dims,
        featured: work.featured,
        credit,
        sortOrder: work.sortOrder,
      },
    });

    await prisma.productImage.deleteMany({ where: { productId: product.id, storageKey: { startsWith: "archive/WORKS/" } } });
    await prisma.productImage.createMany({
      data: matched.map((file, index) => ({
        productId: product.id,
        storageKey: `archive/WORKS/${file}`,
        alt: `${work.title}${matched.length > 1 ? `, view ${index + 1}` : ""}`,
        credit: creditFrom(file),
        sortOrder: index,
      })),
    });
  }

  for (const [index, collection] of collections.entries()) {
    let coverKey = collection.cover;
    if (!coverKey && collection.members[0]) {
      const lead = await prisma.product.findUnique({
        where: { slug: collection.members[0] },
        include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      });
      coverKey = lead?.images[0]?.storageKey || null;
    }
    const row = await prisma.collection.upsert({
      where: { slug: collection.slug },
      create: {
        slug: collection.slug,
        title: collection.title,
        introduction: collection.introduction,
        coverKey,
        kind: collection.kind,
        sortOrder: index,
      },
      update: {
        title: collection.title,
        introduction: collection.introduction,
        coverKey,
        kind: collection.kind,
        sortOrder: index,
      },
    });
    await prisma.collectionProduct.deleteMany({ where: { collectionId: row.id } });
    for (const [memberIndex, slug] of collection.members.entries()) {
      const product = await prisma.product.findUnique({ where: { slug } });
      if (!product) continue;
      await prisma.collectionProduct.create({
        data: { collectionId: row.id, productId: product.id, sortOrder: memberIndex },
      });
    }
  }

  const existingOptions = await prisma.commissionOption.count();
  if (existingOptions === 0) {
    let sort = 0;
    for (const [groupKey, groupLabel, labels] of optionGroups) {
      for (const label of labels) {
        sort += 1;
        await prisma.commissionOption.create({
          data: { groupKey, groupLabel, label, sortOrder: sort, priceCents: null },
        });
      }
    }
  }

  const shipping = await prisma.shippingMethod.count();
  if (shipping === 0) {
    await prisma.shippingMethod.createMany({
      data: [
        {
          name: "Collection by appointment",
          description: "You collect the work after the studio confirms an appointment. There is no freight charge.",
          priceCents: 0,
          sortOrder: 1,
        },
        {
          name: "Crated international delivery",
          description: "Museum-style crating. The freight cost is confirmed for your address before payment.",
          priceCents: null,
          sortOrder: 2,
        },
      ],
    });
  }

  const email = (process.env.ADMIN_EMAIL || "admin@studio.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: "Studio administrator",
      passwordHash,
      role: "ADMIN",
      emailVerifiedAt: new Date(),
    },
    update: { role: "ADMIN", emailVerifiedAt: new Date(), passwordHash },
  });

  if (!process.env.ADMIN_PASSWORD) {
    console.log(`\nGenerated admin password for ${email}: ${password}\n`);
  } else {
    console.log(`Admin ready: ${email}`);
  }
  console.log(`Catalogued ${works.length} works from images/WORKS.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
