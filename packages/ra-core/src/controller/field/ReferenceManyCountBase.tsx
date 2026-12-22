import React from 'react';
import get from 'lodash/get.js';
import {
    useReferenceManyFieldController,
    type UseReferenceManyFieldControllerParams,
} from './useReferenceManyFieldController';
import { useTimeout } from '../../util/hooks';
import { useCanAccess } from '../../auth';
import { useRecordContext } from '../record';
import { getFilterSearch, LinkBase, useCreatePath } from '../../routing';

/**
 * Fetch and render the number of records related to the current one
 *
 * Relies on dataProvider.getManyReference() returning a total property
 *
 * @example // Display the number of comments for the current post
 * <ReferenceManyCountBase reference="comments" target="post_id" />
 *
 * @example // Display the number of published comments for the current post
 * <ReferenceManyCountBase reference="comments" target="post_id" filter={{ is_published: true }} />
 *
 * @example // Link to the list of comments filtered for the current post, if users can access it
 * <ReferenceManyCountBase reference="comments" target="post_id" link />
 */
export const ReferenceManyCountBase = (props: ReferenceManyCountBaseProps) => {
    const {
        render,
        loading,
        error,
        offline,
        timeout = 1000,
        link,
        linkClassName,
        ...rest
    } = props;
    const { reference, target, filter, source = 'id' } = rest;
    const oneSecondHasPassed = useTimeout(timeout);
    const record = useRecordContext(props);
    const createPath = useCreatePath();
    const { canAccess } = useCanAccess({
        action: 'list',
        resource: reference,
        record: null,
        enabled: !!link,
    });

    const {
        isPaused,
        isPending,
        error: fetchError,
        total,
    } = useReferenceManyFieldController<any, any>({
        ...rest,
        page: 1,
        perPage: 1,
    });

    const shouldRenderLoading =
        isPending && !isPaused && loading !== undefined && loading !== false;
    const shouldRenderOffline =
        isPending && isPaused && offline !== undefined && offline !== false;
    const shouldRenderError =
        !isPending && fetchError && error !== undefined && error !== false;

    const body = (
        <>
            {shouldRenderLoading
                ? oneSecondHasPassed
                    ? loading
                    : null
                : shouldRenderOffline
                  ? offline
                  : shouldRenderError
                    ? error
                    : render
                      ? render({ total })
                      : total}
        </>
    );

    return link && record && canAccess ? (
        <LinkBase
            className={linkClassName}
            to={{
                pathname: createPath({ resource: reference, type: 'list' }),
                search: getFilterSearch({
                    ...(filter || {}),
                    [target]: get(record, source),
                }),
            }}
            onClick={stopPropagation}
        >
            {body}
        </LinkBase>
    ) : (
        body
    );
};

// prevent click bubbling in a datagrid with rowClick
const stopPropagation = (e: React.MouseEvent) => e.stopPropagation();

export interface ReferenceManyCountRecord {
    total: number | undefined;
}

export interface ReferenceManyCountBaseProps
    extends UseReferenceManyFieldControllerParams {
    render?: (record: ReferenceManyCountRecord) => React.ReactNode;
    timeout?: number;
    loading?: React.ReactNode;
    error?: React.ReactNode;
    offline?: React.ReactNode;
    link?: boolean;
    linkClassName?: string;
}
