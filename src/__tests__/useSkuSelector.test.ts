import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSkuSelector } from "../hooks/useSkuSelector";
import { ProductData } from "../data/product";
import { generateLargeProduct } from "../data/largeMockProduct";

describe("useSkuSelector Hook", () => {
  // Mock setTimeout 以加速測試
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * 測試 1: 初始狀態
   * 驗證 Hook 初始化時的狀態正確性
   */
  describe("初始狀態", () => {
    it("應該正確初始化所有狀態", () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      expect(result.current.selection).toEqual({});
      expect(result.current.currentSku).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.quantity).toBe(1);
      expect(result.current.availabilityMap.size).toBe(3); // 3 層規格
    });

    it("初始時所有顏色選項都應該可用", () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      const colorAvailability = result.current.availabilityMap.get("color");
      expect(colorAvailability?.get("c1")).toBe(true); // 極夜黑
      expect(colorAvailability?.get("c2")).toBe(true); // 雲霧灰
    });
  });

  /**
   * 測試 2: 規格選擇狀態變化
   * 驗證選擇規格後狀態正確更新
   */
  describe("規格選擇", () => {
    it("選擇規格後應該更新 selection 狀態", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 選擇顏色
      act(() => {
        result.current.selectOption("color", "c1");
      });

      // 等待非同步完成
      await act(async () => {
        vi.advanceTimersByTime(500);
      });

      expect(result.current.selection).toEqual({ color: "c1" });
    });

    it("選擇完整規格後應該找到對應的 SKU", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 依序選擇：顏色 -> 尺寸 -> 材質
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });

      await act(async () => {
        result.current.selectOption("size", "s1");
        vi.advanceTimersByTime(500);
      });

      await act(async () => {
        result.current.selectOption("material", "m1");
        vi.advanceTimersByTime(500);
      });

      expect(result.current.currentSku).not.toBeNull();
      expect(result.current.currentSku?.id).toBe(101); // 極夜黑 + S + Gore-Tex
      expect(result.current.currentSku?.price).toBe(1500);
    });

    it("再次點擊已選選項應該取消選擇", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 選擇顏色
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });

      expect(result.current.selection.color).toBe("c1");

      // 再次點擊取消選擇
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });

      expect(result.current.selection.color).toBeUndefined();
    });
  });

  /**
   * 測試 3: 數量選擇器
   * 驗證數量限制邏輯
   */
  describe("數量選擇", () => {
    it("數量不應超過庫存上限", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 選擇完整規格（極夜黑 + S + Gore-Tex，庫存 5）
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });
      await act(async () => {
        result.current.selectOption("size", "s1");
        vi.advanceTimersByTime(500);
      });
      await act(async () => {
        result.current.selectOption("material", "m1");
        vi.advanceTimersByTime(500);
      });

      // 嘗試設定超過庫存的數量
      act(() => {
        result.current.setQuantity(10);
      });

      // 應該被限制在庫存數量（5）
      expect(result.current.quantity).toBe(5);
    });

    it("數量不應小於 1", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 選擇完整規格
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });
      await act(async () => {
        result.current.selectOption("size", "s1");
        vi.advanceTimersByTime(500);
      });
      await act(async () => {
        result.current.selectOption("material", "m1");
        vi.advanceTimersByTime(500);
      });

      // 嘗試設定小於 1 的數量
      act(() => {
        result.current.setQuantity(0);
      });

      expect(result.current.quantity).toBe(1);
    });
  });

  /**
   * 測試 4: 動態規格層級支援
   * 驗證能正確處理 4 層以上的規格
   */
  describe("動態規格層級支援", () => {
    it("應該能正確處理 5 層規格的商品", async () => {
      const largeProduct = generateLargeProduct(100); // 使用較小數量加速測試
      const { result } = renderHook(() => useSkuSelector(largeProduct));

      // 驗證初始化正確
      expect(result.current.availabilityMap.size).toBe(5); // 5 層規格

      // 依序選擇所有 5 層規格
      const specSelections = [
        { specId: "color", optionId: "c1" },
        { specId: "size", optionId: "s1" },
        { specId: "material", optionId: "m1" },
        { specId: "fit", optionId: "f1" },
        { specId: "package", optionId: "p1" },
      ];

      for (const { specId, optionId } of specSelections) {
        await act(async () => {
          result.current.selectOption(specId, optionId);
          vi.advanceTimersByTime(500);
        });
      }

      // 驗證所有規格都已選擇
      expect(Object.keys(result.current.selection).length).toBe(5);
      // 應該找到對應的 SKU
      expect(result.current.currentSku).not.toBeNull();
    });
  });

  /**
   * 測試 5: 重置功能
   * 驗證 reset 函式能正確清除所有狀態
   */
  describe("重置功能", () => {
    it("reset 應該清除所有選擇和狀態", async () => {
      const { result } = renderHook(() => useSkuSelector(ProductData));

      // 先選擇一些規格
      await act(async () => {
        result.current.selectOption("color", "c1");
        vi.advanceTimersByTime(500);
      });
      await act(async () => {
        result.current.selectOption("size", "s1");
        vi.advanceTimersByTime(500);
      });

      // 執行重置
      act(() => {
        result.current.reset();
      });

      expect(result.current.selection).toEqual({});
      expect(result.current.currentSku).toBeNull();
      expect(result.current.quantity).toBe(1);
      expect(result.current.isLoading).toBe(false);
    });
  });
});
