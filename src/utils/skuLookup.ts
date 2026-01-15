import type { SKU, Selection, Spec } from "../types/sku";

/**
 * SKU Lookup Table 工具
 *
 * 建立 O(1) 查詢的索引結構，避免每次 render 進行 O(N) 搜尋
 */

/**
 * 將 SKU specs 物件轉換為唯一的 key 字串
 * 例如：{ color: 'c1', size: 's1', material: 'm1' } -> 'color:c1|material:m1|size:s1'
 *
 * @param specs - SKU 規格組合
 * @param specIds - 規格 ID 陣列（用於排序確保一致性）
 */
export function createSkuKey(
  specs: Record<string, string>,
  specIds: string[]
): string {
  return specIds
    .filter((id) => specs[id] !== undefined)
    .sort()
    .map((id) => `${id}:${specs[id]}`)
    .join("|");
}

/**
 * 建立 SKU Lookup Map
 *
 * @param skuList - SKU 清單
 * @param specIds - 規格 ID 陣列
 * @returns Map<skuKey, SKU>
 */
export function buildSkuLookupMap(
  skuList: SKU[],
  specIds: string[]
): Map<string, SKU> {
  const map = new Map<string, SKU>();

  for (const sku of skuList) {
    const key = createSkuKey(sku.specs, specIds);
    map.set(key, sku);
  }

  return map;
}

/**
 * 根據已選規格查找 SKU
 *
 * @param lookupMap - SKU Lookup Map
 * @param selection - 已選規格
 * @param specIds - 規格 ID 陣列
 */
export function findSkuBySelection(
  lookupMap: Map<string, SKU>,
  selection: Selection,
  specIds: string[]
): SKU | null {
  // 只有全部規格都選擇了才能找到 SKU
  const allSelected = specIds.every((id) => selection[id] !== undefined);
  if (!allSelected) return null;

  const key = createSkuKey(selection, specIds);
  return lookupMap.get(key) ?? null;
}

/**
 * 計算各選項的可用性（路徑預判）
 *
 * 判斷邏輯：在當前已選條件下，該選項是否至少有一條路徑能通往 stock > 0 的 SKU
 *
 * @param skuList - SKU 清單
 * @param specs - 規格定義陣列
 * @param selection - 當前已選規格
 */
export function calculateAvailability(
  skuList: SKU[],
  specs: Spec[],
  selection: Selection
): Map<string, Map<string, boolean>> {
  const result = new Map<string, Map<string, boolean>>();

  // 為每個規格層建立可用性 Map
  for (const spec of specs) {
    const optionMap = new Map<string, boolean>();

    for (const option of spec.options) {
      // 建立假設性選擇：當前已選 + 這個選項
      const hypotheticalSelection: Selection = {
        ...selection,
        [spec.id]: option.id,
      };

      // 檢查是否有任何 SKU 符合這個假設性選擇且有庫存
      const hasAvailablePath = skuList.some((sku) => {
        // 檢查 SKU 是否符合假設性選擇
        const matchesSelection = Object.entries(hypotheticalSelection).every(
          ([specId, optionId]) => sku.specs[specId] === optionId
        );

        return matchesSelection && sku.stock > 0;
      });

      optionMap.set(option.id, hasAvailablePath);
    }

    result.set(spec.id, optionMap);
  }

  return result;
}

/**
 * 檢查已選規格是否仍然有效（用於上層變更時清除無效的下層選擇）
 *
 * @param skuList - SKU 清單
 * @param selection - 當前已選規格
 */
export function isSelectionValid(
  skuList: SKU[],
  selection: Selection
): boolean {
  if (Object.keys(selection).length === 0) return true;

  // 檢查是否有任何 SKU 符合當前選擇且有庫存
  return skuList.some((sku) => {
    const matchesSelection = Object.entries(selection).every(
      ([specId, optionId]) => sku.specs[specId] === optionId
    );
    return matchesSelection && sku.stock > 0;
  });
}

/**
 * 模擬非同步 API 請求
 *
 * @param data - 要回傳的資料
 * @param delay - 延遲時間（毫秒）
 */
export function simulateApiRequest<T>(
  data: T,
  delay: number = 500
): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), delay);
  });
}
