import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, ChevronDownIcon } from '../icons';
import './select.css';

const firstEnabled = (options, start = 0, direction = 1) => {
  if (!options.length) return -1;
  for (let offset = 0; offset < options.length; offset += 1) {
    const index = (start + direction * offset + options.length) % options.length;
    if (!options[index].disabled) return index;
  }
  return -1;
};

/**
 * Accessible, controlled select with a portal-rendered, viewport-aware listbox.
 * onChange receives a select-shaped event (`event.target.value` / `name`) so it
 * can replace native select elements without changing existing form handlers.
 */
export default function Select({
  id,
  name,
  value = '',
  options = [],
  onChange,
  placeholder,
  disabled = false,
  className = '',
  triggerClassName = '',
  wrapperClassName = '',
  ...ariaProps
}) {
  const generatedId = useId();
  const selectId = id || `cc-select-${generatedId}`;
  const listboxId = `${selectId}-listbox`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState(null);
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const optionRefs = useRef([]);
  const typeahead = useRef('');
  const typeaheadTimer = useRef(null);
  const normalizedOptions = useMemo(() => options.map((option) => ({
    value: String(option.value ?? ''),
    label: option.label,
    disabled: Boolean(option.disabled),
  })), [options]);
  const selectedIndex = normalizedOptions.findIndex((option) => option.value === String(value ?? ''));
  const selected = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;
  const hasValue = value !== '' && value != null;
  const labelText = selected?.label ?? placeholder ?? '';

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setPosition(null);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const openAt = useCallback((index = selectedIndex) => {
    const next = index >= 0 && !normalizedOptions[index]?.disabled
      ? index
      : firstEnabled(normalizedOptions, 0, 1);
    setActiveIndex(next);
    setPosition(null);
    setOpen(true);
  }, [normalizedOptions, selectedIndex]);

  const selectOption = useCallback((option) => {
    if (!option || option.disabled) return;
    const target = { value: option.value, name: name || '', type: 'select-one' };
    onChange?.({ target, currentTarget: target });
    close(true);
  }, [close, name, onChange]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const placePanel = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      const anchor = trigger.getBoundingClientRect();
      const popup = panel.getBoundingClientRect();
      const content = document.querySelector('.cc-sh-content, .cc-guest-content');
      const contentBounds = content?.getBoundingClientRect();
      const safeLeft = Math.max(12, (contentBounds?.left ?? 0) + 12);
      const safeRight = Math.min(window.innerWidth - 12, (contentBounds?.right ?? window.innerWidth) - 12);
      const availableWidth = Math.max(1, safeRight - safeLeft);
      const width = Math.min(availableWidth, Math.max(anchor.width, Math.min(280, availableWidth)));
      const left = Math.min(Math.max(anchor.left, safeLeft), safeRight - width);
      const below = anchor.bottom + 6;
      const above = anchor.top - popup.height - 6;
      const top = below + popup.height <= window.innerHeight - 12
        ? below
        : above >= 12
          ? above
          : Math.max(12, window.innerHeight - popup.height - 12);
      setPosition({ left, top, width });
    };
    placePanel();
    window.addEventListener('resize', placePanel);
    window.addEventListener('scroll', placePanel, true);
    return () => {
      window.removeEventListener('resize', placePanel);
      window.removeEventListener('scroll', placePanel, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (wrapRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      close(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [close, open]);

  useEffect(() => () => window.clearTimeout(typeaheadTimer.current), []);

  const moveActive = (start, direction) => {
    const next = firstEnabled(normalizedOptions, start, direction);
    if (next >= 0) setActiveIndex(next);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Tab') {
      if (open) close(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) openAt(selectedIndex >= 0 ? selectedIndex : 0);
      else moveActive((activeIndex + 1) % normalizedOptions.length, 1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) openAt(selectedIndex >= 0 ? selectedIndex : normalizedOptions.length - 1);
      else moveActive((activeIndex - 1 + normalizedOptions.length) % normalizedOptions.length, -1);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!open) setOpen(true);
      const index = event.key === 'Home' ? 0 : normalizedOptions.length - 1;
      moveActive(index, event.key === 'Home' ? 1 : -1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) openAt();
      else selectOption(normalizedOptions[activeIndex]);
      return;
    }
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      typeahead.current += event.key.toLocaleLowerCase();
      window.clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = window.setTimeout(() => { typeahead.current = ''; }, 650);
      const start = open ? activeIndex + 1 : selectedIndex + 1;
      for (let offset = 0; offset < normalizedOptions.length; offset += 1) {
        const index = (start + offset + normalizedOptions.length) % normalizedOptions.length;
        const option = normalizedOptions[index];
        if (!option.disabled && String(option.label).toLocaleLowerCase().startsWith(typeahead.current)) {
          setActiveIndex(index);
          if (!open) setOpen(true);
          break;
        }
      }
    }
  };

  const activeOptionId = open && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;
  return (
    <>
      <span ref={wrapRef} className={`cc-select-wrap ${wrapperClassName}`.trim()}>
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          role="combobox"
          className={`cc-select-trigger ${className} ${triggerClassName}`.trim()}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          onClick={() => (open ? close(false) : openAt())}
          onKeyDown={handleKeyDown}
          {...ariaProps}
        >
          <span className={`cc-select-value${selected && hasValue ? '' : ' is-placeholder'}`}>{labelText}</span>
          <ChevronDownIcon className={`cc-select-chevron${open ? ' is-open' : ''}`} width={16} height={16} aria-hidden="true" />
        </button>
        {name && <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />}
      </span>
      {open && createPortal(
        <div
          ref={panelRef}
          id={listboxId}
          className="cc-select-listbox"
          role="listbox"
          aria-labelledby={selectId}
          style={{
            position: 'fixed',
            top: position?.top ?? 0,
            left: position?.left ?? 0,
            width: position?.width ?? 280,
            visibility: position ? 'visible' : 'hidden',
          }}
        >
          {normalizedOptions.map((option, index) => (
            <div
              key={`${option.value}-${index}`}
              ref={(element) => { optionRefs.current[index] = element; }}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={String(value ?? '') === option.value}
              aria-disabled={option.disabled || undefined}
              className={`cc-select-option${String(value ?? '') === option.value ? ' is-selected' : ''}${activeIndex === index ? ' is-active' : ''}${option.disabled ? ' is-disabled' : ''}`}
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => { if (!option.disabled) setActiveIndex(index); }}
              onClick={() => selectOption(option)}
            >
              <span className="cc-select-option-label">{option.label}</span>
              {String(value ?? '') === option.value && <CheckIcon width={15} height={15} aria-hidden="true" />}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
