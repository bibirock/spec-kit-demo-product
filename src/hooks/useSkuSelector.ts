import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import type { Product, Selection, UseSkuSelectorReturn } from "../types/sku";
import {
  buildSkuLookupMap,
  findSkuBySelection,
  calculateAvailability,
  simulateApiRequest,
} from "../utils/skuLookup";

/**
 * SKU 選擇器 Hook
 *
 * 封裝所有 SKU 選擇相關的業務邏輯，與 UI 層分離
 *
 * @param product - 商品資料
 */
export function useSkuSelector(product: Product): UseSkuSelectorReturn {
  // 狀態
  const [selection, setSelection] = useState<Selection>({});
  const [isLoading, setIsLoading] = useState(false);
  const [quantity, setQuantityState] = useState(1);

  // 用於處理 Race Condition 的請求計數器
  const requestIdRef = useRef(0);

  // 取得規格 ID 陣列（用於建立 lookup key）
  const specIds = useMemo(
    () => product.specs.map((spec) => spec.id),
    [product.specs]
  );

  // 建立 SKU Lookup Map（O(1) 查詢）
  const skuLookupMap = useMemo(
    () => buildSkuLookupMap(product.skuList, specIds),
    [product.skuList, specIds]
  );

  // 計算當前匹配的 SKU
  const currentSku = useMemo(
    () => findSkuBySelection(skuLookupMap, selection, specIds),
    [skuLookupMap, selection, specIds]
  );

  // 計算各選項的可用性（路徑預判）
  const availabilityMap = useMemo(
    () => calculateAvailability(product.skuList, product.specs, selection),
    [product.skuList, product.specs, selection]
  );

  // 當 SKU 改變時，重置數量為 1（如果超過庫存則調整）
  useEffect(() => {
    if (currentSku && quantity > currentSku.stock) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuantityState(Math.max(1, currentSku.stock));
    }
  }, [currentSku, quantity]);

  /**
   * 選擇規格選項
   * 實作非同步模擬和 Race Condition 處理
   */
  const selectOption = useCallback(
    async (specId: string, optionId: string) => {
      // 遞增請求 ID，用於 Race Condition 處理
      const currentRequestId = ++requestIdRef.current;

      setIsLoading(true);

      // 模擬 API 請求（500ms 延遲）
      await simulateApiRequest(null, 500);

      // Race Condition 檢查：如果這不是最新的請求，則忽略
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      setSelection((prevSelection) => {
        const newSelection: Selection = { ...prevSelection };

        // 找到當前規格在 specs 中的索引
        const specIndex = product.specs.findIndex((s) => s.id === specId);

        // 如果點擊的是已選的選項，則取消選擇
        if (prevSelection[specId] === optionId) {
          delete newSelection[specId];
        } else {
          // 設定新選擇
          newSelection[specId] = optionId;
        }

        // 清除下層規格的選擇（AC3: Reset）
        // 當上層規格變更時，需要清除所有下層的選擇
        for (let i = specIndex + 1; i < product.specs.length; i++) {
          const lowerSpecId = product.specs[i].id;
          if (newSelection[lowerSpecId]) {
            // 檢查下層選擇是否仍然有效
            const tempSelection = { ...newSelection };

            // 檢查這個組合是否有庫存
            const hasValidPath = product.skuList.some((sku) => {
              const matches = Object.entries(tempSelection).every(
                ([sid, oid]) => sku.specs[sid] === oid
              );
              return matches && sku.stock > 0;
            });

            if (!hasValidPath) {
              delete newSelection[lowerSpecId];
            }
          }
        }

        return newSelection;
      });

      setIsLoading(false);
      setQuantityState(1); // 重置數量
    },
    [product.specs, product.skuList]
  );

  /**
   * 設定購買數量
   */
  const setQuantity = useCallback(
    (newQuantity: number) => {
      if (!currentSku) return;

      // 限制數量在 1 到庫存數量之間
      const clampedQuantity = Math.max(
        1,
        Math.min(newQuantity, currentSku.stock)
      );
      setQuantityState(clampedQuantity);
    },
    [currentSku]
  );

  /**
   * 重置所有選擇
   */
  const reset = useCallback(() => {
    setSelection({});
    setQuantityState(1);
    setIsLoading(false);
    requestIdRef.current = 0;
  }, []);

  return {
    selection,
    currentSku,
    availabilityMap,
    isLoading,
    quantity,
    selectOption,
    setQuantity,
    reset,
  };
}
