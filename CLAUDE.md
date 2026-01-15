# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Generic SKU Selector Component** - a production-grade, enterprise-level e-commerce product specification selector built with React 19 + TypeScript + Vite. It dynamically handles multi-level product specifications (colors, sizes, materials, etc.) with intelligent inventory path prediction and O(1) SKU lookup performance.

## Commands

### Development
```bash
npm run dev         # Start development server with HMR
npm run build       # Type-check with tsc and build for production
npm run preview     # Preview production build locally
npm run lint        # Run ESLint checks
```

### Testing
```bash
npm run test        # Run tests in watch mode (interactive)
npm run test:run    # Run all tests once (CI mode)
```

**Testing Notes:**
- Uses Vitest with jsdom environment
- Setup file: `src/test/setup.ts` (auto-imported)
- Use `vi.useFakeTimers()` for async operation testing
- Use `renderHook` from `@testing-library/react` for hook testing

## Architecture

### Data Flow Pattern

```
Product Data → useSkuSelector Hook → SkuSelector Component
                     ↓
              skuLookup Utils (O(1) algorithms)
```

**Key Flow:**
1. Product data defines N-layer specification hierarchy (specs + skuList)
2. `useSkuSelector` hook manages selection state and business logic
3. `skuLookup` utilities provide O(1) SKU lookup and availability calculation
4. Components render UI based on hook state

### Core Algorithm: Lookup Table Pattern

**Location:** `src/utils/skuLookup.ts`

The system uses a **Map-based lookup table** for O(1) SKU retrieval:

```typescript
// Composite key: "color:c1|material:m1|size:s1" (alphabetically sorted spec IDs)
buildSkuLookupMap(skuList, specIds) → Map<compositeKey, SKU>
findSkuBySelection(map, selection, specIds) → SKU | undefined
```

**Why this matters:** With 5000+ SKU combinations, linear search is too slow. This pattern enables instant lookups regardless of dataset size.

### Inventory Path Prediction

**Location:** `src/utils/skuLookup.ts` - `calculateAvailability()`

The system predicts which specification options lead to available stock:

```
For each spec layer:
  For each option:
    Test: Does any SKU match (currentSelection + this option) AND has stock > 0?
    Mark option as available/disabled
```

This creates the **strikethrough effect** on unavailable options before the user even clicks them.

### Race Condition Handling

**Location:** `src/hooks/useSkuSelector.ts` - `selectOption()`

User clicks are asynchronous (simulating API calls). The system uses a **request counter pattern**:

```typescript
requestIdRef.current++;  // Increment on each request
const currentRequestId = requestIdRef.current;
await simulateApiRequest();
if (currentRequestId !== requestIdRef.current) return; // Ignore stale responses
```

This ensures only the latest user action's result is applied to state.

## File Structure

```
src/
├── types/sku.ts                 # Core TypeScript interfaces (Product, Spec, SKU, Selection)
├── hooks/useSkuSelector.ts      # Business logic hook (state, selection, availability)
├── utils/skuLookup.ts           # Algorithm implementations (lookup, availability)
├── components/
│   └── SkuSelector/
│       ├── index.tsx            # Main container component
│       ├── SpecGroup.tsx        # Spec option button group (memoized)
│       ├── QuantitySelector.tsx # Quantity input with ± buttons (memoized)
│       └── SkuSelector.css      # Component styles
├── data/
│   ├── product.ts               # Mock product (3 layers: 12 SKU)
│   └── largeMockProduct.ts      # Performance test data (5 layers: 5000 SKU)
├── __tests__/                   # Unit tests mirroring src structure
└── test/setup.ts                # Vitest configuration
```

## TypeScript Standards

- **Strict mode enabled** - all type checks enforced
- **NO `any` type** - explicitly prohibited per specification
- **Complete type definitions** - all interfaces in `src/types/sku.ts`
- All functions must have explicit return types
- All parameters must have explicit types

## React Patterns

### Hook Architecture
Business logic is isolated in custom hooks (`useSkuSelector`), never embedded in components.

### Performance Optimization
- `useMemo()` for expensive calculations (lookup map, availability map)
- `useCallback()` for event handlers passed to child components
- `memo()` on `SpecGroup` and `QuantitySelector` to prevent unnecessary re-renders
- Lookup table pattern prevents O(N) array searches

### State Management
No external state library (Redux, Zustand, etc.). All state managed via:
- Custom hook (`useSkuSelector`)
- React's built-in `useState`, `useMemo`, `useCallback`, `useRef`

## Key Implementation Details

### Dynamic Specification Handling
The system **does not hardcode** specification layers. It reads spec structure from product data and works with 1-N layers:
- `ProductData` in `src/data/product.ts`: 3 layers (color × size × material)
- `largeProduct5000` in `src/data/largeMockProduct.ts`: 5 layers (10 × 10 × 5 × 2 × 5)

When implementing features:
- Never assume fixed spec names like "color" or "size"
- Iterate over `product.specs` array
- Use `spec.id` as the dynamic key

### Selection Validation & Cascade (AC3)
When a user changes an upper-layer selection (e.g., color), the system may auto-clear lower-layer selections (e.g., size) if the new combination has no stock. This is implemented in `useSkuSelector.selectOption()`.

### Stock Status Rendering
- **Has Stock**: Show product image, price, "Add to Cart" button
- **No Stock**: Show placeholder image, base price, "Notify Me" button
- **Partial Selection**: Some options disabled (strikethrough), others available

## Testing Strategy

### What to Test
1. **Algorithm tests** (`skuLookup.test.ts`):
   - SKU key generation
   - Lookup map creation
   - Availability calculation
   - Performance with 5000+ SKU dataset

2. **Hook tests** (`useSkuSelector.test.ts`):
   - Initial state validation
   - Selection state changes
   - Quantity limits
   - Multi-layer specification handling
   - Reset functionality
   - Async operation simulation (race conditions)

### Testing Patterns
```typescript
// Setup for async tests
beforeEach(() => vi.useFakeTimers());

// Hook testing
const { result } = renderHook(() => useSkuSelector(ProductData));

// Simulate async operations
await act(async () => {
  result.current.selectOption("color", "c1");
  vi.advanceTimersByTime(500); // Advance fake timers
});

// Assertions
expect(result.current.selection).toEqual({ color: "c1" });
```

## Common Development Tasks

### Adding a New Specification Layer
1. Update mock data in `src/data/product.ts` or `src/data/largeMockProduct.ts`
2. Add new spec to `product.specs` array
3. Add corresponding property to all SKU `specs` objects
4. No code changes needed - system is fully dynamic

### Modifying Lookup Algorithm
1. Edit `src/utils/skuLookup.ts`
2. Run `npm run test:run` to verify all algorithm tests pass
3. Test with large dataset (`largeProduct5000`) to verify performance

### Changing Selection Logic
1. Edit `src/hooks/useSkuSelector.ts`
2. Update hook tests in `src/__tests__/useSkuSelector.test.ts`
3. Verify SpecGroup and QuantitySelector components still work correctly

## Specifications Reference

The original feature specification is in `specs/001-sku-selector/`. Key documents:
- `requirement.md`: Business requirements and acceptance criteria
- `interface.md`: UI behavior specifications
- `code_spec.md`: Technical implementation requirements
- `demo.md`: Visual examples and edge cases

If unclear about behavior, refer to these specifications first.
