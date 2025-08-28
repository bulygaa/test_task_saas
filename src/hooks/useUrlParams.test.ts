// useUrlParams.jest.test.tsx
import { renderHook, act } from '@testing-library/react'
import { useUrlParams } from './useUrlParams'

/** Utility: read current search params as a plain object to ease assertions */
const readSearchObject = () => {
  const usp = new URLSearchParams(window.location.search)
  const obj: Record<string, string> = {}
  usp.forEach((v, k) => { obj[k] = v })
  return obj
}

beforeEach(() => {
  // Reset URL before each test to a clean state
  window.history.replaceState({}, '', '/')
  jest.restoreAllMocks()
})

describe('useUrlParams', () => {
  test('initializes from current window.location.search', () => {
    window.history.replaceState({}, '', '/?q=abc&status=pending&page=2')

    const { result } = renderHook(() => useUrlParams())

    expect(result.current.params).toEqual({
      q: 'abc',
      status: 'pending',
      page: '2',
    })
  })

  test('updateParams adds/updates query params and syncs state', () => {
    const pushSpy = jest.spyOn(window.history, 'pushState')

    const { result } = renderHook(() => useUrlParams())

    act(() => {
      result.current.updateParams({ q: 'foo', warehouse: 'Warehouse A' })
    })

    // pushState called once with new URL
    expect(pushSpy).toHaveBeenCalledTimes(1)
    // URL reflects both params (order may vary)
    const searchObj = readSearchObject()
    expect(searchObj.q).toBe('foo')
    expect(searchObj.warehouse).toBe('Warehouse A')

    // Hook state mirrors URL params
    expect(result.current.params).toEqual({
      q: 'foo',
      warehouse: 'Warehouse A',
    })
  })

  test('updateParams deletes keys when value is empty/undefined and avoids trailing "?"', () => {
    // Start with some params
    window.history.replaceState({}, '', '/?q=foo&warehouse=Warehouse%20A')

    const pushSpy = jest.spyOn(window.history, 'pushState')
    const { result } = renderHook(() => useUrlParams())

    act(() => {
      // Empty string and undefined should remove corresponding keys
      result.current.updateParams({ q: '', warehouse: undefined })
    })

    expect(pushSpy).toHaveBeenCalledTimes(1)
    // No params left → no trailing '?'
    expect(window.location.search).toBe('')
    // Hook state is empty
    expect(result.current.params).toEqual({})
  })

  test('no-op: does not pushState or setState when nothing changes', () => {
    window.history.replaceState({}, '', '/?q=foo')
    const pushSpy = jest.spyOn(window.history, 'pushState')

    const { result } = renderHook(() => useUrlParams())

    act(() => {
      // Passing the same value should be a no-op
      result.current.updateParams({ q: 'foo' })
    })

    expect(pushSpy).not.toHaveBeenCalled()
    // URL and state unchanged
    expect(window.location.search).toBe('?q=foo')
    expect(result.current.params).toEqual({ q: 'foo' })
  })

  test('supports string page param and keeps it as string', () => {
    const { result } = renderHook(() => useUrlParams())

    act(() => {
      result.current.updateParams({ page: '3' })
    })

    // URL updated
    const searchObj = readSearchObject()
    expect(searchObj.page).toBe('3')
    // Hook state keeps page as string
    expect(result.current.params).toEqual({ page: '3' })
  })

  test('syncs with browser navigation (popstate)', () => {
    const { result } = renderHook(() => useUrlParams())

    // Simulate user navigation: push new state externally
    window.history.pushState({}, '', '/?q=first')
    // Dispatch popstate to notify listeners
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(result.current.params).toEqual({ q: 'first' })

    // Navigate again
    window.history.pushState({}, '', '/?q=second&status=shipped')
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(result.current.params).toEqual({ q: 'second', status: 'shipped' })
  })
})
