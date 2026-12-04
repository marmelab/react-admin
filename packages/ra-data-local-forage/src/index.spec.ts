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
});
