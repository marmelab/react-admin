import * as React from 'react';
import { useCallback } from 'react';

// allow the hook to work in SSR
const useLayoutEffect =
    typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/**
 * Alternative to useCallback that doesn't update the callback when dependencies change
 *
 * @see https://reactjs.org/docs/hooks-faq.html#how-to-read-an-often-changing-value-from-usecallback
 * @see https://github.com/facebook/react/issues/14099#issuecomment-440013892
 */
export const useEvent = <Args extends unknown[], Return>(
    fn: (...args: Args) => Return
): ((...args: Args) => Return) => {
    // Initialize the ref with fn so the handler works for DOM events fired
    // before the layout effect runs (e.g. a blur while React autofocuses an input)
    const ref = React.useRef<(...args: Args) => Return>(fn);

    useLayoutEffect(() => {
        ref.current = fn;
    });

    return useCallback((...args: Args) => ref.current(...args), []);
};
