import { createContext } from 'react';

/**
 * Ignore the values from the location that have no input in an array, given its source
 *
 * Array inputs call it before moving or replacing their items,
 * as these values are restored by index on submit.
 */
export const IgnoreArrayLocationValuesContext = createContext<
    (source: string) => void
>(() => {});
