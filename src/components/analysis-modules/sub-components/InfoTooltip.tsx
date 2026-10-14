import { Info, X } from "lucide-react";
import type React from "react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

export interface InfoTooltipProps {
  title: string;
  description: string;
  badge?: string | null;
  bullets?: string[];
  align?: "left" | "right" | "center";
  className?: string;
  buttonClassName?: string;
}

const EMPTY_BULLETS: string[] = [];

const emptyUnsubscribe = () => null;
const emptySubscribe = () => emptyUnsubscribe;

const useIsMounted = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

const getAlignStyles = (
  align: "left" | "right" | "center"
): React.CSSProperties => {
  if (align === "right") {
    return { transform: "translateX(-100%)" };
  }
  if (align === "center") {
    return { transform: "translateX(-50%)" };
  }
  return { transform: "translateX(0)" };
};

const InfoTooltip = ({
  title,
  description,
  badge = null,
  bullets = EMPTY_BULLETS,
  align = "left",
  className = "",
  buttonClassName = "",
}: InfoTooltipProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const isMounted = useIsMounted();
  const [isPositioned, setIsPositioned] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState<{ top: number; left: number }>({
    left: 0,
    top: 0,
  });

  const calculatePosition = useCallback(() => {
    if (!triggerRef.current) {
      return null;
    }
    const rect = triggerRef.current.getBoundingClientRect();
    const { scrollY, scrollX } = window;

    let targetLeft = rect.left + scrollX;
    if (align === "right") {
      targetLeft = rect.right + scrollX;
    } else if (align === "center") {
      targetLeft = rect.left + scrollX + rect.width / 2;
    }

    return {
      left: targetLeft,
      top: rect.bottom + scrollY + 8,
    };
  }, [align]);

  // Handle external clicks, scroll & resize updates
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleUpdate = () => {
      const pos = calculatePosition();
      if (pos) {
        setCoords(pos);
      }
    };

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const { target } = event;
      if (
        target instanceof Node &&
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        tooltipRef.current &&
        !tooltipRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    window.addEventListener("scroll", handleUpdate, true);
    window.addEventListener("resize", handleUpdate);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("scroll", handleUpdate, true);
      window.removeEventListener("resize", handleUpdate);
    };
  }, [isOpen, calculatePosition]);

  const alignStyles = getAlignStyles(align);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen) {
      const pos = calculatePosition();
      if (pos) {
        setCoords(pos);
        setIsPositioned(true);
      }
    }
    setIsOpen((prev) => !prev);
  };

  const renderTooltipContent = () => (
    <div
      ref={tooltipRef}
      role="tooltip"
      style={{
        left: `${coords.left}px`,
        position: "absolute",
        top: `${coords.top}px`,
        ...alignStyles,
      }}
      className={`z-9999 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white/98 p-4 text-left shadow-2xl backdrop-blur-md transition-opacity duration-150 sm:w-84 ${
        isPositioned ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      {/* Header */}
      <div className="mb-2 flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex flex-col items-start gap-1">
          {title && (
            <span className="font-heading text-xs font-bold text-slate-900 sm:text-sm">
              {title}
            </span>
          )}
          {badge && (
            <span className="self-start rounded-full border border-cyan-100 bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-[#006875]">
              {badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close tooltip"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Description */}
      {description && (
        <p className="text-xs leading-relaxed font-normal text-slate-600">
          {description}
        </p>
      )}

      {/* Bullets */}
      {bullets.length > 0 && (
        <ul className="mt-2.5 flex flex-col gap-1.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-1.5 leading-snug">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#006875]" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-label={title ? `Information about ${title}` : "More information"}
        className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#006875] focus:ring-2 focus:ring-[#006875]/30 focus:outline-hidden ${
          isOpen ? "bg-cyan-50 text-[#006875]" : ""
        } ${buttonClassName}`}
      >
        <Info className="h-4 w-4" />
      </button>

      {isOpen &&
        isMounted &&
        createPortal(renderTooltipContent(), document.body)}
    </div>
  );
};

export default InfoTooltip;
