import expect from 'expect';
import localforage from 'localforage';

import localForageDataProvider from './index';

jest.mock('localforage', () => ({
    __esModule: true,
    default: {
        keys: jest.fn(),
        getItem: jest.fn(),
        setItem: jest.fn(),
    },
}));

describe('ra-data-local-forage', () => {
    beforeEach(() => {
        jest.resetAllMocks();
        (localforage.keys as jest.Mock).mockResolvedValue([]);
        (localforage.getItem as jest.Mock).mockResolvedValue(undefined);
        (localforage.setItem as jest.Mock).mockResolvedValue(undefined);
    });

    it('creates missing resource collections safely', async () => {
        const dataProvider = localForageDataProvider();

        const response = await dataProvider.create('posts', {
            data: { title: 'Hello world' },
        } as any);

        expect(response.data.title).toEqual('Hello world');
        expect(localforage.setItem).toHaveBeenCalledWith(
            'ra-data-local-forage-posts',
            [expect.objectContaining({ title: 'Hello world' })]
        );
    });

    describe('when persistence fails', () => {
        const post = { id: 1, title: 'first' };
        const data = { title: 'changed' };
        const error = new Error('Storage quota exceeded');

        it.each<[string, object]>([
            ['create', { data }],
            ['update', { id: 1, data, previousData: post }],
            ['updateMany', { ids: [1], data }],
            ['delete', { id: 1, previousData: post }],
            ['deleteMany', { ids: [1] }],
        ])(
            'rejects %s and restores the stored records',
            async (method, params) => {
                const dataProvider = localForageDataProvider({
                    defaultData: { posts: [post] },
                });
                (localforage.setItem as jest.Mock).mockRejectedValueOnce(error);

                await expect(
                    dataProvider[method]('posts', params)
                ).rejects.toBe(error);

                const { data: posts } = await dataProvider.getList('posts', {
                    pagination: { page: 1, perPage: 10 },
                    sort: { field: 'id', order: 'ASC' },
                    filter: {},
                });
                expect(posts).toEqual([post]);
            }
        );

        it('does not expose an uncommitted change to a concurrent read', async () => {
            const dataProvider = localForageDataProvider({
                defaultData: { posts: [post] },
            });
            let read: ReturnType<typeof dataProvider.getOne> | undefined;
            (localforage.setItem as jest.Mock).mockImplementationOnce(
                async () => {
                    read = dataProvider.getOne('posts', { id: 1 });
                    throw error;
                }
            );

            const update = dataProvider.update('posts', {
                id: 1,
                data,
                previousData: post,
            });
            await expect(update).rejects.toBe(error);
            await expect(read).resolves.toMatchObject({ data: post });
        });

        it('does not persist a failed change with the next write', async () => {
            const dataProvider = localForageDataProvider();
            (localforage.setItem as jest.Mock).mockRejectedValueOnce(error);

            const first = dataProvider.create('posts', { data });
            const second = dataProvider.create('posts', {
                data: { title: 'second' },
            });

            await expect(first).rejects.toBe(error);
            const response = await second;
            expect(localforage.setItem).toHaveBeenLastCalledWith(
                'ra-data-local-forage-posts',
                [response.data]
            );
        });
    });

    it.each(['__proto__', 'constructor', 'prototype'])(
        'rejects unsafe resource key %s in update',
        async unsafeKey => {
            const dataProvider = localForageDataProvider();
            await expect(
                dataProvider.update(unsafeKey, {
                    id: 1,
                    data: { title: 'bad' },
                    previousData: { id: 1 },
                } as any)
            ).rejects.toThrow(`Invalid resource key: ${unsafeKey}`);
        }
    );

    it.each(['__proto__', 'constructor', 'prototype'])(
        'rejects unsafe resource key %s in updateMany',
        async unsafeKey => {
            const dataProvider = localForageDataProvider();
            await expect(
                dataProvider.updateMany(unsafeKey, {
                    ids: [1],
                    data: { title: 'bad' },
                } as any)
            ).rejects.toThrow(`Invalid resource key: ${unsafeKey}`);
        }
    );

    it.each(['__proto__', 'constructor', 'prototype'])(
        'rejects unsafe resource key %s in create',
        async unsafeKey => {
            const dataProvider = localForageDataProvider();
            await expect(
                dataProvider.create(unsafeKey, {
                    data: { title: 'bad' },
                } as any)
            ).rejects.toThrow(`Invalid resource key: ${unsafeKey}`);
        }
    );

    it.each(['__proto__', 'constructor', 'prototype'])(
        'rejects unsafe resource key %s in delete',
        async unsafeKey => {
            const dataProvider = localForageDataProvider();
            await expect(
                dataProvider.delete(unsafeKey, {
                    id: 1,
                    previousData: { id: 1 },
                } as any)
            ).rejects.toThrow(`Invalid resource key: ${unsafeKey}`);
        }
    );

    it.each(['__proto__', 'constructor', 'prototype'])(
        'rejects unsafe resource key %s in deleteMany',
        async unsafeKey => {
            const dataProvider = localForageDataProvider();
            await expect(
                dataProvider.deleteMany(unsafeKey, {
                    ids: [1],
                } as any)
            ).rejects.toThrow(`Invalid resource key: ${unsafeKey}`);
        }
    );

    describe('with numeric ids passed as strings', () => {
        const getDataProvider = () =>
            localForageDataProvider({
                defaultData: {
                    posts: [
                        { id: 1, title: 'first' },
                        { id: 2, title: 'second' },
                        { id: 3, title: 'third' },
                    ],
                },
            });

        it('persists update', async () => {
            const dataProvider = getDataProvider();

            await dataProvider.update('posts', {
                id: '1',
                data: { title: 'updated' },
                previousData: { id: 1, title: 'first' },
            });

            expect(localforage.setItem).toHaveBeenCalledWith(
                'ra-data-local-forage-posts',
                [
                    { id: 1, title: 'updated' },
                    { id: 2, title: 'second' },
                    { id: 3, title: 'third' },
                ]
            );
        });

        it('persists updateMany', async () => {
            const dataProvider = getDataProvider();

            await dataProvider.updateMany('posts', {
                ids: ['1', '3'],
                data: { title: 'updated' },
            });

            expect(localforage.setItem).toHaveBeenCalledWith(
                'ra-data-local-forage-posts',
                [
                    { id: 1, title: 'updated' },
                    { id: 2, title: 'second' },
                    { id: 3, title: 'updated' },
                ]
            );
        });

        it('persists delete', async () => {
            const dataProvider = getDataProvider();

            await dataProvider.delete('posts', {
                id: '2',
                previousData: { id: 2, title: 'second' },
            });

            expect(localforage.setItem).toHaveBeenCalledWith(
                'ra-data-local-forage-posts',
                [
                    { id: 1, title: 'first' },
                    { id: 3, title: 'third' },
                ]
            );
        });

        it('persists deleteMany', async () => {
            const dataProvider = getDataProvider();

            await dataProvider.deleteMany('posts', { ids: ['1', '3'] });

            expect(localforage.setItem).toHaveBeenCalledWith(
                'ra-data-local-forage-posts',
                [{ id: 2, title: 'second' }]
            );
        });
    });

    describe('defaultData', () => {
        const defaultData = {
            posts: [{ id: 1, title: 'first' }],
            comments: [{ id: 1, post_id: 1, body: 'Sensational!' }],
        };
        const listParams = {
            pagination: { page: 1, perPage: 10 },
            sort: { field: 'id', order: 'ASC' as const },
            filter: {},
        };

        it('uses the default data of resources that were never persisted', async () => {
            (localforage.keys as jest.Mock).mockResolvedValue([
                'ra-data-local-forage-posts',
            ]);
            (localforage.getItem as jest.Mock).mockResolvedValue([
                { id: 1, title: 'updated' },
            ]);
            const dataProvider = localForageDataProvider({ defaultData });

            const posts = await dataProvider.getList('posts', listParams);
            const comments = await dataProvider.getList('comments', listParams);

            expect(posts.data).toEqual([{ id: 1, title: 'updated' }]);
            expect(comments.data).toEqual(defaultData.comments);
        });

        it('does not restore the default data of a resource emptied by the user', async () => {
            (localforage.keys as jest.Mock).mockResolvedValue([
                'ra-data-local-forage-posts',
            ]);
            (localforage.getItem as jest.Mock).mockResolvedValue([]);
            const dataProvider = localForageDataProvider({ defaultData });

            const posts = await dataProvider.getList('posts', listParams);

            expect(posts.total).toEqual(0);
        });
    });
});
