"use client";

import { Switch } from "@headlessui/react";
import { cn } from "@/utils/cn";

interface IosSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  /** 覆寫外框軌道（Switch root）的 Tailwind 樣式 */
  className?: string;
  /** 覆寫滑塊圓球（Thumb）的 Tailwind 樣式 */
  thumbClassName?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  className,
  thumbClassName,
}: IosSwitchProps) {
  return (
    <Switch
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      className={cn(
        "group relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-0.75",
        "border-2 border-transparent transition-colors duration-200 ease-in-out",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? "bg-primary"
          : "bg-surface-container-highest ring-1 ring-inset ring-outline-variant/60",
        className,
      )}
    >
      {label && <span className="sr-only">{label}</span>}
      <span
        aria-hidden="true"
        className={cn(
          "transition-[flex-grow] duration-200 ease-in-out",
          checked ? "grow" : "grow-0",
        )}
      />

      {/* 滑塊圓球：完全不需要 left / translate，永遠乖乖待在軌道內 */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block h-[27px] w-[27px] shrink-0 rounded-full",
          "bg-surface-container-lowest shadow-sm",
          thumbClassName,
        )}
      />
    </Switch>
  );
}
