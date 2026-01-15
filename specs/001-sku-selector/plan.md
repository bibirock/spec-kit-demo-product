# Implementation Plan: 高擴充性通用規格選擇器 (Generic SKU Selector)

**Branch**: `001-sku-selector` | **Date**: 2026-01-14 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-sku-selector/spec.md`

## Summary

開發一個能動態處理 N 層規格結構的 SKU 選擇器元件，核心功能包括：
1. 動態渲染任意層級規格選項
2. 實作庫存路徑預判邏輯（Path Validation）
3. 使用 Lookup Table 實現 O(1) 查詢效能
4. 處理非同步 Race Condition
5. 提供有庫存/無庫存兩種 UI 狀態

## Technical Context

**Language/Version**: TypeScript 5.9 + React 19  
**Primary Dependencies**: React, Vite  
**Storage**: N/A（純前端，使用 Mock Data）  
**Testing**: Vitest  
**Target Platform**: 現代瀏覽器（Chrome, Firefox, Safari, Edge）  
**Project Type**: single（前端 SPA）  
**Performance Goals**: 5,000+ SKU 資料量下，規格切換延遲 < 100ms  
**Constraints**: 禁止使用 `any`、禁止硬編碼規格名稱/索引  
**Scale/Scope**: 單一商品頁面的 SKU 選擇器元件

## Constitution Check

*GATE: 憲法合規檢查*

| 原則 | 狀態 | 說明 |
|------|------|------|
| I. MVP 優先 | ✅ 通過 | 聚焦核心功能，避免過度設計 |
| II. 型別安全 | ✅ 通過 | 完整 Interface 定義，禁止 `any` |
| III. 功能先行測試隨後 | ✅ 通過 | 先實作功能，再補測試 |
| IV. 效能優化 | ✅ 通過 | Lookup Table + useMemo/useCallback |
| 關注點分離 | ✅ 通過 | Custom Hook 抽離業務邏輯 |
| 通用性設計 | ✅ 通過 | 動態處理任意層級規格 |

## Project Structure

### Documentation (this feature)

```text
specs/001-sku-selector/
├── plan.md              # 本檔案
├── research.md          # Phase 0: 研究筆記
├── data-model.md        # Phase 1: 資料模型
├── quickstart.md        # Phase 1: 快速開始指南
└── contracts/           # Phase 1: API 契約（本專案不適用）
```

### Source Code (repository root)

```text
src/
├── data/
│   └── product.ts           # Mock Data
├── types/
│   └── sku.ts               # TypeScript Interface 定義
├── hooks/
│   └── useSkuSelector.ts    # 核心業務邏輯 Hook
├── utils/
│   └── skuLookup.ts         # Lookup Table 建立工具
├── components/
│   ├── SkuSelector/
│   │   ├── index.tsx        # 主元件
│   │   ├── SpecGroup.tsx    # 規格選項群組
│   │   ├── QuantitySelector.tsx  # 數量選擇器
│   │   └── SkuSelector.css  # 樣式
│   └── ProductModal/
│       ├── index.tsx        # 商品 Modal 容器
│       └── ProductModal.css
├── App.tsx
└── main.tsx

src/__tests__/
├── useSkuSelector.test.ts   # Hook 單元測試
└── skuLookup.test.ts        # 工具函式測試
```

**Structure Decision**: 採用 Single Project 結構，以 `src/` 為根目錄，按功能分類（types、hooks、utils、components）。測試檔案放置於 `src/__tests__/` 目錄。

## Complexity Tracking

> 無違規項目，無需填寫
