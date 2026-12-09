import * as React from 'react';
import { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import expect from 'expect';
import { QueryClient, useMutationState } from '@tanstack/react-query';
import fakeRestDataProvider from 'ra-data-fakerest';

import { addRefreshAuthToDataProvider } from '../auth';
import { CoreAdminContext } from '../core';
import { combineDataProviders } from './combineDataProviders';
import { testDataProvider } from './testDataProvider';
import { useCreateMany } from './useCreateMany';
import { useGetOne } from './useGetOne';
import { Basic, Fallback } from './useCreateMany.stories';

const getDataProvider = () =>
    fakeRestDataProvider({ posts: [{ id: 1, title: 'Hello' }] }, false, 10);

const createPosts = async () => {
    await screen.findByText('Hello');
    fireEvent.click(screen.getByText('Create posts'));
};

describe('useCreateMany', () => {
    it('calls dataProvider.createMany when the dataProvider implements it', async () => {
        const dataProvider = getDataProvider();
        const createMany = jest.spyOn(dataProvider, 'createMany');
        const create = jest.spyOn(dataProvider, 'create');
        render(<Basic dataProvider={dataProvider} />);
        await createPosts();
        await screen.findByText('Building a custom layout');
        screen.getByText('Securing your admin');
        expect(createMany).toHaveBeenCalledTimes(1);
        expect(createMany).toHaveBeenCalledWith('posts', {
            data: [
                { title: 'Building a custom layout' },
                { title: 'Securing your admin' },
            ],
        });
        expect(create).not.toHaveBeenCalled();
    });

    it('refetches the lists once dataProvider.createMany has responded', async () => {
        const dataProvider = getDataProvider();
        const createMany = dataProvider.createMany!;
        // FakeRest creates the records when it is called: delay the call like a real server does
        dataProvider.createMany = async (resource, params) => {
            await new Promise(resolve => setTimeout(resolve, 50));
            return createMany(resource, params);
        };
        render(<Basic dataProvider={dataProvider} />);
        await createPosts();
        await screen.findByText('Building a custom layout');
    });

    it('calls dataProvider.create for each record when the dataProvider does not implement createMany', async () => {
        const dataProvider = getDataProvider();
        const create = jest.spyOn(dataProvider, 'create');
        render(<Fallback dataProvider={dataProvider} />);
        await createPosts();
        await screen.findByText('Building a custom layout');
        screen.getByText('Securing your admin');
        expect(create).toHaveBeenCalledTimes(2);
        expect(create).toHaveBeenCalledWith('posts', {
            data: { title: 'Building a custom layout' },
        });
        expect(create).toHaveBeenCalledWith('posts', {
            data: { title: 'Securing your admin' },
        });
    });

    it.each([
        [
            'createMany is undefined',
            dataProvider => ({ ...dataProvider, createMany: undefined }),
        ],
        [
            'the dataProvider comes from combineDataProviders',
            dataProvider => combineDataProviders(() => dataProvider),
        ],
        [
            'addRefreshAuthToDataProvider wraps a dataProvider without createMany',
            dataProvider => {
                delete dataProvider.createMany;
                return addRefreshAuthToDataProvider(
                    dataProvider,
                    async () => {}
                );
            },
        ],
    ])(
        'calls dataProvider.create for each record when %s',
        async (_, wrapDataProvider) => {
            const dataProvider = getDataProvider();
            const create = jest.spyOn(dataProvider, 'create');
            render(<Basic dataProvider={wrapDataProvider(dataProvider)} />);
            await createPosts();
            await screen.findByText('Building a custom layout');
            screen.getByText('Securing your admin');
            expect(create).toHaveBeenCalledTimes(2);
        }
    );

    it('passes the meta to each dataProvider.create call', async () => {
        const dataProvider = testDataProvider({
            create: jest.fn(async (_, { data }) => ({
                data: { id: 1, ...data },
            })) as any,
        });
        let localCreateMany;
        const Dummy = () => {
            const [createMany] = useCreateMany();
            localCreateMany = createMany;
            return <span />;
        };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <Dummy />
            </CoreAdminContext>
        );
        localCreateMany('posts', {
            data: [{ title: 'Hello' }],
            meta: { hello: 'world' },
        });
        await waitFor(() => {
            expect(dataProvider.create).toHaveBeenCalledWith('posts', {
                data: { title: 'Hello' },
                meta: { hello: 'world' },
            });
        });
    });

    it('returns the error and refetches the lists once every dataProvider.create call has settled', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        const dataProvider = getDataProvider();
        const create = dataProvider.create;
        let resolveCreate;
        dataProvider.create = async (resource, params) => {
            if (params.data.title === 'Building a custom layout') {
                throw new Error('Title already taken');
            }
            await new Promise(resolve => {
                resolveCreate = resolve;
            });
            return create(resource, params);
        };
        render(<Fallback dataProvider={dataProvider} />);
        await createPosts();
        await waitFor(() => expect(resolveCreate).toBeDefined());
        expect(screen.queryByText('Title already taken')).toBeNull();
        resolveCreate();
        await screen.findByText('Title already taken');
        await screen.findByText('Securing your admin');
        expect(screen.queryByText('Building a custom layout')).toBeNull();
    });

    it('accepts the resource and the params at hook time and at call time', async () => {
        const dataProvider = testDataProvider({
            createMany: jest.fn(async () => ({ data: [{ id: 1 }] })) as any,
        });
        let localCreateMany;
        const Dummy = () => {
            const [createMany] = useCreateMany('posts', {
                data: [{ title: 'Hello' }],
                meta: { hello: 'world' },
            });
            localCreateMany = createMany;
            return <span />;
        };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <Dummy />
            </CoreAdminContext>
        );
        localCreateMany();
        await waitFor(() => {
            expect(dataProvider.createMany).toHaveBeenCalledWith('posts', {
                data: [{ title: 'Hello' }],
                meta: { hello: 'world' },
            });
        });
        localCreateMany('comments', { data: [{ body: 'Nice post' }] });
        await waitFor(() => {
            expect(dataProvider.createMany).toHaveBeenCalledWith('comments', {
                data: [{ body: 'Nice post' }],
                meta: { hello: 'world' },
            });
        });
    });

    it('accepts the options at hook time', async () => {
        const dataProvider = testDataProvider({
            createMany: jest.fn(() => new Promise(() => {})) as any,
        });
        const onSuccess = jest.fn();
        let localCreateMany;
        const Dummy = () => {
            const [createMany] = useCreateMany(
                'posts',
                { data: [{ id: 1, title: 'Hello' }] },
                { mutationMode: 'optimistic', onSuccess }
            );
            localCreateMany = createMany;
            return <span />;
        };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <Dummy />
            </CoreAdminContext>
        );
        localCreateMany();
        await waitFor(() => {
            expect(onSuccess).toHaveBeenCalledWith(
                [{ id: 1, title: 'Hello' }],
                expect.anything(),
                expect.anything(),
                expect.anything()
            );
        });
    });

    it('sets the mutationKey', async () => {
        const dataProvider = testDataProvider({
            createMany: jest.fn(async () => ({ data: [{ id: 1 }] })) as any,
        });
        let localCreateMany;
        const Dummy = () => {
            const [createMany] = useCreateMany('posts');
            localCreateMany = createMany;
            return <span />;
        };
        const Observe = () => {
            const mutation = useMutationState({
                filters: { mutationKey: ['posts', 'createMany'] },
            });
            return <span>mutations: {mutation.length}</span>;
        };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <Dummy />
                <Observe />
            </CoreAdminContext>
        );
        localCreateMany('posts', { data: [{ title: 'Hello' }] });
        await screen.findByText('mutations: 1');
    });

    describe('query cache', () => {
        it('adds the created records to the getOne cache', async () => {
            const queryClient = new QueryClient();
            render(
                <Basic
                    dataProvider={getDataProvider()}
                    queryClient={queryClient}
                />
            );
            await createPosts();
            await screen.findByText('Server responded');
            expect(
                queryClient.getQueryData(['posts', 'getOne', { id: '2' }])
            ).toEqual({ id: 2, title: 'Building a custom layout' });
            expect(
                queryClient.getQueryData(['posts', 'getOne', { id: '3' }])
            ).toEqual({ id: 3, title: 'Securing your admin' });
        });
    });

    describe('mutationMode', () => {
        it('when optimistic, calls onSuccess and updates the cache before the dataProvider responds', async () => {
            const queryClient = new QueryClient();
            const dataProvider = getDataProvider();
            dataProvider.createMany = jest.fn(
                () => new Promise(() => {})
            ) as any;
            render(
                <Basic
                    dataProvider={dataProvider}
                    queryClient={queryClient}
                    mutationMode="optimistic"
                />
            );
            await createPosts();
            await screen.findByText('Posts created');
            expect(screen.queryByText('Server responded')).toBeNull();
            expect(dataProvider.createMany).toHaveBeenCalledWith('posts', {
                data: [
                    { id: 2, title: 'Building a custom layout' },
                    { id: 3, title: 'Securing your admin' },
                ],
            });
            expect(
                queryClient.getQueryData(['posts', 'getOne', { id: '3' }])
            ).toEqual({ id: 3, title: 'Securing your admin' });
        });

        it('when optimistic, returns the error and restores the records that were already in the cache', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
            const queryClient = new QueryClient();
            const getOneKey = ['posts', 'getOne', { id: '3' }];
            queryClient.setQueryData(getOneKey, {
                id: 3,
                title: 'Existing post',
            });
            const dataProvider = getDataProvider();
            dataProvider.createMany = () =>
                Promise.reject(new Error('Identifier already taken'));
            render(
                <Basic
                    dataProvider={dataProvider}
                    queryClient={queryClient}
                    mutationMode="optimistic"
                />
            );
            await createPosts();
            await screen.findByText('Posts created');
            await screen.findByText('Identifier already taken');
            expect(queryClient.getQueryData(getOneKey)).toEqual({
                id: 3,
                title: 'Existing post',
            });
        });

        it('when optimistic, rejects and leaves the cache untouched if a record has no id', async () => {
            const queryClient = new QueryClient();
            const dataProvider = testDataProvider({
                createMany: jest.fn(async () => ({ data: [] })) as any,
            });
            let localCreateMany;
            const Dummy = () => {
                const [createMany] = useCreateMany();
                localCreateMany = createMany;
                return <span />;
            };
            render(
                <CoreAdminContext
                    dataProvider={dataProvider}
                    queryClient={queryClient}
                >
                    <Dummy />
                </CoreAdminContext>
            );
            await expect(
                localCreateMany(
                    'posts',
                    { data: [{ id: 3, title: 'Hello' }, { title: 'World' }] },
                    { mutationMode: 'optimistic' }
                )
            ).rejects.toThrow(
                'useCreateMany requires an id for each created record'
            );
            expect(dataProvider.createMany).not.toHaveBeenCalled();
            expect(
                queryClient.getQueryData(['posts', 'getOne', { id: '3' }])
            ).toBeUndefined();
        });

        it('when undoable, creates the records once the mutation is confirmed', async () => {
            const dataProvider = getDataProvider();
            const createMany = jest.spyOn(dataProvider, 'createMany');
            render(
                <Basic dataProvider={dataProvider} mutationMode="undoable" />
            );
            await createPosts();
            await screen.findByText('Posts created');
            expect(createMany).not.toHaveBeenCalled();
            fireEvent.click(screen.getByText('Confirm'));
            await screen.findByText('Building a custom layout');
            screen.getByText('Securing your admin');
            expect(createMany).toHaveBeenCalledTimes(1);
        });

        it('when undoable, does not create the records when the mutation is undone', async () => {
            const queryClient = new QueryClient();
            const dataProvider = getDataProvider();
            const createMany = jest.spyOn(dataProvider, 'createMany');
            render(
                <Basic
                    dataProvider={dataProvider}
                    queryClient={queryClient}
                    mutationMode="undoable"
                />
            );
            await createPosts();
            await screen.findByText('Posts created');
            fireEvent.click(screen.getByText('Cancel'));
            await screen.findByText('Create posts');
            expect(createMany).not.toHaveBeenCalled();
            expect(
                queryClient.getQueryData(['posts', 'getOne', { id: '3' }])
            ).toBeUndefined();
        });

        it('when undoable, does not refetch a created record before the mutation is confirmed', async () => {
            const dataProvider = getDataProvider();
            const getOne = jest.spyOn(dataProvider, 'getOne');
            const Post = () => {
                const { data } = useGetOne('posts', { id: 3 });
                return <p>{data?.title}</p>;
            };
            const Posts = () => {
                const [createMany] = useCreateMany();
                const [isCreated, setIsCreated] = useState(false);
                const handleClick = () => {
                    createMany(
                        'posts',
                        { data: [{ id: 3, title: 'Securing your admin' }] },
                        {
                            mutationMode: 'undoable',
                            onSuccess: () => setIsCreated(true),
                        }
                    );
                };
                return isCreated ? (
                    <Post />
                ) : (
                    <button onClick={handleClick}>Create posts</button>
                );
            };
            render(
                <CoreAdminContext dataProvider={dataProvider}>
                    <Posts />
                </CoreAdminContext>
            );
            fireEvent.click(screen.getByText('Create posts'));
            await screen.findByText('Securing your admin');
            expect(getOne).not.toHaveBeenCalled();
        });
    });
});
