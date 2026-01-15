/**
 * SKU 選擇器型別定義
 *
 * 此檔案定義所有與 SKU 選擇器相關的 TypeScript Interface
 * 遵循憲法原則：嚴禁使用 `any` 型別
 */

/** 規格選項 (如「極夜黑」、「S」) */
export interface SpecOption {
  id: string;
  name: string;
}

/** 規格層 (如「顏色」、「尺寸」) */
export interface Spec {
  id: string;
  name: string;
  options: SpecOption[];
}

/** SKU 規格組合 (動態 key，如 { color: 'c1', size: 's1' }) */
export type SkuSpecs = Record<string, string>;

/** 庫存單位 */
export interface SKU {
  id: number;
  specs: SkuSpecs;
  stock: number;
  price: number;
  image: string;
}

/** 商品資料 */
export interface Product {
  id: number;
  title: string;
  basePrice: number;
  specs: Spec[];
  skuList: SKU[];
}

/** 使用者已選規格 (specId -> optionId) */
export type Selection = Record<string, string>;

/** 選項可用性狀態 */
export interface OptionAvailability {
  optionId: string;
  available: boolean; // 是否可選（有庫存路徑）
  disabled: boolean; // 是否禁用（無庫存路徑）
}

/** Hook 回傳狀態 */
export interface SkuSelectorState {
  /** 當前已選規格 */
  selection: Selection;
  /** 當前匹配的 SKU（可能為 null） */
  currentSku: SKU | null;
  /** 各規格層選項的可用性 Map (specId -> optionId -> available) */
  availabilityMap: Map<string, Map<string, boolean>>;
  /** 是否正在載入 */
  isLoading: boolean;
  /** 選擇的數量 */
  quantity: number;
}

/** Hook 回傳動作 */
export interface SkuSelectorActions {
  /** 選擇規格選項 */
  selectOption: (specId: string, optionId: string) => void;
  /** 設定數量 */
  setQuantity: (quantity: number) => void;
  /** 重置選擇 */
  reset: () => void;
}

/** useSkuSelector Hook 完整回傳型別 */
export type UseSkuSelectorReturn = SkuSelectorState & SkuSelectorActions;
