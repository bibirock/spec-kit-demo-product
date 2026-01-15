import { useCallback } from "react";
import type { Product } from "../../types/sku";
import { useSkuSelector } from "../../hooks/useSkuSelector";
import { SpecGroup } from "./SpecGroup";
import { QuantitySelector } from "./QuantitySelector";
import "./SkuSelector.css";

interface SkuSelectorProps {
  product: Product;
}

/**
 * SKU 選擇器主元件
 *
 * 負責組合所有子元件並處理商品選擇流程
 */
export function SkuSelector({ product }: SkuSelectorProps) {
  const {
    selection,
    currentSku,
    availabilityMap,
    isLoading,
    quantity,
    selectOption,
    setQuantity,
  } = useSkuSelector(product);

  // 判斷是否完成所有規格選擇
  const isComplete = product.specs.every(
    (spec) => selection[spec.id] !== undefined
  );

  // 判斷當前 SKU 是否有庫存
  const hasStock = currentSku !== null && currentSku.stock > 0;

  // 顯示的價格（有選擇 SKU 則顯示 SKU 價格，否則顯示基礎價格）
  const displayPrice = currentSku?.price ?? product.basePrice;

  // 顯示的圖片
  const displayImage = currentSku?.image ?? "https://placehold.co/600x400";

  // 加入購物車處理
  const handleAddToCart = useCallback(() => {
    if (!currentSku || !hasStock) return;

    alert(
      `已加入購物車！\n商品：${product.title}\n數量：${quantity}\n價格：NT$${
        currentSku.price * quantity
      }`
    );
  }, [currentSku, hasStock, product.title, quantity]);

  // 貨到通知處理
  const handleNotifyMe = useCallback(() => {
    alert("已設定貨到通知！當商品有貨時將通知您。");
  }, []);

  return (
    <div className="sku-selector-wrapper">
      <div className="sku-selector">
        {/* 商品資訊 */}
        <div className="product-header">
          <img
            src={displayImage}
            alt={product.title}
            className="product-image"
          />
          <div className="product-info">
            <h2 className="product-title">{product.title}</h2>
            <p className="product-price">NT${displayPrice.toLocaleString()}</p>
          </div>
        </div>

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

        {/* 底部操作區 */}
        <div className="action-bar">
          <QuantitySelector
            quantity={quantity}
            maxQuantity={currentSku?.stock ?? 0}
            onQuantityChange={setQuantity}
            disabled={!isComplete || !hasStock}
          />

          {/* 根據庫存狀態顯示不同按鈕 */}
          {isComplete && !hasStock ? (
            <button
              type="button"
              className="action-btn primary"
              onClick={handleNotifyMe}
            >
              貨到通知我
            </button>
          ) : (
            <button
              type="button"
              className="action-btn primary"
              onClick={handleAddToCart}
              disabled={!isComplete || !hasStock}
            >
              加入購物車
            </button>
          )}
        </div>
      </div>

      {/* Loading 遮罩 */}
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
        </div>
      )}
    </div>
  );
}

export default SkuSelector;
