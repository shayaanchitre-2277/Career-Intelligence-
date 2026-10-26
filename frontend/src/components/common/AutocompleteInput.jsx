import React, { useState, useEffect, useRef, useId, useCallback } from 'react';

/**
 * Helper to highlight matching substring in a text.
 */
export function HighlightMatch({ text = '', match = '' }) {
  if (!match || !text) return <>{text}</>;
  const query = match.trim().toLowerCase();
  const index = text.toLowerCase().indexOf(query);
  if (index === -1) return <>{text}</>;

  const before = text.substring(0, index);
  const matched = text.substring(index, index + query.length);
  const after = text.substring(index + query.length);

  return (
    <>
      {before}
      <span className="font-semibold text-signal-red underline decoration-signal-red/30 underline-offset-2">
        {matched}
      </span>
      {after}
    </>
  );
}

/**
 * Reusable Google-style Autocomplete and Typeahead Input component.
 *
 * Supports:
 * - Local, Static, or Async/Remote suggestion fetching.
 * - Accessible WAI-ARIA Combobox / Listbox semantics.
 * - Robust selection lifecycle: clicking or Enter-selecting immediately closes dropdown.
 * - Keyboard navigation (ArrowUp, ArrowDown, Enter, Escape, Tab).
 * - Outside click / touch dismissal.
 * - Multi-token / comma-separated mode (autocompletes current active token).
 * - Custom item rendering with loading, empty, and error feedback.
 */
const AutocompleteInput = ({
  id,
  label,
  placeholder,
  value = '',
  onChange,
  onSelect,
  onClearSelection,
  fetchSuggestions, // async or sync fn: (query, signal) => Promise<Array> | Array
  staticSuggestions = [], // fallback array of strings or objects { label, value, ... }
  options = [], // alias for staticSuggestions
  minChars = 1,
  debounceMs = 280,
  tokenized = false, // if true, autocompletes only the comma-separated token under edit
  separator = ',',
  renderSuggestion,
  icon,
  rightElement,
  error,
  helperText,
  required = false,
  className = '',
  inputClassName = '',
  dropdownClassName = '',
  disabled = false,
  autoComplete = 'off',
  ...restInputProps
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const listboxId = `${inputId}-listbox`;

  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listboxRef = useRef(null);
  const abortControllerRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Tracks value that was explicitly selected to avoid reopening dropdown upon prop reflection
  const selectedValRef = useRef(null);
  // Guard flag to prevent blur race conditions when mouse is down on an option
  const isMouseDownOnOptionRef = useRef(false);

  // Helper to extract the active token query if tokenized
  const getActiveQuery = useCallback((fullVal) => {
    const strVal = typeof fullVal === 'string' ? fullVal : (fullVal?.target?.value || '');
    if (!tokenized) return strVal;
    const tokens = strVal.split(separator);
    return tokens[tokens.length - 1].trim();
  }, [tokenized, separator]);

  const activeQuery = getActiveQuery(value);
  const pool = (staticSuggestions && staticSuggestions.length > 0)
    ? staticSuggestions
    : (options && options.length > 0 ? options : []);

  // Effect to fetch / filter suggestions when active query changes
  useEffect(() => {
    if (disabled) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    // If current value matches the explicitly selected value, suppress search and keep closed
    if (selectedValRef.current !== null && (selectedValRef.current === value || selectedValRef.current === activeQuery)) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    if (!activeQuery || activeQuery.length < minChars) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      setFetchError(null);
      return;
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();

    const effectiveDebounce = typeof fetchSuggestions === 'function' ? debounceMs : 30;

    debounceTimerRef.current = setTimeout(async () => {
      // Re-verify that selection hasn't occurred during the debounce wait
      if (selectedValRef.current !== null && (selectedValRef.current === value || selectedValRef.current === activeQuery)) {
        setSuggestions([]);
        setIsOpen(false);
        setIsLoading(false);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        setIsLoading(true);
        setFetchError(null);

        if (typeof fetchSuggestions === 'function') {
          const results = await fetchSuggestions(activeQuery, controller.signal);
          if (!controller.signal.aborted) {
            const resArray = Array.isArray(results) ? results : [];
            // If user has selected an item while awaiting network, don't reopen
            if (selectedValRef.current === null) {
              setSuggestions(resArray);
              setIsOpen(resArray.length > 0);
              setActiveIndex(-1);
            }
          }
        } else if (pool && pool.length > 0) {
          const queryLower = activeQuery.toLowerCase();
          const filtered = pool
            .filter((item) => {
              const str = typeof item === 'string' ? item : item.label || item.value || '';
              return str.toLowerCase().includes(queryLower);
            })
            .slice(0, 10);

          if (selectedValRef.current === null) {
            setSuggestions(filtered);
            setIsOpen(filtered.length > 0);
            setActiveIndex(-1);
          }
        } else {
          setSuggestions([]);
          setIsOpen(false);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setFetchError(err.message || 'Error fetching suggestions');
          setSuggestions([]);
          setIsOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, effectiveDebounce);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [activeQuery, minChars, debounceMs, disabled, staticSuggestions, options, fetchSuggestions, value]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // Auto-scroll highlighted suggestion into view
  useEffect(() => {
    if (isOpen && activeIndex >= 0 && listboxRef.current) {
      const activeEl = listboxRef.current.querySelector(`[data-index="${activeIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [isOpen, activeIndex]);

  // Handle selecting an item
  const handleSelectSuggestion = (item) => {
    if (!item) return;
    const selectedLabel = typeof item === 'string' ? item : item.label || item.value || '';

    let nextValue;
    if (tokenized) {
      const strVal = typeof value === 'string' ? value : '';
      const parts = strVal.split(separator).map((p) => p.trim());
      parts[parts.length - 1] = selectedLabel;
      nextValue = parts.filter(Boolean).join(', ') + ', ';
    } else {
      nextValue = selectedLabel;
    }

    // Cancel pending debounce & network requests
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // Register explicit selection to prevent auto-reopening on prop change
    selectedValRef.current = nextValue;
    isMouseDownOnOptionRef.current = false;

    // Immediately close dropdown and clear suggestions
    setIsOpen(false);
    setActiveIndex(-1);
    setSuggestions([]);
    setIsLoading(false);
    setFetchError(null);

    // Notify parent
    if (onChange) {
      onChange({ target: { value: nextValue, id: inputId } });
    }
    if (onSelect) {
      onSelect(item, nextValue);
    }
  };

  // User manually edits the input
  const handleInputChange = (e) => {
    // Deliberate user modification: clear the selection lock so suggestions appear
    selectedValRef.current = null;
    if (onClearSelection) {
      onClearSelection();
    }
    if (onChange) {
      onChange(e);
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      if (!isOpen) {
        if (activeQuery.length >= minChars) {
          e.preventDefault();
          selectedValRef.current = null;
          if (suggestions.length > 0) {
            setIsOpen(true);
            setActiveIndex(0);
          }
        }
        return;
      }
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      return;
    }

    if (e.key === 'ArrowUp') {
      if (!isOpen) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      return;
    }

    if (e.key === 'Enter') {
      if (isOpen) {
        // Prevent form submission when pressing Enter in an active autocomplete dropdown
        e.preventDefault();
        e.stopPropagation();

        if (activeIndex >= 0 && activeIndex < suggestions.length) {
          handleSelectSuggestion(suggestions[activeIndex]);
        } else {
          // No highlighted item, simply close dropdown
          setIsOpen(false);
          setActiveIndex(-1);
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setActiveIndex(-1);
        setSuggestions([]);
      }
      return;
    }

    if (e.key === 'Tab') {
      if (isOpen && activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[activeIndex]);
      } else {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    }
  };

  const handleFocus = () => {
    // Only reopen if the user has not explicitly locked the selection and there are valid suggestions
    if (selectedValRef.current === null && activeQuery.length >= minChars && suggestions.length > 0) {
      setIsOpen(true);
    }
  };

  const handleBlur = (e) => {
    if (isMouseDownOnOptionRef.current) return;
    if (containerRef.current && containerRef.current.contains(e.relatedTarget)) {
      return;
    }
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const activeOptionId =
    activeIndex >= 0 && activeIndex < suggestions.length
      ? `${inputId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">
          {label} {required && <span className="text-semantic-red">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {icon && (
          <span className="material-symbols-outlined absolute left-3.5 text-text-tertiary text-[18px] pointer-events-none select-none">
            {icon}
          </span>
        )}

        <input
          {...restInputProps}
          ref={inputRef}
          type="text"
          id={inputId}
          value={value}
          disabled={disabled}
          autoComplete={autoComplete}
          placeholder={placeholder}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          className={`w-full ${icon ? 'pl-10' : 'pl-3.5'} ${
            rightElement || isLoading ? 'pr-10' : 'pr-3.5'
          } py-2.5 bg-white border ${
            error ? 'border-signal-red focus:border-signal-red' : 'border-silver-gray focus:border-charcoal'
          } rounded-sm text-charcoal placeholder:text-slate-muted font-body-sm text-sm focus:outline-none focus:ring-1 focus:ring-charcoal transition-colors ${inputClassName}`}
        />

        <div className="absolute right-3 flex items-center pointer-events-none">
          {isLoading ? (
            <div
              className="size-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin"
              role="status"
              aria-label="Loading suggestions"
            />
          ) : (
            rightElement
          )}
        </div>
      </div>

      {error && <span className="font-body-sm text-[12px] text-signal-red">{error}</span>}
      {!error && helperText && <span className="font-body-sm text-[12px] text-slate-muted">{helperText}</span>}

      {/* Suggestion Dropdown */}
      {isOpen && (
        <div
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label={label || placeholder || 'Suggestions'}
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 max-h-60 overflow-y-auto rounded-sm border border-silver-gray bg-white shadow-xl divide-y divide-silver-gray/50 ${dropdownClassName}`}
        >
          {fetchError && (
            <div className="p-3 text-xs text-signal-red font-body-sm bg-red-subtle/50 flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">error</span>
              <span>{fetchError}</span>
            </div>
          )}

          {!isLoading && !fetchError && suggestions.length === 0 && (
            <div className="p-3 text-xs text-slate-muted font-body-sm italic text-center">
              No matching suggestions found
            </div>
          )}

          {suggestions.map((item, index) => {
            const isSelected = index === activeIndex;
            const optId = `${inputId}-opt-${index}`;
            const itemLabel = typeof item === 'string' ? item : item.label || item.value || '';

            return (
              <div
                key={typeof item === 'object' && item.id ? item.id : `${itemLabel}-${index}`}
                id={optId}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  // Prevent input from losing focus/blurring prematurely before click fires
                  e.preventDefault();
                  isMouseDownOnOptionRef.current = true;
                }}
                onMouseUp={() => {
                  isMouseDownOnOptionRef.current = false;
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  isMouseDownOnOptionRef.current = false;
                  handleSelectSuggestion(item);
                }}
                className={`cursor-pointer px-3.5 py-2.5 text-sm transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-silver-light text-charcoal font-semibold border-l-2 border-signal-red'
                    : 'text-charcoal hover:bg-silver-light/70'
                }`}
              >
                {renderSuggestion ? (
                  renderSuggestion(item, activeQuery, isSelected)
                ) : (
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-[16px] text-slate-muted">
                      search
                    </span>
                    <span className="truncate">
                      <HighlightMatch text={itemLabel} match={activeQuery} />
                    </span>
                  </div>
                )}

                {typeof item === 'object' && item.badge && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm border border-border-subtle text-text-secondary shrink-0">
                    {item.badge}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;
