'use client';

import { useState, useRef, useEffect, ReactNode, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';

export function Switch({
  checked,
  onChange,
  label = 'Attiva o disattiva impostazione',
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 -mr-1 cursor-pointer focus:outline-none group shrink-0"
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 ${
          checked ? 'bg-accent' : 'bg-gray-200 dark:bg-neutral-700'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5 bg-white' : 'translate-x-0 bg-white dark:bg-black'
          }`}
        />
      </span>
    </button>
  );
}

export function CustomSelect({
  value,
  onChange,
  options,
  className = '',
  ariaLabel,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string; icon?: ReactNode }[];
  className?: string;
  ariaLabel?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selectedOption = options[selectedIndex] || options[0];
  const effectiveLabel = ariaLabel || selectedOption?.label || 'Seleziona opzione';

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(selectedIndex);
      } else {
        setFocusedIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(selectedIndex);
      } else {
        setFocusedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }

    if (e.key === 'Home' && isOpen) {
      e.preventDefault();
      setFocusedIndex(0);
      return;
    }

    if (e.key === 'End' && isOpen) {
      e.preventDefault();
      setFocusedIndex(options.length - 1);
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && isOpen && focusedIndex >= 0) {
      e.preventDefault();
      const opt = options[focusedIndex];
      if (opt) {
        onChange(opt.value);
      }
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Select nativo su mobile per ergonomia OS */}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="md:hidden absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        aria-label={effectiveLabel}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setIsOpen((prev) => {
            const next = !prev;
            if (next) setFocusedIndex(selectedIndex);
            return next;
          });
        }}
        onKeyDown={handleTriggerKeyDown}
        aria-label={effectiveLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        className="w-full flex items-center justify-between gap-3 bg-gray-100 dark:bg-neutral-800 border border-transparent rounded-lg px-3 py-2.5 sm:py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors hover:bg-gray-200 dark:hover:bg-neutral-700 cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          {selectedOption?.icon && (
            <span className="text-base leading-none shrink-0" aria-hidden="true">
              {selectedOption.icon}
            </span>
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={listboxId}
            role="listbox"
            aria-label={effectiveLabel}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
            className="hidden md:block absolute z-50 top-full mt-1.5 right-0 min-w-full w-max bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl shadow-lg overflow-hidden"
          >
            <div className="p-1 max-h-60 overflow-y-auto modal-scrollbar">
              {options.map((opt, idx) => {
                const isSelected = value === opt.value;
                const isFocused = focusedIndex === idx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={`w-full flex items-center justify-between gap-4 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-accent/10 text-accent font-semibold'
                        : isFocused
                        ? 'bg-gray-100 dark:bg-neutral-800 text-gray-900 dark:text-white'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {opt.icon && (
                        <span className="text-base leading-none" aria-hidden="true">
                          {opt.icon}
                        </span>
                      )}
                      <span>{opt.label}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
