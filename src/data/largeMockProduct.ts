import type { Product, SKU } from "../types/sku";

/**
 * 生成大量 SKU 的測試資料 (5000+ SKU)
 * 用於測試效能優化 (Challenge #1)
 */
export function generateLargeProduct(skuCount: number = 5000): Product {
  // 設計 5 層規格，總組合數可達 5000+
  // 顏色 (10) × 尺寸 (10) × 材質 (5) × 版型 (2) × 包裝 (5) = 5000 組合
  const specs = [
    {
      id: "color",
      name: "顏色",
      options: Array.from({ length: 10 }, (_, i) => ({
        id: `c${i + 1}`,
        name: `顏色${i + 1}`,
      })),
    },
    {
      id: "size",
      name: "尺寸",
      options: Array.from({ length: 10 }, (_, i) => ({
        id: `s${i + 1}`,
        name: `尺寸${i + 1}`,
      })),
    },
    {
      id: "material",
      name: "材質",
      options: Array.from({ length: 5 }, (_, i) => ({
        id: `m${i + 1}`,
        name: `材質${i + 1}`,
      })),
    },
    {
      id: "fit",
      name: "版型",
      options: Array.from({ length: 2 }, (_, i) => ({
        id: `f${i + 1}`,
        name: `版型${i + 1}`,
      })),
    },
    {
      id: "package",
      name: "包裝",
      options: Array.from({ length: 5 }, (_, i) => ({
        id: `p${i + 1}`,
        name: `包裝${i + 1}`,
      })),
    },
  ];

  // 生成 SKU 列表
  const skuList: SKU[] = [];
  let skuId = 1;
  let generatedCount = 0;

  // 使用嵌套迴圈生成所有組合
  for (const color of specs[0].options) {
    for (const size of specs[1].options) {
      for (const material of specs[2].options) {
        for (const fit of specs[3].options) {
          for (const pkg of specs[4].options) {
            if (generatedCount >= skuCount) break;

            // 隨機庫存 (80% 有貨，20% 缺貨)
            const hasStock = Math.random() > 0.2;
            const stock = hasStock ? Math.floor(Math.random() * 50) + 1 : 0;

            skuList.push({
              id: skuId++,
              specs: {
                color: color.id,
                size: size.id,
                material: material.id,
                fit: fit.id,
                package: pkg.id,
              },
              stock,
              price: 1200 + Math.floor(Math.random() * 800),
              image: `https://placehold.co/600x400?text=SKU-${skuId}`,
            });

            generatedCount++;
          }
          if (generatedCount >= skuCount) break;
        }
        if (generatedCount >= skuCount) break;
      }
      if (generatedCount >= skuCount) break;
    }
    if (generatedCount >= skuCount) break;
  }

  return {
    id: 9999,
    title: `大量 SKU 測試商品 (${skuList.length} SKU)`,
    basePrice: 1200,
    specs,
    skuList,
  };
}

/**
 * 預先生成的 5000 SKU 產品
 */
export const largeProduct5000 = generateLargeProduct(5000);

/**
 * 預先生成的 10000 SKU 產品（壓力測試）
 */
export const largeProduct10000 = generateLargeProduct(10000);
