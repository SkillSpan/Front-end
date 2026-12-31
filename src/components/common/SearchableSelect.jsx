import { useEffect, useMemo, useRef, useState } from 'react';
import './SearchableSelect.css';
import { clickableProps } from '../../utils/a11y';
import { L } from "../../i18n/useUiText";
import { getCurrentLang } from "../../i18n/currentLang";
import { searchText } from "../../i18n/searchText";

// ---------------------------------------------------------------------------
// A plain native <select> renders its option list via the OS's own popup,
// which we can't restyle - once a list gets long (countries, universities
// pulled from GET /api/v1/reference/*, see api.js), that popup's font size
// and row height look inconsistent with the rest of the form, and there's
// no way to search/filter it - just scroll through everything.
//
// This renders our own small combobox instead: a button that looks like
// the other fields, and (when opened) a search box + filtered list we
// fully control the styling of. Drop-in replacement for a controlled
// <select> - same `value` / `onChange(nextValue)` contract, just with
// `options` as a plain array of strings instead of children.
// ---------------------------------------------------------------------------

const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Type to search…',
  loading = false,
  disabled = false,
  hasError = false,
  allowClear = false,
  clearLabel = 'All',
  // When true, picking the clear option ("All countries") resets the value
  // but keeps the panel open so the full list is shown right away.
  keepOpenOnClear = false,
  // When true, whatever the learner typed can be picked as the value even if
  // it is not in the list. The reference lists are not exhaustive (a country
  // can have hundreds of universities, and a new one appears every term), so
  // a closed list would block a learner whose institution is simply missing.
  allowCustom = false,
  customLabel = (text) => `Use "${text}"`,
  // Display-only hooks for a translated list: `options`, `value` and `onChange`
  // keep carrying the original strings.
  getOptionLabel,
  getSearchText,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClickOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    // Autofocus the search box the moment the panel opens.
    const t = setTimeout(() => searchRef.current?.focus(), 0);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
      clearTimeout(t);
    };
  }, [open]);

  // The API can return the same university name for several countries/rows;
  // duplicates would collide as React keys, so list each name once.
  const unique = useMemo(() => Array.from(new Set(options || [])), [options]);
  const labelOf = (option) =>
    option === 'Other' ? L('Other') : (getOptionLabel?.(option) || option);
  // A translated list is re-sorted by what is shown; "Other" stays last.
  const uniqueOptions =
    getOptionLabel && getCurrentLang() === 'ar'
      ? [...unique].sort((a, b) =>
          (a === 'Other') - (b === 'Other') || labelOf(a).localeCompare(labelOf(b), 'ar'))
      : unique;
  // Both the original and the shown name are searched.
  const haystack = (option) => searchText(`${option} ${labelOf(option)} ${getSearchText?.(option) || ''}`);
  const typed = query.trim();
  const needle = searchText(typed);
  const filtered = typed ? uniqueOptions.filter((o) => haystack(o).includes(needle)) : uniqueOptions;
  // Offer the typed text itself when it is not already an exact option, so a
  // missing entry can still be entered instead of being a dead end.
  const customOffer =
    allowCustom && typed && !uniqueOptions.some((o) => [o, labelOf(o)].some((text) => searchText(text) === needle))
      ? typed
      : '';

  const handleToggle = () => {
    if (disabled || loading) return;
    setOpen((o) => !o);
  };

  const handleSelect = (option) => {
    onChange(option);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="searchable-select" ref={rootRef}>
      <button
        type="button"
        className={`searchable-select-control ${hasError ? 'has-error' : ''} ${open ? 'open' : ''}`}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled || loading}
      >
        <span className={value ? 'searchable-select-value' : 'searchable-select-placeholder'}>
          {loading ? L('Loading…') : (value ? labelOf(value) : L(placeholder))}
        </span>
        <svg
          aria-hidden="true"
          className="searchable-select-caret"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="#6b7280"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && !loading && (
        <div className="searchable-select-panel">
          <input
            ref={searchRef}
            type="text"
            className="searchable-select-search"
            placeholder={L(searchPlaceholder)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="searchable-select-list" role="listbox">
            {allowClear && !query.trim() && (
              <li
                className={`searchable-select-option searchable-select-clear ${!value ? 'selected' : ''}`}
                {...clickableProps(() => {
                  if (keepOpenOnClear) {
                    onChange('');
                    setQuery('');
                  } else {
                    handleSelect('');
                  }
                }, 'option')}
                aria-selected={!value}
              >
                {clearLabel}
              </li>
            )}
            {filtered.length === 0 && !customOffer && <li className="searchable-select-empty">{L('No matches')}</li>}
            {customOffer && (
              <li
                className="searchable-select-option searchable-select-custom"
                {...clickableProps(() => handleSelect(customOffer), 'option')}
                aria-selected={false}
              >
                {customLabel(customOffer)}
              </li>
            )}
            {filtered.map((option) => (
              <li
                key={option}
                className={`searchable-select-option ${option === value ? 'selected' : ''}`}
                {...clickableProps(() => handleSelect(option), 'option')}
                aria-selected={option === value}
              >
                {labelOf(option)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
