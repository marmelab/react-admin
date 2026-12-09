import {
    useQueryClient,
    type UseMutationOptions,
    type UseMutationResult,
    type MutateOptions,
} from '@tanstack/react-query';

import { useDataProvider } from './useDataProvider';
import type {
    RaRecord,
    CreateManyParams,
    CreateManyResult,
    Identifier,
    MutationMode,
} from '../types';
import { useEvent } from '../util';
import { useMutationWithMutationMode } from './useMutationWithMutationMode';

/**
 * Get a callback to call the dataProvider.createMany() method, the result and the loading state.
 *
 * If the dataProvider doesn't implement createMany(), the callback calls dataProvider.create() once per record instead.
 *
 * @param {string} resource
 * @param {Params} params The createMany parameters { data, meta }
 * @param {Object} options Options object to pass to the queryClient.
 * May include side effects to be executed upon success or failure, e.g. { onSuccess: () => { refresh(); } }
 * May include a mutation mode (optimistic/pessimistic/undoable), e.g. { mutationMode: 'undoable' }
 *
 * @typedef Params
 * @prop params.data The records to create, e.g. [{ title: 'hello' }, { title: 'world' }]. They must have an id in optimistic and undoable modes.
 * @prop params.meta Optional meta parameters
 *
 * @returns The current mutation state. Destructure as [createMany, { data, error, isPending }].
 *
 * The return value updates according to the request state:
 *
 * - initial: [createMany, { isPending: false, isIdle: true }]
 * - start:   [createMany, { isPending: true }]
 * - success: [createMany, { data: [data from response], isPending: false, isSuccess: true }]
 * - error:   [createMany, { error: [error from response], isPending: false, isError: true }]
 *
 * The createMany() function must be called with a resource and a parameter object: createMany(resource, { data, meta }, options)
 *
 * This hook uses react-query useMutation under the hood.
 * This means the state object contains mutate, isIdle, reset and other react-query methods.
 *
 * @see https://tanstack.com/query/v5/docs/framework/react/reference/useMutation
 *
 * @example // set params when calling the createMany callback
 *
 * import { useCreateMany, useListContext } from 'react-admin';
 *
 * const BulkAddToFavoritesButton = () => {
 *     const { selectedIds } = useListContext();
 *     const [createMany, { isPending, error }] = useCreateMany();
 *     const handleClick = () => {
 *         createMany('favorites', { data: selectedIds.map(id => ({ post_id: id })) });
 *     }
 *     if (error) { return <p>ERROR</p>; }
 *     return <button disabled={isPending} onClick={handleClick}>Add to favorites</button>;
 * };
 *
 * @example // set params when calling the hook
 *
 * import { useCreateMany, useListContext } from 'react-admin';
 *
 * const BulkAddToFavoritesButton = () => {
 *     const { selectedIds } = useListContext();
 *     const [createMany, { isPending, error }] = useCreateMany('favorites', {
 *         data: selectedIds.map(id => ({ post_id: id })),
 *     });
 *     if (error) { return <p>ERROR</p>; }
 *     return <button disabled={isPending} onClick={() => createMany()}>Add to favorites</button>;
 * };
 *
 * @example // TypeScript
 * const [createMany, { data }] = useCreateMany<Product>('products', { data: products });
 *                        \-- data is Product[]
 */
export const useCreateMany = <
    RecordType extends Omit<RaRecord, 'id'> = any,
    MutationError = unknown,
    ResultRecordType extends RaRecord = RecordType & { id: Identifier },
>(
    resource?: string,
    params: Partial<CreateManyParams<Partial<RecordType>>> = {},
    options: UseCreateManyOptions<
        RecordType,
        MutationError,
        ResultRecordType
    > = {}
): UseCreateManyResult<
    RecordType,
    boolean,
    MutationError,
    ResultRecordType
> => {
    const dataProvider = useDataProvider();
    const queryClient = useQueryClient();

    const [mutate, mutationResult] = useMutationWithMutationMode<
        MutationError,
        CreateManyResult<ResultRecordType>,
        UseCreateManyMutateParams<RecordType>
    >(
        { resource, ...params },
        {
            ...options,
            mutationKey: [resource, 'createMany', params],
            mutationFn: async ({ resource, data, meta }) => {
                if (resource == null) {
                    throw new Error(
                        'useCreateMany mutation requires a resource'
                    );
                }
                if (data == null) {
                    throw new Error(
                        'useCreateMany mutation requires a data array'
                    );
                }
                try {
                    // `in` reads the Proxy target: proxy-based dataProviders
                    // (e.g. combineDataProviders) return a function for any property
                    if (
                        'createMany' in dataProvider &&
                        dataProvider.createMany
                    ) {
                        return await dataProvider.createMany<
                            RecordType,
                            ResultRecordType
                        >(resource, { data, meta });
                    }
                    const results = await Promise.allSettled(
                        data.map(record =>
                            dataProvider.create<RecordType, ResultRecordType>(
                                resource,
                                { data: record, meta }
                            )
                        )
                    );
                    return {
                        data: results.map(result => {
                            if (result.status === 'rejected') {
                                throw result.reason;
                            }
                            return result.value.data;
                        }),
                    };
                } finally {
                    // Not in onSettled, as useMutationWithMutationMode skips the hook
                    // onSettled when the caller passes one at call time.
                    // Refetch even on error, as some records may have been created.
                    [
                        'getList',
                        'getInfiniteList',
                        'getMany',
                        'getManyReference',
                    ].forEach(type => {
                        queryClient.invalidateQueries({
                            queryKey: [resource, type],
                        });
                    });
                }
            },
            updateCache: (
                { resource, data, meta },
                { mutationMode },
                result
            ) => {
                // Clone the records so that the cache holds what a dataProvider would return:
                // no undefined values, and no reference to the caller's objects
                const records: ResultRecordType[] = JSON.parse(
                    JSON.stringify(
                        (mutationMode === 'pessimistic' ? result : data) ?? []
                    )
                );
                if (records.some(record => record.id == null)) {
                    throw new Error(
                        'useCreateMany requires an id for each created record'
                    );
                }
                // hack: only way to tell react-query not to fetch these queries for the next 5 seconds
                // because setQueryData doesn't accept a stale time option
                const now = Date.now();
                const updatedAt =
                    mutationMode === 'undoable' ? now + 5 * 1000 : now;

                records.forEach(record => {
                    queryClient.setQueryData(
                        getOneQueryKey(resource, record.id, meta),
                        record,
                        { updatedAt }
                    );
                });

                return records;
            },
            getQueryKeys: ({ resource, data = [], meta }, { mutationMode }) =>
                mutationMode === 'pessimistic'
                    ? []
                    : data.map(record =>
                          getOneQueryKey(resource, record.id, meta)
                      ),
            onUndo: ({ resource, data = [], meta }) => {
                data.forEach(record => {
                    queryClient.removeQueries({
                        queryKey: getOneQueryKey(resource, record.id, meta),
                        exact: true,
                    });
                });
            },
        }
    );

    const createMany = useEvent(
        (
            callTimeResource: string | undefined = resource,
            callTimeParams: Partial<CreateManyParams<Partial<RecordType>>> = {},
            callTimeOptions: MutateOptions<
                ResultRecordType[],
                MutationError,
                Partial<UseCreateManyMutateParams<RecordType>>,
                unknown
            > & {
                mutationMode?: MutationMode;
                returnPromise?: boolean;
            } = {}
        ) => {
            return mutate(
                {
                    resource: callTimeResource,
                    ...callTimeParams,
                },
                callTimeOptions
            );
        }
    );

    return [createMany, mutationResult];
};

const getOneQueryKey = (
    resource: string | undefined,
    id: Identifier | undefined,
    meta: any
) => [resource, 'getOne', { id: String(id), meta }];

export interface UseCreateManyMutateParams<
    RecordType extends Omit<RaRecord, 'id'> = any,
> {
    resource?: string;
    data?: Partial<Omit<RecordType, 'id'>>[];
    meta?: any;
}

export type UseCreateManyOptions<
    RecordType extends Omit<RaRecord, 'id'> = any,
    MutationError = unknown,
    ResultRecordType extends RaRecord = RecordType & { id: Identifier },
> = Omit<
    UseMutationOptions<
        ResultRecordType[],
        MutationError,
        Partial<UseCreateManyMutateParams<RecordType>>
    >,
    'mutationFn'
> & {
    mutationMode?: MutationMode;
    returnPromise?: boolean;
};

export type UseCreateManyResult<
    RecordType extends Omit<RaRecord, 'id'> = any,
    TReturnPromise extends boolean = boolean,
    MutationError = unknown,
    ResultRecordType extends RaRecord = RecordType & { id: Identifier },
> = [
    (
        resource?: string,
        params?: Partial<CreateManyParams<Partial<RecordType>>>,
        options?: MutateOptions<
            ResultRecordType[],
            MutationError,
            Partial<UseCreateManyMutateParams<RecordType>>,
            unknown
        > & { mutationMode?: MutationMode; returnPromise?: TReturnPromise }
    ) => Promise<TReturnPromise extends true ? ResultRecordType[] : void>,
    UseMutationResult<
        ResultRecordType[],
        MutationError,
        Partial<UseCreateManyMutateParams<RecordType>>,
        unknown
    > & { isLoading: boolean },
];
