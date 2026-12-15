import { RefObject, useContext, useEffect, useRef, useState } from 'react';
import { useEvent } from '../../util/useEvent';
import { useListContext } from './useListContext';
import {
    InfinitePaginationContext,
    InfinitePaginationContextValue,
} from './InfinitePaginationContext';
import { ListControllerResult } from './useListController';

/**
 * Fetch the next page of an infinite list when an element becomes visible.
 *
 * Returns a ref to attach to the element that triggers the fetch (usually placed after the list items),
 * and the pagination state to render a loading indicator or an offline message.
 *
 * Must be used inside an InfinitePaginationContext, e.g. as a descendant of <InfiniteListBase>.
 *
 * @example
 * import { useInfinitePagination } from 'ra-core';
 *
 * const InfinitePagination = () => {
 *     const { ref, isPending, isFetchingNextPage, isOffline } =
 *         useInfinitePagination<HTMLDivElement>();
 *     if (isPending) return null;
 *     return (
 *         <div ref={ref}>
 *             {isOffline ? 'You are offline' : isFetchingNextPage ? 'Loading…' : null}
 *         </div>
 *     );
 * };
 */
export const useInfinitePagination = <T extends HTMLElement = HTMLElement>({
    options = defaultOptions,
}: UseInfinitePaginationOptions = {}): UseInfinitePaginationResult<T> => {
    const { isPaused, isPending } = useListContext();
    const infinitePaginationContext = useContext(InfinitePaginationContext);

    if (!infinitePaginationContext) {
        throw new Error(
            'useInfinitePagination must be used inside an InfinitePaginationContext, usually created by <InfiniteListBase> or <InfiniteList>. You cannot use it as child of a <ListBase> or <List> component.'
        );
    }
    const { fetchNextPage, hasNextPage, isFetchingNextPage } =
        infinitePaginationContext;

    const [hasRequestedNextPage, setHasRequestedNextPage] = useState(false);
    const ref = useRef<T>(null);
    const handleObserver = useEvent<[IntersectionObserverEntry[]], void>(
        entries => {
            const [target] = entries;
            if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
                setHasRequestedNextPage(true);
                fetchNextPage();
            }
        }
    );

    useEffect(() => {
        // Whenever the query is unpaused, reset the requested next page state
        if (!isPaused) {
            setHasRequestedNextPage(false);
        }
    }, [isPaused]);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const observer = new IntersectionObserver(handleObserver, options);
        observer.observe(element);
        return () => observer.unobserve(element);
    }, [
        fetchNextPage,
        hasNextPage,
        handleObserver,
        options,
        isPending,
        isFetchingNextPage,
    ]);

    return {
        ref,
        hasNextPage,
        isFetchingNextPage,
        isPending,
        isOffline: !!isPaused && !!hasNextPage && hasRequestedNextPage,
    };
};

const defaultOptions = { threshold: 0 };

export interface UseInfinitePaginationOptions {
    options?: IntersectionObserverInit;
}

export interface UseInfinitePaginationResult<T extends HTMLElement>
    extends Pick<
            InfinitePaginationContextValue,
            'hasNextPage' | 'isFetchingNextPage'
        >,
        Pick<ListControllerResult, 'isPending'> {
    ref: RefObject<T>;
    isOffline: boolean;
}
