import { describe, it, expect } from "vitest";
import {
  createSkuKey,
  buildSkuLookupMap,
  findSkuBySelection,
  calculateAvailability,
} from "../utils/skuLookup";
import { ProductData } from "../data/product";
import { generateLargeProduct } from "../data/largeMockProduct";

describe("skuLookup 工具函式", () => {
  /**
   * 測試 1: SKU Key 生成
   * 驗證 createSkuKey 能正確將規格組合轉換為唯一的字串 key
   */
  describe("createSkuKey", () => {
    it("應該正確生成 SKU key 字串，並按字母順序排序", () => {
      const specs = { color: "c1", size: "s1", material: "m1" };
      const specIds = ["color", "size", "material"];

      const key = createSkuKey(specs, specIds);

      // 應該按字母順序排序：color, material, size
      expect(key).toBe("color:c1|material:m1|size:s1");
    });

    it("應該只包含 specIds 中存在的規格", () => {
      const specs = { color: "c1", size: "s1" };
      const specIds = ["color", "size", "material"]; // material 不在 specs 中

      const key = createSkuKey(specs, specIds);

      expect(key).toBe("color:c1|size:s1");
    });
  });

  /**
   * 測試 2: SKU Lookup Map 建立
   * 驗證 buildSkuLookupMap 能正確建立 O(1) 查詢的 Map
   */
  describe("buildSkuLookupMap", () => {
    it("應該正確建立包含所有 SKU 的 Map", () => {
      const specIds = ProductData.specs.map((s) => s.id);
      const lookupMap = buildSkuLookupMap(ProductData.skuList, specIds);

      // 應該包含所有 12 個 SKU
      expect(lookupMap.size).toBe(12);
    });

    it("應該能透過 key 找到正確的 SKU", () => {
      const specIds = ProductData.specs.map((s) => s.id);
      const lookupMap = buildSkuLookupMap(ProductData.skuList, specIds);

      // 查找極夜黑 + S + Gore-Tex (id: 101)
      const key = createSkuKey(
        { color: "c1", size: "s1", material: "m1" },
        specIds
      );
      const sku = lookupMap.get(key);

      expect(sku).toBeDefined();
      expect(sku?.id).toBe(101);
      expect(sku?.stock).toBe(5);
      expect(sku?.price).toBe(1500);
    });
  });

  /**
   * 測試 3: 根據已選規格查找 SKU
   * 驗證 findSkuBySelection 的查詢邏輯
   */
  describe("findSkuBySelection", () => {
    const specIds = ProductData.specs.map((s) => s.id);
    const lookupMap = buildSkuLookupMap(ProductData.skuList, specIds);

    it("當所有規格都選擇時，應該找到對應的 SKU", () => {
      const selection = { color: "c1", size: "s2", material: "m2" };
      const sku = findSkuBySelection(lookupMap, selection, specIds);

      expect(sku).toBeDefined();
      expect(sku?.id).toBe(104); // 極夜黑 + M + 一般防潑水
      expect(sku?.stock).toBe(15);
    });

    it("當規格未完全選擇時，應該回傳 null", () => {
      const selection = { color: "c1", size: "s1" }; // 缺少 material
      const sku = findSkuBySelection(lookupMap, selection, specIds);

      expect(sku).toBeNull();
    });

    it("當選擇空物件時，應該回傳 null", () => {
      const selection = {};
      const sku = findSkuBySelection(lookupMap, selection, specIds);

      expect(sku).toBeNull();
    });
  });

  /**
   * 測試 4: 庫存路徑預判邏輯
   * 驗證 calculateAvailability 能正確判斷選項的可用性
   */
  describe("calculateAvailability - 庫存路徑預判", () => {
    it("選擇雲霧灰後，L 尺寸應該被標示為不可用（全線缺貨）", () => {
      const selection = { color: "c2" }; // 雲霧灰
      const availabilityMap = calculateAvailability(
        ProductData.skuList,
        ProductData.specs,
        selection
      );

      const sizeAvailability = availabilityMap.get("size");

      // S 和 M 應該可用（有庫存路徑）
      expect(sizeAvailability?.get("s1")).toBe(true); // S - 有貨
      expect(sizeAvailability?.get("s2")).toBe(true); // M - 有貨
      // L 不可用（雲霧灰 L 所有材質都缺貨）
      expect(sizeAvailability?.get("s3")).toBe(false); // L - 全缺貨
    });

    it("選擇雲霧灰 + M 後，Gore-Tex 應該被標示為不可用", () => {
      const selection = { color: "c2", size: "s2" }; // 雲霧灰 + M
      const availabilityMap = calculateAvailability(
        ProductData.skuList,
        ProductData.specs,
        selection
      );

      const materialAvailability = availabilityMap.get("material");

      // Gore-Tex 缺貨
      expect(materialAvailability?.get("m1")).toBe(false);
      // 一般防潑水 有貨
      expect(materialAvailability?.get("m2")).toBe(true);
    });

    it("無選擇時，所有有庫存路徑的選項都應該可用", () => {
      const selection = {}; // 無選擇
      const availabilityMap = calculateAvailability(
        ProductData.skuList,
        ProductData.specs,
        selection
      );

      const colorAvailability = availabilityMap.get("color");

      // 兩個顏色都有部分庫存
      expect(colorAvailability?.get("c1")).toBe(true); // 極夜黑
      expect(colorAvailability?.get("c2")).toBe(true); // 雲霧灰
    });
  });

  /**
   * 測試 5: 大量資料效能測試
   * 驗證 5000+ SKU 時的查詢效能
   */
  describe("大量資料效能測試", () => {
    it("應該能在合理時間內建立 5000 SKU 的 Lookup Map", () => {
      const largeProduct = generateLargeProduct(5000);
      const specIds = largeProduct.specs.map((s) => s.id);

      const startTime = performance.now();
      const lookupMap = buildSkuLookupMap(largeProduct.skuList, specIds);
      const endTime = performance.now();

      // 建立時間應該小於 100ms
      expect(endTime - startTime).toBeLessThan(100);
      expect(lookupMap.size).toBe(5000);
    });

    it("應該能在 O(1) 時間內查找 SKU（< 1ms）", () => {
      const largeProduct = generateLargeProduct(5000);
      const specIds = largeProduct.specs.map((s) => s.id);
      const lookupMap = buildSkuLookupMap(largeProduct.skuList, specIds);

      // 選擇一個完整的規格組合
      const selection = {
        color: "c5",
        size: "s5",
        material: "m3",
        fit: "f1",
        package: "p2",
      };

      const startTime = performance.now();
      // 執行 1000 次查詢
      for (let i = 0; i < 1000; i++) {
        findSkuBySelection(lookupMap, selection, specIds);
      }
      const endTime = performance.now();

      // 1000 次查詢應該小於 10ms（平均每次 < 0.01ms）
      expect(endTime - startTime).toBeLessThan(10);
    });

    it("5 層規格的可用性計算應該在合理時間內完成", () => {
      const largeProduct = generateLargeProduct(5000);
      const selection = { color: "c1" }; // 只選擇第一層

      const startTime = performance.now();
      const availabilityMap = calculateAvailability(
        largeProduct.skuList,
        largeProduct.specs,
        selection
      );
      const endTime = performance.now();

      // 可用性計算應該小於 500ms（考慮到 5000 SKU 和 5 層規格）
      expect(endTime - startTime).toBeLessThan(500);
      // 應該有 5 個規格層的可用性資料
      expect(availabilityMap.size).toBe(5);
    });
  });
});
