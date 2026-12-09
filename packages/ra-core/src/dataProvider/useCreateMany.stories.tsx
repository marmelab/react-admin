import * as React from 'react';
import { useState } from 'react';
import { QueryClient } from '@tanstack/react-query';
import fakeRestDataProvider from 'ra-data-fakerest';

import { CoreAdminContext } from '../core';
import { useCreateMany } from './useCreateMany';
import { useGetList } from './useGetList';
import { useTakeUndoableMutation } from './undo';
import type { DataProvider, MutationMode as MutationModeType } from '../types';

export default { title: 'ra-core/dataProvider/useCreateMany' };

const getDataProvider = () =>
    fakeRestDataProvider(
        {
            posts: [
                { id: 1, title: 'Getting started with react-admin' },
                { id: 2, title: 'Fetching data with a data provider' },
            ],
        },
        process.env.NODE_ENV !== 'test',
        process.env.NODE_ENV === 'test' ? 10 : 1000
    );

const newTitles = ['Building a custom layout', 'Securing your admin'];

const Posts = ({ mutationMode }: { mutationMode: MutationModeType }) => {
    const { data: posts = [] } = useGetList('posts');
    const takeMutation = useTakeUndoableMutation();
    const [isUndoable, setIsUndoable] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [isSettled, setIsSettled] = useState(false);
    const [createMany, { error, isPending }] = useCreateMany<any, Error>();

    const handleClick = () => {
        const nextId = Math.max(0, ...posts.map(post => post.id)) + 1;
        createMany(
            'posts',
            {
                // the dataProvider generates the ids in pessimistic mode only
                data: newTitles.map((title, index) =>
                    mutationMode === 'pessimistic'
                        ? { title }
                        : { id: nextId + index, title }
                ),
            },
            {
                mutationMode,
                onSuccess: () => setIsSuccess(true),
                onSettled: () => setIsSettled(true),
            }
        );
        setIsUndoable(mutationMode === 'undoable');
    };
    const handleUndoable = (isUndo: boolean) => {
        setIsUndoable(false);
        setIsSuccess(!isUndo);
        takeMutation()?.({ isUndo });
    };

    return (
        <>
            <ul>
                {posts.map(post => (
                    <li key={post.id}>{post.title}</li>
                ))}
            </ul>
            {isUndoable ? (
                <>
                    <button onClick={() => handleUndoable(false)}>
                        Confirm
                    </button>
                    &nbsp;
                    <button onClick={() => handleUndoable(true)}>Cancel</button>
                </>
            ) : (
                <button onClick={handleClick} disabled={isPending}>
                    Create posts
                </button>
            )}
            {isSuccess && <p>Posts created</p>}
            {isSettled && <p>Server responded</p>}
            {error && <p>{error.message}</p>}
        </>
    );
};

export const Basic = ({
    dataProvider = getDataProvider(),
    queryClient = new QueryClient(),
    mutationMode = 'pessimistic',
}: {
    dataProvider?: DataProvider;
    queryClient?: QueryClient;
    mutationMode?: MutationModeType;
}) => (
    <CoreAdminContext queryClient={queryClient} dataProvider={dataProvider}>
        <Posts mutationMode={mutationMode} />
    </CoreAdminContext>
);
Basic.args = {
    mutationMode: 'pessimistic',
};
Basic.argTypes = {
    mutationMode: {
        control: {
            type: 'select',
        },
        options: ['pessimistic', 'optimistic', 'undoable'],
    },
    dataProvider: { table: { disable: true } },
    queryClient: { table: { disable: true } },
};

export const Fallback = ({
    dataProvider: { createMany, ...dataProvider } = getDataProvider(),
    ...props
}: Parameters<typeof Basic>[0]) => (
    <Basic dataProvider={dataProvider} {...props} />
);
Fallback.args = Basic.args;
Fallback.argTypes = Basic.argTypes;
