"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

import ScrollLock from "@/components/common/ScrollLock";
export type SelectOption = {
  value: string;
  label: string;
  /** Shorter text for the closed trigger (the menu still shows `label`). */
  triggerLabel?: string;
  disabled?: boolean;
};

type SelectProps = {
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  id?: string;
  name?: string;
  title?: string;
  disabled?: boolean;
  size?: "default" | "compact";
  appearance?: "light" | "dark";
  chevronVariant?: "default" | "figma";
  className?: string;
  menuClassName?: string;
  placement?: "auto" | "bottom" | "top";
  style?: CSSProperties;
  "aria-label"?: string;
};

type MenuPosition = { left: number; top: number; width: number; maxHeight: number };

export default function Select({
  value,
  options,
  onValueChange,
  id,
  name,
  title,
  disabled = false,
  size = "default",
  appearance = "light",
  chevronVariant = "default",
  className = "",
  menuClassName = "",
  placement = "auto",
  style,
  "aria-label": ariaLabel,
}: SelectProps) {
  const generatedId = useId();
  const listboxId = `${generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const toolbarMenu = size === "compact" && appearance === "dark";
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selectedOption = options.find((option) => option.value === value);

  const getEnabledIndex = (start: number, direction: 1 | -1) => {
    if (!options.length) return -1;
    let index = start;
    for (let count = 0; count < options.length; count += 1) {
      if (index >= options.length) index = 0;
      if (index < 0) index = options.length - 1;
      if (!options[index].disabled) return index;
      index += direction;
    }
    return -1;
  };

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 12;
    // Toolbar menus hug their options (never narrower than the trigger); others keep a 180px floor.
    const width = toolbarMenu
      ? rect.width
      : Math.min(Math.max(rect.width, 180), window.innerWidth - margin * 2);
    const renderedWidth = toolbarMenu ? Math.max(width, menuRef.current?.offsetWidth || 0) : width;
    const viewportLeft = Math.min(Math.max(margin, rect.left), window.innerWidth - renderedWidth - margin);
    const belowSpace = window.innerHeight - rect.bottom - margin;
    const aboveSpace = rect.top - margin;
    const computedHeight = Math.min(Math.max(options.length * 44 + 16, 96), 288);
    const openAbove =
      placement === "top"
        ? true
        : placement === "bottom"
        ? false
        : belowSpace < computedHeight && aboveSpace > belowSpace;
    const maxHeight = Math.max(96, Math.min(288, openAbove ? aboveSpace : belowSpace));
    // Use document coordinates so the portaled menu travels with the page
    // instead of staying fixed to the viewport while its trigger scrolls.
    // If opening above, calculate top based on actual rendered menu height instead of fixed maxHeight
    const menuRenderHeight = menuRef.current?.offsetHeight || computedHeight;
    const top = openAbove
      ? rect.top + window.scrollY - menuRenderHeight - 8
      : rect.bottom + window.scrollY + 8;
    setPosition({ left: viewportLeft + window.scrollX, top, width, maxHeight });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    // After portal is rendered, re-measure exact menu height if opening above
    const rafId = requestAnimationFrame(() => {
      updatePosition();
    });
    const handleResize = () => updatePosition();
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    // Capture phase: still closes when the tap lands inside a container that stops
    // propagation (e.g. the Design Studio floating toolbar opening another menu).
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(`${listboxId}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, listboxId, open]);

  const openMenu = (initialIndex = selectedIndex) => {
    setActiveIndex(getEnabledIndex(initialIndex, 1));
    setOpen(true);
  };

  const selectOption = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onValueChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!open) {
        openMenu(direction === 1 ? selectedIndex : getEnabledIndex(selectedIndex - 1, -1));
      } else {
        setActiveIndex((current) => getEnabledIndex(current + direction, direction));
      }
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && !open) {
      event.preventDefault();
      openMenu();
      return;
    }
    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(getEnabledIndex(0, 1));
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(getEnabledIndex(options.length - 1, -1));
    } else if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      selectOption(activeIndex);
    }
  };

  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
        title={title}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`flex min-w-0 items-center justify-between border text-left shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
          size === "compact" ? "h-7 gap-1.5 rounded-lg px-2 text-[11px]" : "h-10 gap-3 rounded-xl px-3.5 text-sm"
        } ${
          appearance === "dark"
            ? "border-slate-700 bg-[#0F172A] text-slate-100 hover:border-slate-500 focus-visible:border-blue-400 focus-visible:ring-blue-400/30"
            : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 focus-visible:border-[#245FD4] focus-visible:ring-[#245FD4]/20"
        } ${className}`}
        style={style}
      >
        <span className="min-w-0 flex-1 truncate">{selectedOption?.triggerLabel ?? selectedOption?.label ?? value}</span>
        {chevronVariant === "figma" ? (
          <svg
            className={`h-2 w-2.5 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            viewBox="0 0 10 8"
            aria-hidden="true"
          >
            <path
              d="M5.25937 7.86158L9.96174 0.393843C9.99186 0.345958 10.0047 0.290929 9.99847 0.236282C9.99225 0.181635 9.96728 0.13004 9.92698 0.0885544C9.88668 0.0470681 9.83302 0.0177164 9.77333 0.00451565C9.65741 -0.0211248 9.55611 0.0662699 9.48627 0.162283L8.7384 1.19041C6.89212 3.72857 3.10735 3.72864 1.26096 1.19056L0.513115 0.162547C0.443403 0.0667195 0.342239 -0.0204105 0.226544 0.0052247C0.166977 0.0184236 0.113414 0.0477104 0.0731573 0.0890946C0.0329008 0.130479 0.00790882 0.181947 0.00158691 0.236483C-0.00473404 0.291018 0.00792217 0.345968 0.0378323 0.393843L4.7402 7.86158C4.76622 7.9026 4.80396 7.93672 4.84957 7.96046C4.89517 7.9842 4.94701 7.9967 4.99979 7.9967C5.05257 7.9967 5.1044 7.9842 5.15001 7.96046C5.19561 7.93672 5.23335 7.93672 5.25937 7.86158Z"
              fill="#022977"
            />
          </svg>
        ) : (
          <svg
            className={`h-4 w-4 shrink-0 text-slate-500 opacity-70 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {/* Dark compact selects live in the studio toolbar: match its menu row sizing. */}
      {open && position && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
          className={`z-[70] overflow-y-auto border shadow-xl ${toolbarMenu ? "rounded-lg p-1" : "rounded-xl p-1.5"} animate-in fade-in zoom-in-95 duration-100 ${
            appearance === "dark"
              ? "border-slate-700 bg-[#0F172A] ring-1 ring-slate-950/30"
              : "border-slate-200 bg-white ring-1 ring-slate-950/5"
          } ${menuClassName}`}
            style={{
              position: "absolute",
              left: position.left,
              top: position.top,
              ...(toolbarMenu
                ? { minWidth: position.width, width: "max-content", maxWidth: `calc(100vw - 24px)` }
                : { width: position.width }),
              maxHeight: position.maxHeight,
            }}
          >
            <ScrollLock />
            {options.map((option, index) => {
              const selected = option.value === value;
              const active = index === activeIndex;
              return (
                <div
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  onMouseMove={() => !option.disabled && setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectOption(index)}
                  className={`flex cursor-pointer items-center justify-between transition-colors ${
                    toolbarMenu ? "gap-2 rounded px-2.5 py-1.5 text-xs" : "min-h-9 gap-3 rounded-lg px-3 py-2 text-sm"
                  } ${
                    option.disabled
                      ? "cursor-not-allowed text-slate-400"
                      : appearance === "dark"
                      ? active
                        ? `bg-[#245FD4] text-white ${toolbarMenu ? "font-bold" : "font-semibold"}`
                        : "text-slate-200 hover:bg-slate-800"
                      : active
                        ? "bg-blue-50 text-[#1243A3]"
                        : "text-slate-700 hover:bg-blue-50/80"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {selected && (
                    <svg className={`${toolbarMenu ? "h-3 w-3" : "h-4 w-4"} shrink-0 ${appearance === "dark" ? "text-white" : "text-[#245FD4]"}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
