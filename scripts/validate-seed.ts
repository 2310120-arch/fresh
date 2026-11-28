import fs from 'fs';
import path from 'path';
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_ZONES } from '../src/server/seedData';

const errors: string[] = [];

for (const cat of SEED_CATEGORIES) {
  if (!cat.imageUrl) {
    errors.push(`Category "${cat.nameEn}" (${cat.id}) is missing an imageUrl.`);
  } else {
    const filePath = path.resolve(process.cwd(), cat.imageUrl.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) {
      errors.push(`Category "${cat.nameEn}" image not found on disk: ${filePath}`);
    }
  }
}

for (const product of SEED_PRODUCTS) {
  if (product.status !== 'active') continue;

  if (!product.imageUrl || product.images.length === 0) {
    errors.push(`Active product "${product.nameEn}" (${product.id}) has no image.`);
  } else {
    for (const imgPath of product.images) {
      const diskPath = path.resolve(process.cwd(), imgPath.replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        errors.push(`Product "${product.nameEn}" references missing image on disk: ${diskPath}`);
      }
    }
  }

  for (const zone of SEED_ZONES) {
    const hasPrice = product.variants.some((v) =>
      product.pricingByZone.some(
        (zp) => zp.variantId === v.id && zp.zoneId === zone.id && zp.pricePoisha > 0
      )
    );
    if (!hasPrice) {
      errors.push(`Active product "${product.nameEn}" (${product.id}) has no price in zone "${zone.nameEn}".`);
    }
  }
}

if (errors.length > 0) {
  console.error('Seed validation FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Seed validation PASSED: ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products across ${SEED_ZONES.length} zones verified with real photos & BDT pricing.`
);
