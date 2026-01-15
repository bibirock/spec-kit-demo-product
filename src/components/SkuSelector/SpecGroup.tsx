import { memo, useCallback } from "react";
import type { Spec, Selection } from "../../types/sku";
import "./SkuSelector.css";

interface SpecGroupProps {
  spec: Spec;
  selection: Selection;
  availabilityMap: Map<string, boolean> | undefined;
  onSelect: (specId: string, optionId: string) => void;
  isLoading: boolean;
}

/**
 * 規格選項群組元件
 *
 * 負責渲染單一規格層的所有選項
 */
export const SpecGroup = memo(function SpecGroup({
  spec,
  selection,
  availabilityMap,
  onSelect,
  isLoading,
}: SpecGroupProps) {
  const handleClick = useCallback(
    (optionId: string) => {
      if (isLoading) return;
      onSelect(spec.id, optionId);
    },
    [spec.id, onSelect, isLoading]
  );

  return (
    <div className="spec-group">
      <div className="spec-label">{spec.name}</div>
      <div className="spec-options">
        {spec.options.map((option) => {
          const isSelected = selection[spec.id] === option.id;
          const isAvailable = availabilityMap?.get(option.id) ?? true;
          const isDisabled = !isAvailable;

          return (
            <button
              key={option.id}
              type="button"
              className={`spec-option ${isSelected ? "selected" : ""} ${
                isDisabled ? "disabled" : ""
              }`}
              onClick={() => handleClick(option.id)}
              disabled={isLoading}
              aria-pressed={isSelected}
              aria-disabled={isDisabled}
            >
              <span
                className={isDisabled && !isSelected ? "strikethrough" : ""}
              >
                {option.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});
