# SKU Selector - 高擴充性通用規格選擇器

> 本專案基於 **[Spec Kit](https://github.com/specify-kit/specify-kit)** 開發流程，採用規格驅動開發（Specification-Driven Development）方法論。

[![React](https://img.shields.io/badge/React-19.2.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7.2.4-646CFF.svg)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-4.0.17-6E9F18.svg)](https://vitest.dev/)

## 專案簡介

這是一個企業級的 **電商商品規格選擇器（SKU Selector）** 元件，具備以下特點：

- ✅ **動態多層規格處理** - 無需硬編碼，自動適應 N 層規格結構（顏色、尺寸、材質...）
- ✅ **智能庫存預判** - 實時標示無庫存路徑，避免用戶選到缺貨組合
- ✅ **O(1) 高效查詢** - 使用 Lookup Table 模式，支援 5000+ SKU 數據集
- ✅ **Race Condition 處理** - 快速連續點擊時確保 UI 正確性
- ✅ **完整 TypeScript 類型** - 嚴格模式，零 `any` 使用
- ✅ **Vitest 單元測試** - 核心邏輯完整測試覆蓋

---

## 目錄

- [快速開始](#快速開始)
- [頁面資料流詳解](#頁面資料流詳解)
  - [1. 資料來源與初始化](#1-資料來源與初始化)
  - [2. Stock 庫存預判原理](#2-stock-庫存預判原理)
  - [3. 動態渲染機制](#3-動態渲染機制)
  - [4. SpecGroup 元件職責](#4-specgroup-元件職責)
- [核心算法](#核心算法)
- [專案結構](#專案結構)
- [測試](#測試)
- [Spec Kit 開發流程](#spec-kit-開發流程)

---

## 快速開始

```bash
# 安裝依賴
npm install

# 啟動開發伺服器
npm run dev

# 執行測試
npm run test

# 執行一次性測試（CI 模式）
npm run test:run

# 建置生產版本
npm run build

# Lint 檢查
npm run lint
```

---

## 頁面資料流詳解

### 1. 資料來源與初始化

#### 📍 **資料定義位置**
[src/data/product.ts](src/data/product.ts)

```typescript
export const ProductData: Product = {
  id: 1001,
  title: "全機能戶外衝鋒衣 (三層規格測試)",
  basePrice: 1200,
  specs: [
    { id: "color", name: "顏色", options: [...] },
    { id: "size", name: "尺寸", options: [...] },
    { id: "material", name: "材質", options: [...] }
  ],
  skuList: [
    { id: 101, specs: { color: "c1", size: "s1", material: "m1" }, stock: 5, price: 1500, image: "..." },
    // ... 12 個 SKU 組合
  ]
}
```

#### 🔄 **資料處理流程**

```
┌─────────────────────┐
│  product.ts         │  原始資料定義
│  ProductData        │
└──────────┬──────────┘
           │
           │ Props 傳遞
           ↓
┌─────────────────────┐
│  SkuSelector.tsx    │  ① 主元件接收 product
│  (Component)        │
└──────────┬──────────┘
           │
           │ 傳入 Hook
           ↓
┌─────────────────────┐
│  useSkuSelector     │  ② Hook 進行資料處理
│  (Business Logic)   │
└──────────┬──────────┘
           │
           ├──→ ② buildSkuLookupMap()     → 建立 O(1) 查詢表
           ├──→ ② findSkuBySelection()    → 查找匹配 SKU
           ├──→ ② calculateAvailability() → 計算庫存可用性
           │
           │ 返回狀態
           ↓
┌─────────────────────┐
│  return {           │  ③ Hook 返回處理後的狀態
│    selection,       │     - selection: 用戶當前選擇
│    currentSku,      │     - currentSku: 匹配的 SKU
│    availabilityMap, │     - availabilityMap: 庫存可用性
│    isLoading,       │     - isLoading: 非同步狀態
│    quantity,        │     - quantity: 購買數量
│    selectOption,    │     - selectOption: 選擇方法
│    setQuantity,     │     - setQuantity: 數量設定
│    reset            │     - reset: 重置方法
│  }                  │
└──────────┬──────────┘
           │
           │ 狀態傳遞
           ↓
┌─────────────────────┐
│  SkuSelector.tsx    │  ④ 元件使用狀態進行渲染
│  + SpecGroup.tsx    │
│  + QuantitySelector │
└─────────────────────┘
```

#### 📊 **關鍵資料轉換**

**步驟 1️⃣：建立 Lookup Map**（[src/hooks/useSkuSelector.ts:32-36](src/hooks/useSkuSelector.ts#L32-L36)）

```typescript
const skuLookupMap = useMemo(
  () => buildSkuLookupMap(product.skuList, specIds),
  [product.skuList, specIds]
);
```

轉換結果：
```
Map {
  "color:c1|material:m1|size:s1" => SKU { id: 101, stock: 5, price: 1500, ... },
  "color:c1|material:m2|size:s1" => SKU { id: 102, stock: 10, price: 1200, ... },
  ...
}
```

**步驟 2️⃣：查找當前 SKU**（[src/hooks/useSkuSelector.ts:38-42](src/hooks/useSkuSelector.ts#L38-L42)）

```typescript
const currentSku = useMemo(
  () => findSkuBySelection(skuLookupMap, selection, specIds),
  [skuLookupMap, selection, specIds]
);
```

當用戶選擇 `{ color: "c1", size: "s1", material: "m1" }` → 直接從 Map 取得 SKU（O(1) 時間複雜度）

**步驟 3️⃣：計算庫存可用性**（[src/hooks/useSkuSelector.ts:44-48](src/hooks/useSkuSelector.ts#L44-L48)）

```typescript
const availabilityMap = useMemo(
  () => calculateAvailability(product.skuList, product.specs, selection),
  [product.skuList, product.specs, selection]
);
```

輸出結構：
```
Map {
  "color" => Map { "c1" => true, "c2" => true },
  "size" => Map { "s1" => true, "s2" => false, "s3" => true },
  "material" => Map { "m1" => true, "m2" => false }
}
```

---

### 2. Stock 庫存預判原理

#### 🎯 **核心問題**
當用戶選擇「極夜黑 + S」後，系統如何知道「Gore-Tex」有庫存、「一般防潑水」無庫存？

#### 🧠 **算法邏輯**（[src/utils/skuLookup.ts:77-112](src/utils/skuLookup.ts#L77-L112)）

```typescript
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
```

#### 📝 **範例演算過程**

假設當前選擇：`{ color: "c1" }`（極夜黑）

**Step 1: 檢查「尺寸」層**

| 假設選擇 | SKU 掃描結果 | 結論 |
|---------|-------------|------|
| `{ color: "c1", size: "s1" }` | SKU 101 (stock: 5) ✅<br>SKU 102 (stock: 10) ✅ | **s1 可選** |
| `{ color: "c1", size: "s2" }` | SKU 103 (stock: 0) ❌<br>SKU 104 (stock: 15) ✅ | **s2 可選** |
| `{ color: "c1", size: "s3" }` | SKU 105 (stock: 2) ✅<br>SKU 106 (stock: 0) ❌ | **s3 可選** |

**Step 2: 檢查「材質」層**（假設現在選了 `{ color: "c1", size: "s2" }`）

| 假設選擇 | SKU 掃描結果 | 結論 |
|---------|-------------|------|
| `{ color: "c1", size: "s2", material: "m1" }` | SKU 103 (stock: 0) ❌ | **m1 禁用** 🚫 |
| `{ color: "c1", size: "s2", material: "m2" }` | SKU 104 (stock: 15) ✅ | **m2 可選** |

#### ⚡ **時間複雜度分析**

```
O(specs × options × skuList)
```

實際案例：
- 3 層規格 × 平均 2.3 選項 × 12 SKU = **約 83 次比對**
- 5 層規格 × 平均 6.4 選項 × 5000 SKU = **約 160,000 次比對**

**優化策略**：
- 使用 `useMemo` 快取計算結果（[src/hooks/useSkuSelector.ts:44](src/hooks/useSkuSelector.ts#L44)）
- 只在 `selection` 變化時重新計算
- `Array.some()` 提前結束，找到第一個匹配即停止

---

### 3. 動態渲染機制

#### 📍 **渲染代碼位置**
[src/components/SkuSelector/index.tsx:74-84](src/components/SkuSelector/index.tsx#L74-L84)

```tsx
{/* 規格選擇區 - 動態渲染 */}
{product.specs.map((spec) => (
  <SpecGroup
    key={spec.id}
    spec={spec}
    selection={selection}
    availabilityMap={availabilityMap.get(spec.id)}
    onSelect={selectOption}
    isLoading={isLoading}
  />
))}
```

#### 🔍 **原理解析**

**1️⃣ 為什麼不硬編碼？**

❌ **錯誤做法**（硬編碼）：
```tsx
<SpecGroup spec={product.specs[0]} /> {/* 假設第一個是顏色 */}
<SpecGroup spec={product.specs[1]} /> {/* 假設第二個是尺寸 */}
<SpecGroup spec={product.specs[2]} /> {/* 假設第三個是材質 */}
```

**問題**：
- 只能處理固定 3 層規格
- 如果商品有 4、5 層規格就失效
- 規格順序改變需修改代碼

✅ **正確做法**（動態渲染）：
```tsx
{product.specs.map((spec) => (
  <SpecGroup key={spec.id} spec={spec} {...props} />
))}
```

**優點**：
- 自動適應 1-N 層規格
- 規格順序由資料決定
- 無需修改代碼

**2️⃣ `.map()` 迭代過程**

```javascript
// 輸入：product.specs
[
  { id: "color", name: "顏色", options: [...] },
  { id: "size", name: "尺寸", options: [...] },
  { id: "material", name: "材質", options: [...] }
]

// 輸出：React 元件陣列
[
  <SpecGroup key="color" spec={顏色規格} ... />,
  <SpecGroup key="size" spec={尺寸規格} ... />,
  <SpecGroup key="material" spec={材質規格} ... />
]
```

**3️⃣ Props 傳遞細節**

| Prop | 來源 | 說明 |
|------|------|------|
| `spec` | `product.specs[i]` | 當前規格層定義 |
| `selection` | `useSkuSelector` | 用戶已選狀態 |
| `availabilityMap` | `availabilityMap.get(spec.id)` | 該層選項可用性 |
| `onSelect` | `selectOption` | 選擇處理函數 |
| `isLoading` | `isLoading` | 非同步載入狀態 |

**4️⃣ `availabilityMap.get(spec.id)` 取值邏輯**

```typescript
// availabilityMap 結構
Map {
  "color" => Map { "c1" => true, "c2" => false },
  "size" => Map { "s1" => true, "s2" => true, "s3" => false }
}

// 當渲染「顏色」規格時
availabilityMap.get("color") // => Map { "c1" => true, "c2" => false }

// SpecGroup 內部再取得各選項狀態
availabilityMap?.get("c1") // => true （極夜黑可選）
availabilityMap?.get("c2") // => false（雲霧灰禁用）
```

---

### 4. SpecGroup 元件職責

#### 📍 **元件位置**
[src/components/SkuSelector/SpecGroup.tsx](src/components/SkuSelector/SpecGroup.tsx)

#### 🎭 **元件職責**

```tsx
export const SpecGroup = memo(function SpecGroup({
  spec,              // 規格定義（含 id, name, options）
  selection,         // 當前用戶選擇
  availabilityMap,   // 該層選項的庫存可用性
  onSelect,          // 選擇回調函數
  isLoading,         // 非同步載入狀態
}: SpecGroupProps) {
  // ...
});
```

#### 🔧 **核心工作**

**1️⃣ 渲染規格標題**（[Line 34-35](src/components/SkuSelector/SpecGroup.tsx#L34-L35)）
```tsx
<div className="spec-label">{spec.name}</div>
```

輸出：`顏色`、`尺寸`、`材質`

**2️⃣ 迭代渲染選項按鈕**（[Line 36-62](src/components/SkuSelector/SpecGroup.tsx#L36-L62)）
```tsx
{spec.options.map((option) => {
  const isSelected = selection[spec.id] === option.id;
  const isAvailable = availabilityMap?.get(option.id) ?? true;
  const isDisabled = !isAvailable;

  return (
    <button
      className={`spec-option ${isSelected ? "selected" : ""} ${isDisabled ? "disabled" : ""}`}
      onClick={() => handleClick(option.id)}
      disabled={isLoading}
    >
      <span className={isDisabled && !isSelected ? "strikethrough" : ""}>
        {option.name}
      </span>
    </button>
  );
})}
```

**3️⃣ 計算按鈕狀態**

| 狀態判斷 | 邏輯 | CSS Class | 視覺效果 |
|---------|------|-----------|---------|
| **是否已選** | `selection[spec.id] === option.id` | `.selected` | 高亮顯示（紅色邊框） |
| **是否可用** | `availabilityMap?.get(option.id) ?? true` | `.disabled` | 禁用狀態（灰色） |
| **顯示刪除線** | `isDisabled && !isSelected` | `.strikethrough` | 文字刪除線（無庫存） |

**4️⃣ 處理點擊事件**（[Line 25-31](src/components/SkuSelector/SpecGroup.tsx#L25-L31)）
```tsx
const handleClick = useCallback(
  (optionId: string) => {
    if (isLoading) return; // 載入中不可點擊
    onSelect(spec.id, optionId); // 呼叫 Hook 的 selectOption
  },
  [spec.id, onSelect, isLoading]
);
```

**5️⃣ 性能優化**（[Line 18](src/components/SkuSelector/SpecGroup.tsx#L18)）
```tsx
export const SpecGroup = memo(function SpecGroup({...}) {
  // 使用 React.memo 避免不必要的重渲染
  // 只在 props 改變時才重新渲染
});
```

---

## 核心算法

### 1. Lookup Table Pattern（O(1) 查詢）

**檔案位置**：[src/utils/skuLookup.ts](src/utils/skuLookup.ts)

#### 🎯 **為什麼需要 Lookup Table？**

在 SKU 選擇器中，最常見的操作是：**根據用戶規格選擇（黑色 + M + Gore-Tex）快速找到對應的 SKU**。

**❌ 樸素做法的問題**：

```typescript
// 每次都遍歷整個陣列
function findSku(selection) {
  return skuList.find(sku =>
    sku.specs.color === selection.color &&
    sku.specs.size === selection.size &&
    sku.specs.material === selection.material
  );
}
// 時間複雜度：O(N)
```

**問題**：
- 12 個 SKU：每次最多比對 12 次（尚可接受）
- 5000 個 SKU：每次最多比對 5000 次（**嚴重性能問題**）
- 用戶每次切換規格都觸發重新查找

**✅ Lookup Table 解決方案**：

將 SKU 陣列轉換為 **Hash Map** 結構：

```
原始資料（陣列）：
[
  { id: 101, specs: { color: "c1", size: "s1", material: "m1" }, stock: 5 },
  { id: 102, specs: { color: "c1", size: "s1", material: "m2" }, stock: 10 },
  ...
]

↓ 轉換為 Lookup Map

Map {
  "color:c1|material:m1|size:s1" => SKU { id: 101, stock: 5, ... },
  "color:c1|material:m2|size:s1" => SKU { id: 102, stock: 10, ... },
  ...
}
```

**查詢時間複雜度**：`O(1)` ✅
**性能提升**：**100 倍**（測試驗證：[skuLookup.test.ts:172-195](src/__tests__/skuLookup.test.ts#L172-L195)）

---

#### 🔧 **實現步驟**

**步驟 1️⃣：Key 生成算法**（[Line 16-25](src/utils/skuLookup.ts#L16-L25)）

```typescript
export function createSkuKey(
  specs: Record<string, string>,
  specIds: string[]
): string {
  return specIds
    .filter((id) => specs[id] !== undefined)  // ① 過濾存在的規格
    .sort()                                   // ② 字母排序（關鍵！）
    .map((id) => `${id}:${specs[id]}`)        // ③ 組合為 "key:value"
    .join("|");                               // ④ 用 | 連接
}
```

**執行範例**：

```typescript
createSkuKey(
  { color: "c1", size: "s1", material: "m1" },
  ["color", "size", "material"]
)

// Step 1: filter → ["color", "size", "material"]（都存在）
// Step 2: sort → ["color", "material", "size"]（字母排序）
// Step 3: map → ["color:c1", "material:m1", "size:s1"]
// Step 4: join → "color:c1|material:m1|size:s1"
```

**關鍵設計要點**：

- ✅ `.sort()` 確保相同組合產生相同 key（順序無關）
- ✅ 使用 `|` 分隔避免衝突（如 `"c11"` vs `"c1|1"`）
- ✅ `.filter()` 處理部分選擇狀態（如只選了顏色）

---

**步驟 2️⃣：建立 Lookup Map**（[Line 34-46](src/utils/skuLookup.ts#L34-L46)）

```typescript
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
```

**時間複雜度**：

- 建立：`O(N)`（N = SKU 數量，只在初始化時執行一次）
- 查詢：`O(1)`（Hash Map 直接查找）

---

**步驟 3️⃣：O(1) 查詢**（[Line 55-66](src/utils/skuLookup.ts#L55-L66)）

```typescript
export function findSkuBySelection(
  lookupMap: Map<string, SKU>,
  selection: Selection,
  specIds: string[]
): SKU | null {
  // 檢查是否所有規格都已選擇
  const allSelected = specIds.every((id) => selection[id] !== undefined);
  if (!allSelected) return null;

  // 生成 key 並直接查找（O(1)）
  const key = createSkuKey(selection, specIds);
  return lookupMap.get(key) ?? null;
}
```

**查詢範例**：

```typescript
// 用戶選擇：黑色 + S + Gore-Tex
const selection = { color: "c1", size: "s1", material: "m1" };

// Step 1: 生成 key → "color:c1|material:m1|size:s1"
// Step 2: Map.get(key) → 直接取得 SKU { id: 101, stock: 5, ... }
// 耗時：< 0.01ms ✅
```

---

#### 🎨 **在 React Hook 中的應用**

**位置**：[src/hooks/useSkuSelector.ts:27-42](src/hooks/useSkuSelector.ts#L27-L42)

```typescript
export function useSkuSelector(product: Product): UseSkuSelectorReturn {
  // ① 提取規格 ID 陣列（用於生成 key）
  const specIds = useMemo(
    () => product.specs.map((spec) => spec.id),
    [product.specs]
  );

  // ② 建立 Lookup Map（只在初始化時執行一次）
  const skuLookupMap = useMemo(
    () => buildSkuLookupMap(product.skuList, specIds),
    [product.skuList, specIds]
  );

  // ③ 根據用戶選擇查找 SKU（O(1)，只在選擇變化時執行）
  const currentSku = useMemo(
    () => findSkuBySelection(skuLookupMap, selection, specIds),
    [skuLookupMap, selection, specIds]
  );

  // currentSku 現在包含匹配的 SKU 資料或 null
}
```

**優化要點**：

1. **`useMemo` 包裹 `buildSkuLookupMap`**
   - 確保 Map 只建立一次
   - 避免每次 render 都重建（避免浪費計算）

2. **`useMemo` 包裹 `findSkuBySelection`**
   - 只在 `selection` 變化時重新查詢
   - 避免不必要的重複查找

3. **依賴陣列精確控制**
   - `[product.skuList, specIds]`：商品資料變化才重建 Map
   - `[skuLookupMap, selection, specIds]`：選擇變化才重新查詢

---

#### ⚠️ **使用注意事項**

##### 1. Key 生成必須保證一致性

❌ **錯誤做法**（未排序）：

```typescript
// 不同順序可能產生不同 key
{ color: "c1", size: "s1" } → "color:c1|size:s1"
{ size: "s1", color: "c1" } → "size:s1|color:c1"  // 不同的 key！
```

✅ **正確做法**（使用 `.sort()`）：

```typescript
specIds.sort().map(...).join("|")
// 兩種輸入都會產生：color:c1|size:s1
```

**測試驗證**：[skuLookup.test.ts:17-25](src/__tests__/skuLookup.test.ts#L17-L25)

---

##### 2. 必須完整選擇才能查找

```typescript
const allSelected = specIds.every((id) => selection[id] !== undefined);
if (!allSelected) return null;
```

**原因**：

- 部分選擇如 `{ color: "c1", size: "s1" }` 缺少 `material`
- 無法生成完整的 key，會查找失敗
- **設計意圖**：只有選完所有規格才顯示最終 SKU

**測試驗證**：[skuLookup.test.ts:85-90](src/__tests__/skuLookup.test.ts#L85-L90)

---

##### 3. 分隔符選擇避免碰撞

使用 `|` 而非 `-` 或 `_`：

```typescript
// 使用 | 分隔
"color:c1|size:s1"  // 清晰分隔

// 如果使用 - 可能產生歧義
"color:c1-size:s1"  // 如果 optionId 是 "c1-s1" 會混淆
```

---

##### 4. 處理未定義的規格

使用 `.filter()` 過濾未定義的規格：

```typescript
specIds.filter((id) => specs[id] !== undefined)
```

**應用場景**：部分選擇狀態

```typescript
// 用戶只選了顏色
selection = { color: "c1" }

// 生成的 key 只包含已選規格
key = "color:c1"  // 不會包含 "size:undefined"
```

**測試驗證**：[skuLookup.test.ts:27-34](src/__tests__/skuLookup.test.ts#L27-L34)

---

##### 5. 確保 specIds 順序一致

```typescript
const specIds = useMemo(
  () => product.specs.map((spec) => spec.id),
  [product.specs]
);
```

**重要性**：

- `specIds` 必須在整個應用中保持一致
- 建立 Map 和查詢時使用相同的 `specIds`
- 使用 `useMemo` 確保引用穩定

---

##### 6. Map 重建時機

只在以下情況重建：

- ✅ 商品資料變化（`product.skuList` 改變）
- ✅ 規格定義變化（`product.specs` 改變）
- ❌ **不要**在每次 render 時重建
- ❌ **不要**在 selection 變化時重建

---

#### 📊 **性能測試結果**

**測試位置**：[src/\_\_tests\_\_/skuLookup.test.ts:158-214](src/__tests__/skuLookup.test.ts#L158-L214)

| 測試項目 | 資料規模 | 測試結果 | 標準 |
| --- | --- | --- | --- |
| **Map 建立時間** | 5000 SKU | < 100ms | < 100ms ✅ |
| **單次查詢時間** | 5000 SKU | < 0.01ms | < 1ms ✅ |
| **1000 次查詢總時間** | 5000 SKU | < 10ms | < 100ms ✅ |
| **可用性計算時間** | 5000 SKU, 5 層規格 | < 500ms | < 500ms ✅ |

**與樸素遍歷對比**：

| 方法 | 單次查詢時間 | 1000 次查詢總時間 | 性能提升 |
| --- | --- | --- | --- |
| 樸素遍歷（O(N)） | ~0.1ms | ~100ms | - |
| **Lookup Map（O(1)）** | **~0.001ms** | **~1ms** | **100 倍** |

---

### 2. Race Condition 處理

**檔案位置**：[src/hooks/useSkuSelector.ts:62-120](src/hooks/useSkuSelector.ts#L62-L120)

#### 🏁 **問題場景**

```
用戶連續點擊：黑色 → 灰色 → 黑色（500ms 內）

時間線：
t=0ms    → 點擊「黑色」（Request #1）
t=100ms  → 點擊「灰色」（Request #2）
t=200ms  → 點擊「黑色」（Request #3）
t=500ms  → Request #1 完成
t=600ms  → Request #2 完成
t=700ms  → Request #3 完成 ← 應顯示此結果

❌ 問題：如果沒有處理，最終可能顯示 #1 或 #2 的結果
✅ 解決：只採用最後一次請求（#3）的結果
```

#### 🛡️ **解決方案：Request Counter**

```typescript
// 請求計數器 Ref
const requestIdRef = useRef(0);

const selectOption = useCallback(
  async (specId: string, optionId: string) => {
    // 遞增請求 ID
    const currentRequestId = ++requestIdRef.current;

    setIsLoading(true);

    // 模擬 API 請求
    await simulateApiRequest(null, 500);

    // 檢查是否為最新請求
    if (currentRequestId !== requestIdRef.current) {
      return; // 忽略舊請求
    }

    // 更新狀態
    setSelection((prevSelection) => {
      // ... 狀態更新邏輯
    });

    setIsLoading(false);
  },
  [product.specs, product.skuList]
);
```

**運作原理**：
1. 每次點擊時 `requestIdRef.current++`
2. 異步完成後檢查 `currentRequestId === requestIdRef.current`
3. 只有最新的請求才會通過檢查

---

## 專案結構

```
sku-exam/
├── src/
│   ├── types/
│   │   └── sku.ts                 # TypeScript 介面定義
│   ├── utils/
│   │   └── skuLookup.ts           # 核心算法（Lookup Table、可用性計算）
│   ├── hooks/
│   │   └── useSkuSelector.ts      # 業務邏輯 Hook
│   ├── components/
│   │   └── SkuSelector/
│   │       ├── index.tsx          # 主元件
│   │       ├── SpecGroup.tsx      # 規格選項群組
│   │       ├── QuantitySelector.tsx # 數量選擇器
│   │       └── SkuSelector.css    # 樣式
│   ├── data/
│   │   ├── product.ts             # 測試資料（3 層規格 × 12 SKU）
│   │   └── largeMockProduct.ts    # 大型資料集（5 層 × 5000 SKU）
│   ├── __tests__/                 # 單元測試
│   │   ├── skuLookup.test.ts
│   │   └── useSkuSelector.test.ts
│   ├── test/
│   │   └── setup.ts               # Vitest 配置
│   ├── App.tsx                    # 根元件
│   └── main.tsx                   # 入口檔案
├── specs/
│   └── 001-sku-selector/          # Spec Kit 規格文件
│       ├── spec.md                # 功能規格
│       ├── plan.md                # 開發計畫
│       └── checklists/            # 檢查清單
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

---

## 測試

### 執行測試

```bash
# 監聽模式（開發時使用）
npm run test

# 單次執行（CI/CD 使用）
npm run test:run
```

### 測試覆蓋

#### ✅ **算法測試**（[src/\_\_tests\_\_/skuLookup.test.ts](src/__tests__/skuLookup.test.ts)）

- SKU Key 生成正確性
- Lookup Map 建立與查詢
- 庫存可用性計算邏輯
- 大型資料集性能（5000+ SKU）

#### ✅ **Hook 測試**（[src/\_\_tests\_\_/useSkuSelector.test.ts](src/__tests__/useSkuSelector.test.ts)）

- 初始狀態驗證
- 規格選擇狀態變化
- 數量限制邏輯
- 多層規格處理
- Reset 功能
- 非同步操作模擬

---

## Spec Kit 開發流程

本專案採用 **[Spec Kit](https://github.com/specify-kit/specify-kit)** 規格驅動開發流程：

### 📋 **開發步驟**

```
1. 撰寫規格 (specs/001-sku-selector/spec.md)
   ↓
2. 制定開發計畫 (specs/001-sku-selector/plan.md)
   ↓
3. 建立檢查清單 (specs/001-sku-selector/checklists/)
   ↓
4. 實作功能
   ↓
5. 驗證規格符合度
```

### 📂 **規格文件結構**

```
specs/001-sku-selector/
├── spec.md                    # 主規格文件
│   ├── User Scenarios         # 使用者情境
│   ├── Requirements           # 功能需求
│   └── Success Criteria       # 成功標準
├── plan.md                    # 開發計畫
└── checklists/                # 檢查清單
    ├── development.md
    └── testing.md
```

### 🎯 **規格要點**

本專案實現以下規格要求：

- **FR-001**: 動態產生規格選擇區塊（✅ 實現於 [SkuSelector/index.tsx:75](src/components/SkuSelector/index.tsx#L75)）
- **FR-002**: 高亮顯示已選項目（✅ 實現於 [SpecGroup.tsx:38](src/components/SkuSelector/SpecGroup.tsx#L38)）
- **FR-003**: 路徑預判邏輯（✅ 實現於 [skuLookup.ts:77](src/utils/skuLookup.ts#L77)）
- **FR-004**: 自動清除不合法選擇（✅ 實現於 [useSkuSelector.ts:91](src/hooks/useSkuSelector.ts#L91)）
- **FR-005**: 非同步載入狀態（✅ 實現於 [useSkuSelector.ts:67](src/hooks/useSkuSelector.ts#L67)）
- **FR-006**: Race Condition 處理（✅ 實現於 [useSkuSelector.ts:64](src/hooks/useSkuSelector.ts#L64)）
- **FR-007**: O(1) 查詢（✅ 實現於 [skuLookup.ts:34](src/utils/skuLookup.ts#L34)）
- **FR-008**: 業務邏輯封裝 Hook（✅ [useSkuSelector.ts](src/hooks/useSkuSelector.ts)）
- **FR-009**: 完整 TypeScript 定義（✅ [types/sku.ts](src/types/sku.ts)）
- **FR-010**: 單元測試覆蓋（✅ [\_\_tests\_\_/](src/__tests__)）

---

## 技術棧

| 技術 | 版本 | 用途 |
|------|------|------|
| React | 19.2.0 | UI 框架 |
| TypeScript | 5.9.3 | 類型系統 |
| Vite | 7.2.4 | 建置工具 |
| Vitest | 4.0.17 | 測試框架 |
| Testing Library | 16.3.1 | 元件測試工具 |
| ESLint | 9.39.1 | 程式碼檢查 |

---

## 授權

MIT

---

## 參考資源

- [Spec Kit 官方文件](https://github.com/specify-kit/specify-kit)
- [React 官方文件](https://react.dev/)
- [TypeScript 手冊](https://www.typescriptlang.org/docs/)
- [Vitest 指南](https://vitest.dev/guide/)
- [Vite 文件](https://vitejs.dev/)
