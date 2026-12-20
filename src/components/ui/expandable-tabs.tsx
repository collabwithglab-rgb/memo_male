"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { LucideIcon } from "lucide-react";

interface Tab {
  title: string;
  icon: LucideIcon;
  badge?: React.ReactNode;
  type?: never;
}

interface SeparatorItem {
  type: "separator";
  title?: never;
  icon?: never;
}

type TabItem = Tab | SeparatorItem;

interface ExpandableTabsProps {
  tabs: TabItem[];
  className?: string;
  activeColor?: string;
  selected?: number | null;
  onChange?: (index: number | null) => void;
}

const buttonVariants = {
  initial: {
    gap: 0,
    paddingLeft: ".5rem",
    paddingRight: ".5rem",
  },
  animate: (isExpanded: boolean) => ({
    gap: isExpanded ? ".375rem" : 0,
    paddingLeft: isExpanded ? ".75rem" : ".5rem",
    paddingRight: isExpanded ? ".75rem" : ".5rem",
  }),
};

const spanVariants = {
  initial: { width: 0, opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

const transition = { delay: 0.1, type: "spring" as const, bounce: 0, duration: 0.55 };

function TabSeparator() {
  return (
    <div className="mx-1 h-[24px] w-[1.2px] bg-gray-200 dark:bg-neutral-700" aria-hidden="true" />
  );
}

export function ExpandableTabs({
  tabs,
  className,
  activeColor = "text-gray-900 dark:text-white",
  selected = 0,
  onChange,
}: ExpandableTabsProps) {
  const instanceId = React.useId();
  const [internalSelected, setInternalSelected] = React.useState<number | null>(selected);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [tempClickedIndex, setTempClickedIndex] = React.useState<number | null>(null);
  const tempTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (selected !== undefined) {
      setInternalSelected(selected);
    }
  }, [selected]);

  React.useEffect(() => {
    return () => {
      if (tempTimerRef.current) clearTimeout(tempTimerRef.current);
    };
  }, []);

  const handleSelect = (index: number) => {
    setInternalSelected(index);
    onChange?.(index);
    setTempClickedIndex(index);
    if (tempTimerRef.current) clearTimeout(tempTimerRef.current);
    tempTimerRef.current = setTimeout(() => {
      setTempClickedIndex((current) => (current === index ? null : current));
    }, 2500);
  };

  return (
    <nav
      aria-label="Navigazione principale"
      className={cn(
        "flex items-center gap-1 sm:gap-2 max-w-full rounded-2xl border border-gray-200 dark:border-neutral-800 bg-background p-1 shadow-sm overflow-x-auto no-scrollbar",
        className
      )}
    >
      {tabs.map((tab, index) => {
        if (tab.type === "separator") {
          return <TabSeparator key={`separator-${index}`} />;
        }

        const Icon = tab.icon;
        const isSelected = internalSelected === index;
        const isExpanded = hoveredIndex === index || tempClickedIndex === index;

        return (
          <motion.button
            key={tab.title}
            type="button"
            variants={buttonVariants}
            initial={false}
            animate="animate"
            custom={isExpanded}
            onClick={() => handleSelect(index)}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setHoveredIndex(index);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setHoveredIndex(null);
            }}
            transition={transition}
            aria-label={tab.title}
            aria-current={isSelected ? "page" : undefined}
            className={cn(
              "relative flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-300 cursor-pointer shrink-0",
              isSelected
                ? activeColor
                : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
            )}
          >
            {isSelected && (
              <motion.div
                layoutId={`active-tab-indicator-${instanceId}`}
                transition={transition}
                className="absolute inset-0 rounded-xl bg-gray-200 dark:bg-neutral-800"
              />
            )}
            <div className="relative flex items-center justify-center">
              <Icon size={20} className="relative z-10" />
              {tab.badge}
            </div>
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.span
                  variants={spanVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={transition}
                  className="overflow-hidden whitespace-nowrap relative z-10"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </nav>
  );
}
