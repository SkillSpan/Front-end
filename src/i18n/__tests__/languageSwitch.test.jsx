import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import SearchableSelect from '../../components/common/SearchableSelect';
import { useCachedQuery } from '../../cache/useCachedQuery';
import { apiKey, clearQueryCache } from '../../cache/queryCache';
import { setCurrentLang } from '../currentLang';

afterEach(() => {
  cleanup();
  clearQueryCache();
  setCurrentLang('en');
});

describe('switching language without a reload', () => {
  it('shows an Arabic name, finds it by either name and hands back the original', () => {
    setCurrentLang('ar');
    const onChange = vi.fn();
    const label = (name) => ({ Jordan: 'الأردن' })[name] || name;
    render(<SearchableSelect options={['Egypt', 'Jordan']} value="" onChange={onChange} getOptionLabel={label} allowCustom />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'الاردن' } });
    // The Arabic spelling of a listed name is not offered as a custom value.
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('option'));
    expect(onChange).toHaveBeenCalledWith('Jordan');
  });

  it('keeps the shown data while the other language is being fetched', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce('english')
      .mockImplementationOnce(() => new Promise((resolve) => { setTimeout(resolve, 20, 'arabic'); }));
    const { result, rerender } = renderHook(() => useCachedQuery(apiKey('/api/v1/things'), fetcher));
    await waitFor(() => expect(result.current.data).toBe('english'));
    act(() => setCurrentLang('ar'));
    rerender();
    expect(result.current.data).toBe('english');
    expect(result.current.isLoading).toBe(false);
    await waitFor(() => expect(result.current.data).toBe('arabic'));
  });
});
