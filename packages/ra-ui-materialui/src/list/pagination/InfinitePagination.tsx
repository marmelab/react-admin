import * as React from 'react';
import { useInfinitePagination } from 'ra-core';
import { Box, CircularProgress, type SxProps, type Theme } from '@mui/material';
import { Offline } from '../../Offline';

/**
 * A pagination component that loads more results when the user scrolls to the bottom of the list.
 *
 * Used as the default pagination component in the <InfiniteList> component.
 *
 * @example
 * import { InfiniteList, InfinitePagination, Datagrid, TextField } from 'react-admin';
 *
 * const PostList = () => (
 *    <InfiniteList pagination={<InfinitePagination sx={{ py: 5 }} />}>
 *       <Datagrid>
 *          <TextField source="id" />
 *         <TextField source="title" />
 *      </Datagrid>
 *   </InfiniteList>
 * );
 */
export const InfinitePagination = ({
    offline = defaultOffline,
    options,
    sx,
}: InfinitePaginationProps) => {
    const { ref, hasNextPage, isFetchingNextPage, isPending, isOffline } =
        useInfinitePagination<HTMLDivElement>({ options });

    if (isPending) return null;

    const showOffline = isOffline && offline !== false && offline !== undefined;

    return (
        <Box
            ref={ref}
            sx={[
                {
                    py: 2,
                    textAlign: 'center',
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {showOffline ? (
                offline
            ) : isFetchingNextPage && hasNextPage ? (
                <CircularProgress size="1.5em" />
            ) : null}
        </Box>
    );
};

const defaultOffline = <Offline />;

export interface InfinitePaginationProps {
    offline?: React.ReactNode;
    options?: IntersectionObserverInit;
    sx?: SxProps<Theme>;
}
