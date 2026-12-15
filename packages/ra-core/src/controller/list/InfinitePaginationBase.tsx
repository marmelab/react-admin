import { ReactNode } from 'react';
import {
    useInfinitePagination,
    UseInfinitePaginationOptions,
    UseInfinitePaginationResult,
} from './useInfinitePagination';

/**
 * Fetch the next page of an infinite list when the element receiving the ref becomes visible.
 *
 * Headless version of <InfinitePagination>: it renders what the render prop returns.
 * Must be used inside an InfinitePaginationContext, e.g. as a descendant of <InfiniteListBase>.
 *
 * @example
 * import { InfiniteListBase, InfinitePaginationBase } from 'ra-core';
 *
 * const BookList = () => (
 *     <InfiniteListBase resource="books">
 *         <BookItems />
 *         <InfinitePaginationBase<HTMLDivElement>
 *             render={({ ref, isPending, isFetchingNextPage }) =>
 *                 isPending ? null : (
 *                     <div ref={ref}>{isFetchingNextPage ? 'Loading…' : null}</div>
 *                 )
 *             }
 *         />
 *     </InfiniteListBase>
 * );
 */
export const InfinitePaginationBase = <T extends HTMLElement = HTMLElement>({
    options,
    render,
}: InfinitePaginationBaseProps<T>) =>
    render(useInfinitePagination<T>({ options }));

export interface InfinitePaginationBaseProps<
    T extends HTMLElement = HTMLElement,
> extends UseInfinitePaginationOptions {
    render: (pagination: UseInfinitePaginationResult<T>) => ReactNode;
}
