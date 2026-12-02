import debounce from 'lodash/debounce.js';

/**
 * A version of lodash/debounce that always returns a promise but wait for the debounced function to return to resolve it.
 * @param func The function to debounce
 * @param wait The debounce delay
 * @returns A debounced function that returns a promise
 */
export function asyncDebounce<
    FunctionType extends (...args: any[]) => Promise<any>,
>(func: FunctionType, wait?: number) {
    let resolveSet = new Set<(p: any) => void>();
    let rejectSet = new Set<(p: any) => void>();

    const debounced = debounce((args: Parameters<FunctionType>) => {
        const currentResolveSet = resolveSet;
        const currentRejectSet = rejectSet;
        resolveSet = new Set();
        rejectSet = new Set();

        func(...args)
            .then((...res) => {
                currentResolveSet.forEach(resolve => resolve(...res));
            })
            .catch((...res) => {
                currentRejectSet.forEach(reject => reject(...res));
            });
    }, wait);

    return (...args: Parameters<FunctionType>): ReturnType<FunctionType> =>
        new Promise((resolve, reject) => {
            resolveSet.add(resolve);
            rejectSet.add(reject);
            debounced(args);
        }) as ReturnType<FunctionType>;
}
