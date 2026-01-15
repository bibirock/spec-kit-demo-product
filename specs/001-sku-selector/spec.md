# Feature Specification: 高擴充性通用規格選擇器 (Generic SKU Selector)

**Feature Branch**: `001-sku-selector`  
**Created**: 2026-01-14  
**Status**: Draft  
**Input**: 開發一個能動態處理 N 層規格結構、具備庫存路徑預判與高效能的 SKU 選擇器元件

## User Scenarios & Testing *(mandatory)*

### Story #1: 基礎渲染與通用性 (Priority: P1)

> **作為一名使用者，我希望看到根據商品資料動態產生的規格選項，以便進行選擇。**

- **AC1 (Generic Rendering)**: 元件需能讀取 `specs` 陣列長度，動態產生對應層級的選擇區塊。

- **AC2 (No Hardcoding)**: 禁止在程式碼中寫死 `color`, `size` 等欄位名稱或 `specs[0]` 等索引。即使後端回傳 5 層規格，UI 也應自動適應。

### Story #2: 互動邏輯與庫存狀態 (Priority: P1 - 核心考題)

> **作為一名使用者，當我選擇某個規格後，我希望其他選項能即時反映庫存狀態，避免我選到缺貨的組合。**

- **AC1 (State Feedback)**: 已選擇的項目需高亮顯示。

- **AC2 (Path Validation)**: 需實作「路徑預判」邏輯。當選擇某一層後，系統需掃描剩餘 SKU，若某選項在當前條件下**無法組成任何庫存 > 0 的組合**，該選項應被標示為禁用（Disabled / 刪除線）。

   - *詳細邏輯請參閱下方「3. 詳細功能規格 - 庫存連動邏輯」。*

- **AC3 (Reset)**: 若切換上層規格導致下層原本已選的選項變為無庫存，需自動清除下層的不合法選擇。

### Story #3: 非同步體驗與穩定性 (Priority: P2)

> **作為一名使用者，在快速切換規格時，我希望看到的圖片與價格永遠是正確的，不會出現跳動或錯誤。**

- **AC1 (Async Simulation)**: 請模擬 API 請求（`setTimeout` 500ms），在切換規格時顯示 Loading 狀態。

- **AC2 (Race Condition Handling)**: 當使用者在 500ms 內連續點擊不同選項（如：快速切換顏色），需確保 UI 最終只顯示「最後一次選擇」對應的結果，不會被舊的 Request 覆蓋。

### Story #4: 效能優化 (Priority: P2)

> **作為一名開發者，我需要確保元件在處理大量資料（5,000+ SKU）時，操作依然流暢。**

- **AC1 (Algorithm)**: 請設計高效的搜尋機制。避免在每次 Render Cycle 中使用高複雜度（O(N) 或 O(N^2)）的陣列搜尋。

- **AC2 (Memoization)**: 善用 `useMemo`, `useCallback` 避免不必要的重渲染。

### Story #5: 程式碼品質與測試 (Priority: P3)

> **作為一名團隊成員，我需要高維護性的程式碼與測試保護。**

- **AC1 (Separation of Concerns)**: 將邏輯抽離為 Custom Hook (e.g., `useSkuSelector`)，UI 層只負責顯示。

- **AC2 (TypeScript)**: 定義完整的 Interface，嚴禁使用 `any`。

- **AC3 (Unit Test)**: 使用 Vitest/Jest 針對核心邏輯（規格選擇後的狀態變化、庫存判斷）撰寫至少 2 個單元測試。

---

### Edge Cases

- **所有 SKU 皆無庫存**：當商品所有組合庫存皆為 0 時，應顯示「已售完」提示，所有選項皆標示為禁用，按鈕改為「貨到通知我」
- **單一規格層級**：當商品只有 1 層規格時，元件應正常運作
- **空規格資料**：當 `specs` 為空陣列時，應顯示適當的錯誤或空狀態
- **快速連續點擊**：使用者在 Loading 期間連續點擊不同選項，UI 不應閃爍或顯示錯誤資料
- **部分規格組合不存在**：並非所有規格組合都有對應 SKU 時，應正確處理
- **購買數量上限**：數量選擇器不可超過當前 SKU 庫存數量

## UI 規格

### 有庫存狀態
- 顯示商品圖片（根據選擇的 SKU）
- 顯示商品名稱與價格
- 規格選擇區塊（動態產生）
- 數量選擇器（+/- 按鈕，最小 1，最大為當前 SKU 庫存）
- 底部操作列：左側為數量選擇器，右側為「加入購物車」按鈕（紅色背景）

### 無庫存狀態
- 規格選項顯示刪除線（禁用）
- 數量選擇器區域改為顯示「已售完」文字
- 「加入購物車」按鈕改為「貨到通知我」（紅色背景）

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系統必須根據 `specs` 陣列動態產生對應數量的規格選擇區塊
- **FR-002**: 系統必須在使用者選擇規格時，高亮顯示已選項目
- **FR-003**: 系統必須實作路徑預判邏輯，標示無法組成有庫存組合的選項為禁用
- **FR-004**: 系統必須在上層規格變更時，自動清除下層不合法的已選項目
- **FR-005**: 系統必須在規格切換時模擬 500ms 非同步請求並顯示 Loading 狀態
- **FR-006**: 系統必須正確處理 Race Condition，確保 UI 顯示最後一次選擇的結果
- **FR-007**: 系統必須使用 Lookup Table 實現 O(1) 時間複雜度的 SKU 查詢
- **FR-008**: 系統必須將業務邏輯封裝於 Custom Hook，與 UI 層分離
- **FR-009**: 系統必須定義完整的 TypeScript Interface，禁止使用 `any`
- **FR-010**: 系統必須包含至少 2 個單元測試覆蓋核心邏輯

### Key Entities

- **Product（商品）**：包含商品基本資訊（id, title, basePrice）、規格定義（specs）、SKU 清單（skuList）
- **Spec（規格層）**：定義單一規格維度（如顏色、尺寸），包含 id、name、options
- **SpecOption（規格選項）**：單一規格值（如「極夜黑」），包含 id、name
- **SKU（庫存單位）**：特定規格組合的商品實體，包含 id、specs（規格組合）、stock、price、image
- **Selection（已選規格）**：使用者當前選擇的規格組合，以 specId 為 key、optionId 為 value

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 使用者可在 1 秒內完成單次規格選擇並看到即時回饋
- **SC-002**: 元件能正確處理 3 層以上規格結構，無需修改程式碼
- **SC-003**: 在 5,000+ SKU 資料量下，規格切換操作延遲低於 100ms
- **SC-004**: 快速連續點擊（500ms 內 3 次以上）後，UI 最終顯示正確的最後選擇結果
- **SC-005**: 所有單元測試通過率 100%
- **SC-006**: TypeScript 編譯無錯誤，無 `any` 型別使用

## Assumptions

- 商品資料格式符合提供的 Mock Data 結構
- 規格選擇順序由 `specs` 陣列順序決定（第一項為最上層）
- 庫存判斷以 `stock > 0` 為有貨標準
- 非同步模擬使用 `setTimeout` 500ms，實際專案會替換為真實 API
- 測試框架使用 Vitest（與 Vite 整合）
