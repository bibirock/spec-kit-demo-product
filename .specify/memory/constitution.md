<!--
================================================================================
Sync Impact Report
================================================================================
Version change: 0.0.0 → 1.0.0 (MAJOR - 初始版本)

Modified principles: N/A (初始建立)

Added sections:
  - I. MVP 優先 (MVP-First)
  - II. 型別安全 (Type Safety)
  - III. 功能先行測試隨後 (Feature-First, Test-Follow)
  - IV. 效能優化 (Performance Optimization)
  - 開發工作流程
  - 技術約束

Removed sections: N/A

Templates requiring updates:
  - ✅ plan-template.md (無需更新 - 通用模板)
  - ✅ spec-template.md (無需更新 - 通用模板)
  - ✅ tasks-template.md (無需更新 - 通用模板)

Follow-up TODOs: 無
================================================================================
-->

# SKU 選擇器專案憲法

## 核心原則

### I. MVP 優先 (MVP-First)

每個功能開發皆以**最小可行產品 (Minimum Viable Product)** 為導向：

- **必須 (MUST)** 先完成核心功能，再考慮優化與擴充
- **必須 (MUST)** 避免過度設計 (Over-engineering)，只實作當前需求
- **必須 (MUST)** 保持程式碼簡潔，遵循 YAGNI 原則 (You Aren't Gonna Need It)
- **禁止 (MUST NOT)** 為假設性的未來需求預先建立複雜架構

**理由**：考題時間有限（40 分鐘），必須優先交付可運作的核心功能。

### II. 型別安全 (Type Safety)

所有程式碼皆須符合 TypeScript 嚴格型別要求：

- **必須 (MUST)** 為所有資料結構定義完整的 Interface / Type
- **嚴禁 (MUST NOT)** 使用 `any` 型別，無任何例外
- **必須 (MUST)** 善用泛型 (Generics) 建立可複用且型別安全的工具函式
- **應該 (SHOULD)** 優先使用 `unknown` 配合型別守衛 (Type Guard) 取代 `any`

**理由**：型別安全能在編譯時期捕捉錯誤，減少運行時問題。

### III. 功能先行測試隨後 (Feature-First, Test-Follow)

採用功能導向開發策略：

- **必須 (MUST)** 先完成功能實作並確認可運作
- **必須 (MUST)** 在功能穩定後撰寫單元測試
- **必須 (MUST)** 測試覆蓋核心邏輯（規格選擇狀態變化、庫存判斷）
- **必須 (MUST)** 至少撰寫 2 個單元測試 (使用 Vitest)
- **應該 (SHOULD)** 將邏輯抽離至 Custom Hook 以利測試

**理由**：時間限制下，先確保功能交付，再補充測試保護。

### IV. 效能優化 (Performance Optimization)

元件須具備高效能表現：

- **必須 (MUST)** 使用 `useMemo` 快取計算結果，避免重複運算
- **必須 (MUST)** 使用 `useCallback` 穩定函式參考，避免子元件不必要的重渲染
- **必須 (MUST)** 建立 Lookup Table (Map) 將查詢時間複雜度降至 O(1)
- **禁止 (MUST NOT)** 在每次 Render Cycle 中使用 O(N) 或 O(N²) 的陣列搜尋
- **應該 (SHOULD)** 能處理 5,000+ SKU 資料量時仍保持流暢

**理由**：大量 SKU 資料下必須維持良好的使用者體驗。

## 開發工作流程

### 關注點分離 (Separation of Concerns)

- **必須 (MUST)** 將業務邏輯抽離為 Custom Hook（如 `useSkuSelector`）
- **必須 (MUST)** UI 層只負責顯示，不包含業務邏輯
- **必須 (MUST)** 型別定義獨立存放於 `types/` 目錄
- **應該 (SHOULD)** 工具函式獨立存放於 `utils/` 目錄

### 通用性設計 (Generic Design)

- **必須 (MUST)** 元件能動態處理任意層級的規格資料
- **嚴禁 (MUST NOT)** 在程式碼中寫死欄位名稱（如 `color`, `size`）
- **嚴禁 (MUST NOT)** 使用硬編碼索引（如 `specs[0]`）
- **必須 (MUST)** 即使後端回傳 5 層規格，UI 也應自動適應

## 技術約束

### 技術堆疊

| 項目 | 技術選型 |
|------|----------|
| 框架 | React 19 + TypeScript |
| 建構工具 | Vite |
| 測試框架 | Vitest |
| 樣式 | CSS (原生) |

### 語言規範

- **必須 (MUST)** 所有使用者介面文字使用**正體中文**
- **必須 (MUST)** 程式碼註解使用正體中文或英文
- **應該 (SHOULD)** 變數/函式命名使用有意義的英文

## 治理

本憲法為專案開發的最高準則：

- 所有程式碼變更皆須符合上述原則
- 複雜度增加須於 Pull Request 中說明理由
- 憲法修訂須記錄變更內容並更新版本號

### 版本規則

- **MAJOR**：原則移除或重新定義（不相容變更）
- **MINOR**：新增原則或章節、重大擴充指引
- **PATCH**：用語澄清、錯字修正、非語意性調整

**Version**: 1.0.0 | **Ratified**: 2026-01-14 | **Last Amended**: 2026-01-14
