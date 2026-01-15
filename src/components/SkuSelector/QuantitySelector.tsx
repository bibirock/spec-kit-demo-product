import { memo, useCallback } from "react";
import "./SkuSelector.css";

interface QuantitySelectorProps {
  quantity: number;
  maxQuantity: number;
  onQuantityChange: (quantity: number) => void;
  disabled: boolean;
}

/**
 * 數量選擇器元件
 */
export const QuantitySelector = memo(function QuantitySelector({
  quantity,
  maxQuantity,
  onQuantityChange,
  disabled,
}: QuantitySelectorProps) {
  const handleDecrease = useCallback(() => {
    if (quantity > 1) {
      onQuantityChange(quantity - 1);
    }
  }, [quantity, onQuantityChange]);

  const handleIncrease = useCallback(() => {
    if (quantity < maxQuantity) {
      onQuantityChange(quantity + 1);
    }
  }, [quantity, maxQuantity, onQuantityChange]);

  // 無庫存時顯示「已售完」
  if (disabled || maxQuantity === 0) {
    return (
      <div className="quantity-selector sold-out">
        <span className="sold-out-text">已售完</span>
      </div>
    );
  }

  return (
    <div className="quantity-selector">
      <button
        type="button"
        className="quantity-btn"
        onClick={handleDecrease}
        disabled={quantity <= 1}
        aria-label="減少數量"
      >
        −
      </button>
      <span className="quantity-value">{quantity}</span>
      <button
        type="button"
        className="quantity-btn"
        onClick={handleIncrease}
        disabled={quantity >= maxQuantity}
        aria-label="增加數量"
      >
        +
      </button>
    </div>
  );
});
