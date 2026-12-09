import * as React from 'react';
import { useState, useEffect } from 'react';
import { render, act, screen } from '@testing-library/react';
import expect from 'expect';

import { useDataProvider } from './useDataProvider';
import { combineDataProviders } from './combineDataProviders';
import { CoreAdminContext } from '../core';
import { GetListResult } from '../types';

import { Prefetching } from './useDataProvider.stories';

const UseGetOne = () => {
    const [data, setData] = useState();
    const [error, setError] = useState();
    const dataProvider = useDataProvider();
    useEffect(() => {
        dataProvider
            .getOne('posts', { id: 1 })
            .then(res => setData(res.data))
            .catch(e => setError(e));
    }, [dataProvider]);
    if (error) return <div data-testid="error">{error.message}</div>;
    if (data) return <div data-testid="data">{JSON.stringify(data)}</div>;
    return <div data-testid="loading">loading</div>;
};

const UseGetList = () => {
    const [data, setData] = useState<GetListResult>();
    const [error, setError] = useState();
    const dataProvider = useDataProvider();
    useEffect(() => {
        dataProvider
            .getList('posts', {
                pagination: { page: 1, perPage: 10 },
                sort: { field: 'id', order: 'ASC' },
                filter: {},
            })
            .then(({ data, total }) => setData({ data, total }))
            .catch(e => setError(e));
    }, [dataProvider]);
    if (error) return <div data-testid="error">{error.message}</div>;
    if (data) return <div data-testid="data">{JSON.stringify(data)}</div>;
    return <div data-testid="loading">loading</div>;
};

const UseGetCustom = () => {
    const [data, setData] = useState();
    const [error, setError] = useState();
    const dataProvider = useDataProvider();
    useEffect(() => {
        dataProvider
            .getCustom('posts', { id: 1 })
            .then(res => setData(res.result))
            .catch(e => setError(e));
    }, [dataProvider]);
    if (error) return <div data-testid="error">{error.message}</div>;
    if (data) return <div data-testid="data">{JSON.stringify(data)}</div>;
    return <div data-testid="loading">loading</div>;
};

const UseCreateMany = () => {
    const [data, setData] = useState();
    const [error, setError] = useState<Error>();
    const dataProvider = useDataProvider();
    useEffect(() => {
        dataProvider
            .createMany?.('posts', { data: [{ title: 'foo' }] })
            .then(res => setData(res.data))
            .catch(e => setError(e));
    }, [dataProvider]);
    if (!dataProvider.createMany) return <div>createMany is missing</div>;
    if (error) return <div>{error.message}</div>;
    if (data) return <div>{JSON.stringify(data)}</div>;
    return <div>loading</div>;
};

describe('useDataProvider', () => {
    const originalEnv = process.env;

    it('should return a way to call the dataProvider', async () => {
        const getOne = jest.fn(() =>
            Promise.resolve({ data: { id: 1, title: 'foo' } })
        );
        const dataProvider = { getOne };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetOne />
            </CoreAdminContext>
        );
        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getOne).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('data').textContent).toBe(
            '{"id":1,"title":"foo"}'
        );
    });

    it('should handle async errors in the dataProvider', async () => {
        jest.spyOn(console, 'error').mockImplementationOnce(() => {});
        const getOne = jest.fn(() => Promise.reject(new Error('foo')));
        const dataProvider = { getOne };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetOne />
            </CoreAdminContext>
        );
        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getOne).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('error').textContent).toBe('foo');
    });

    it('should display a meaningful error when the dataProvider throws a sync error', async () => {
        const c = jest.spyOn(console, 'error').mockImplementation(() => {});
        const getOne = jest.fn(() => {
            throw new Error('foo');
        });
        const dataProvider = { getOne };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetOne />
            </CoreAdminContext>
        );
        await screen.findByText(
            'The dataProvider threw an error. It should return a rejected Promise instead.'
        );
        c.mockRestore();
    });

    it('should call custom verbs with standard signature (resource, payload, options)', async () => {
        const UseCustomVerbWithStandardSignature = () => {
            const [data, setData] = useState();
            const [error, setError] = useState();
            const dataProvider = useDataProvider();
            useEffect(() => {
                dataProvider
                    .customVerb('posts', { id: 1 })
                    .then(res => setData(res.data))
                    .catch(e => setError(e));
            }, [dataProvider]);
            if (error) return <div data-testid="error">{error.message}</div>;
            if (data)
                return <div data-testid="data">{JSON.stringify(data)}</div>;
            return <div data-testid="loading">loading</div>;
        };
        const customVerb = jest.fn(() => Promise.resolve({ data: null }));
        const dataProvider = { customVerb };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseCustomVerbWithStandardSignature />
            </CoreAdminContext>
        );
        // waitFor for the dataProvider to return
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });

        expect(customVerb).toHaveBeenCalledWith('posts', { id: 1 });
    });

    it('should accept calls to custom verbs with no arguments', async () => {
        const UseCustomVerbWithNoArgument = () => {
            const [data, setData] = useState();
            const [error, setError] = useState();
            const dataProvider = useDataProvider();
            useEffect(() => {
                dataProvider
                    .customVerb()
                    .then(res => setData(res.data))
                    .catch(e => setError(e));
            }, [dataProvider]);
            if (error) return <div data-testid="error">{error.message}</div>;
            if (data)
                return <div data-testid="data">{JSON.stringify(data)}</div>;
            return <div data-testid="loading">loading</div>;
        };
        const customVerb = jest.fn(() => Promise.resolve({ data: null }));
        const dataProvider = { customVerb };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseCustomVerbWithNoArgument />
            </CoreAdminContext>
        );
        // waitFor for the dataProvider to return
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });

        expect(customVerb).toHaveBeenCalledWith();
    });

    it('should accept custom arguments for custom verbs', async () => {
        const UseCustomVerb = () => {
            const [data, setData] = useState();
            const [error, setError] = useState();
            const dataProvider = useDataProvider();
            useEffect(() => {
                dataProvider
                    .customVerb({ id: 1 }, ['something'])
                    .then(res => setData(res.data))
                    .catch(e => setError(e));
            }, [dataProvider]);
            if (error) return <div data-testid="error">{error.message}</div>;
            if (data)
                return <div data-testid="data">{JSON.stringify(data)}</div>;
            return <div data-testid="loading">loading</div>;
        };
        const customVerb = jest.fn(() => Promise.resolve({ data: null }));
        const dataProvider = { customVerb };
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseCustomVerb />
            </CoreAdminContext>
        );
        // waitFor for the dataProvider to return
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });

        expect(customVerb).toHaveBeenCalledWith({ id: 1 }, ['something']);
    });

    it('should call getList and not show error', async () => {
        const getList = jest.fn(() =>
            Promise.resolve({ data: [{ id: 1, title: 'foo' }], total: 1 })
        );
        const dataProvider = { getList };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetList />
            </CoreAdminContext>
        );
        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getList).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('data')?.textContent).toBe(
            '{"data":[{"id":1,"title":"foo"}],"total":1}'
        );
    });

    it('should call getList and show error in development environment', async () => {
        jest.resetModules();
        process.env = {
            ...originalEnv,
            NODE_ENV: 'development',
        };

        jest.spyOn(console, 'error').mockImplementation(() => {});

        const getList = jest.fn(() =>
            Promise.resolve({ data: [{ id: 1, title: 'foo' }] })
        );
        const dataProvider = { getList };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetList />
            </CoreAdminContext>
        );

        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getList).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('error')?.textContent).toBe(
            'ra.notification.data_provider_error'
        );

        process.env = originalEnv;
    });

    it('should call getList and not show error in test environment', async () => {
        jest.resetModules();
        process.env = {
            ...originalEnv,
        };

        const getList = jest.fn(() =>
            Promise.resolve({ data: [{ id: 1, title: 'foo' }] })
        );
        const dataProvider = { getList };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetList />
            </CoreAdminContext>
        );

        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getList).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('error')).toBeNull();

        process.env = originalEnv;
    });

    it('should call getList and not show error in production environment', async () => {
        jest.resetModules();
        process.env = {
            ...originalEnv,
            NODE_ENV: 'production',
        };

        const getList = jest.fn(() =>
            Promise.resolve({ data: [{ id: 1, title: 'foo' }] })
        );
        const dataProvider = { getList };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetList />
            </CoreAdminContext>
        );

        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getList).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('error')).toBeNull();

        process.env = originalEnv;
    });

    it('should call custom and not show error', async () => {
        const getCustom = jest.fn(() =>
            Promise.resolve({ result: [{ id: 1, title: 'foo' }] })
        );
        const dataProvider = { getCustom };
        const { queryByTestId } = render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseGetCustom />
            </CoreAdminContext>
        );
        expect(queryByTestId('loading')).not.toBeNull();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });
        expect(getCustom).toBeCalledTimes(1);
        expect(queryByTestId('loading')).toBeNull();
        expect(queryByTestId('data')?.textContent).toBe(
            '[{"id":1,"title":"foo"}]'
        );
        expect(queryByTestId('error')?.textContent).toBeUndefined();
    });

    it('should return array or object when 401', async () => {
        const results = [] as any[];
        const doSomethingWithResult = (arg: any) => results.push(arg);
        const UseDataProvider = () => {
            const dataProvider = useDataProvider();
            useEffect(() => {
                async function callDataProvider() {
                    doSomethingWithResult(
                        (await dataProvider.getList('posts', {
                            filter: { id: 1 },
                        })) as any
                    );
                    doSomethingWithResult(
                        (await dataProvider.getMany('posts', {
                            filter: { id: 1 },
                        })) as any
                    );
                    doSomethingWithResult(
                        (await dataProvider.getOne('posts', {
                            filter: { id: 1 },
                        })) as any
                    );
                    doSomethingWithResult(
                        (await dataProvider.getManyReference('posts', {
                            filter: { id: 1 },
                        })) as any
                    );
                    doSomethingWithResult(
                        await dataProvider.createMany!('posts', {
                            data: [{ title: 'foo' }],
                        })
                    );
                }
                callDataProvider();
            }, [dataProvider]);
            return <div data-testid="loading">loading</div>;
        };
        const dataProvider = {
            getMany: () => Promise.reject({ status: 401 }),
            getList: () => Promise.reject({ status: 401 }),
            getOne: () => Promise.reject({ status: 401 }),
            getManyReference: () => Promise.reject({ status: 401 }),
            createMany: () => Promise.reject({ status: 401 }),
        };
        render(
            <CoreAdminContext
                dataProvider={dataProvider}
                authProvider={{
                    checkError: () => Promise.reject(true),
                    checkAuth: () => Promise.reject(true),
                    logout: () => Promise.resolve(false),
                }}
            >
                <UseDataProvider />
            </CoreAdminContext>
        );
        // waitFor for the dataProvider to return
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve));
        });

        expect(results).toEqual([
            { data: [] },
            { data: [] },
            { data: {} },
            { data: [] },
            { data: [] },
        ]);
    });

    it.each([
        ['an object', createMany => ({ createMany })],
        [
            'combineDataProviders',
            createMany => combineDataProviders(() => ({ createMany }) as any),
        ],
    ])('should call createMany on %s', async (_, getDataProvider) => {
        const createMany = jest.fn(() =>
            Promise.resolve({ data: [{ id: 1, title: 'foo' }] })
        );
        render(
            <CoreAdminContext dataProvider={getDataProvider(createMany)}>
                <UseCreateMany />
            </CoreAdminContext>
        );
        await screen.findByText('[{"id":1,"title":"foo"}]');
        expect(createMany).toHaveBeenCalledWith('posts', {
            data: [{ title: 'foo' }],
        });
    });

    it('should validate the createMany response in development environment', async () => {
        process.env = {
            ...originalEnv,
            NODE_ENV: 'development',
        };
        const consoleError = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});
        const createMany = jest.fn(() =>
            Promise.resolve({ data: [{ title: 'foo' }] })
        );
        render(
            <CoreAdminContext dataProvider={{ createMany }}>
                <UseCreateMany />
            </CoreAdminContext>
        );
        await screen.findByText('ra.notification.data_provider_error');
        consoleError.mockRestore();
        process.env = originalEnv;
    });

    it.each([
        ['missing', {}],
        ['undefined', { createMany: undefined }],
    ])('should not expose createMany when it is %s', (_, dataProvider) => {
        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <UseCreateMany />
            </CoreAdminContext>
        );
        screen.getByText('createMany is missing');
    });

    it('should allow prefetching', async () => {
        const getMany = jest
            .fn()
            .mockResolvedValue({ data: [{ id: 1, name: 'John Doe' }] });
        const dataProvider = {
            getOne: async () => ({
                data: { id: 1, title: 'My post title', author_id: 1 },
                meta: {
                    prefetched: {
                        authors: [{ id: 1, name: 'John Doe' }],
                    },
                },
            }),
            getMany,
        } as any;
        render(<Prefetching dataProvider={dataProvider} />);

        await screen.findByText('My post title');
        await screen.findByText('John Doe');
        expect(getMany).not.toHaveBeenCalled();
    });
});
