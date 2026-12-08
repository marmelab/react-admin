import * as React from 'react';
import expect from 'expect';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { testDataProvider, useListContext, TestMemoryRouter } from 'ra-core';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import { AdminContext } from '../AdminContext';
import { ReferenceManyField } from './ReferenceManyField';
import { TextField } from './TextField';
import { SingleFieldList } from '../list/SingleFieldList';
import { Pagination } from '../list/pagination/Pagination';
import {
    Basic,
    Empty,
    Offline,
    WithFilterDefaultValues,
    WithPagination,
    WithPaginationAndSelectAllLimit,
    WithPermanentFilter,
    WithRenderProp,
} from './ReferenceManyField.stories';
import { Alert } from '@mui/material';
import { onlineManager } from '@tanstack/react-query';

const theme = createTheme();

describe('<ReferenceManyField />', () => {
    beforeEach(() => {
        onlineManager.setOnline(true);
    });
    const defaultProps = {
        // resource and reference are the same because useReferenceManyFieldController
        // set the reference as the current resource
        resource: 'posts',
        reference: 'comments',
        page: 1,
        perPage: 10,
        target: 'post_id',
        record: { id: 1 },
    };

    it('should render a list of the child component', async () => {
        const data = [
            { id: 1, title: 'hello' },
            { id: 2, title: 'world' },
        ];
        render(
            <TestMemoryRouter>
                <AdminContext
                    dataProvider={testDataProvider({
                        getManyReference: () =>
                            Promise.resolve<any>({ data, total: 2 }),
                    })}
                >
                    <ThemeProvider theme={theme}>
                        <ReferenceManyField {...defaultProps}>
                            <SingleFieldList>
                                <TextField source="title" />
                            </SingleFieldList>
                        </ReferenceManyField>
                    </ThemeProvider>
                </AdminContext>
            </TestMemoryRouter>
        );
        await waitFor(() => {
            expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
        });
        const links = await screen.findAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0].textContent).toEqual('hello');
        expect(links[1].textContent).toEqual('world');
        expect(links[0].getAttribute('href')).toEqual('/comments/1');
        expect(links[1].getAttribute('href')).toEqual('/comments/2');
    });

    it('should accept many children', async () => {
        const data = [
            { id: 1, title: 'hello' },
            { id: 2, title: 'world' },
        ];
        const ListContextWatcher = () => {
            const { data } = useListContext();
            if (!data) return null;
            return (
                <ul>
                    {data.map(record => (
                        <li key={record.id}>comment:{record.title}</li>
                    ))}
                </ul>
            );
        };

        render(
            <AdminContext
                dataProvider={testDataProvider({
                    getManyReference: () =>
                        Promise.resolve<any>({ data, total: 2 }),
                })}
            >
                <ThemeProvider theme={theme}>
                    <ReferenceManyField {...defaultProps}>
                        <SingleFieldList>
                            <TextField source="title" />
                        </SingleFieldList>
                        <ListContextWatcher />
                    </ReferenceManyField>
                </ThemeProvider>
            </AdminContext>
        );
        await screen.findByText('hello');
        await screen.findByText('world');
        await screen.findByText('comment:hello');
        await screen.findByText('comment:world');
    });

    it('should render nothing when there are no related records', async () => {
        render(
            <AdminContext
                dataProvider={testDataProvider({
                    getManyReference: () =>
                        Promise.resolve({ data: [], total: 0 }),
                })}
            >
                <ReferenceManyField {...defaultProps}>
                    <SingleFieldList>
                        <TextField source="title" />
                    </SingleFieldList>
                </ReferenceManyField>
            </AdminContext>
        );
        await waitFor(() => {
            expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
            expect(screen.queryAllByRole('link')).toHaveLength(0);
        });
    });

    it('should expose getData with the full list', async () => {
        const data = [
            { id: 1, title: 'hello' },
            { id: 2, title: 'world' },
        ];
        const dataProvider = testDataProvider({
            getManyReference: jest.fn((_resource, params) => {
                const { page, perPage } = params.pagination;
                const start = (page - 1) * perPage;
                return Promise.resolve<any>({
                    data: data.slice(start, start + perPage),
                    total: data.length,
                });
            }),
        });

        const ListContextWatcher = () => {
            const { getData } = useListContext();
            const [count, setCount] = React.useState<number | null>(null);

            React.useEffect(() => {
                if (!getData) return;
                getData().then(records => setCount(records.length));
            }, [getData]);

            return count !== null ? <span>count:{count}</span> : null;
        };

        render(
            <AdminContext dataProvider={dataProvider}>
                <ThemeProvider theme={theme}>
                    <ReferenceManyField {...defaultProps} perPage={1}>
                        <SingleFieldList>
                            <TextField source="title" />
                        </SingleFieldList>
                        <ListContextWatcher />
                    </ReferenceManyField>
                </ThemeProvider>
            </AdminContext>
        );

        await screen.findByText('count:2');
    });

    it('should support record with string identifier', async () => {
        const data = [
            { id: 'abc-1', title: 'hello' },
            { id: 'abc-2', title: 'world' },
        ];
        render(
            <TestMemoryRouter>
                <AdminContext
                    dataProvider={testDataProvider({
                        getManyReference: () =>
                            Promise.resolve<any>({ data, total: 2 }),
                    })}
                >
                    <ReferenceManyField {...defaultProps}>
                        <SingleFieldList>
                            <TextField source="title" />
                        </SingleFieldList>
                    </ReferenceManyField>
                </AdminContext>
            </TestMemoryRouter>
        );

        await waitFor(() => {
            expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
        });
        const links = await screen.findAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0].textContent).toEqual('hello');
        expect(links[1].textContent).toEqual('world');
        expect(links[0].getAttribute('href')).toEqual('/comments/abc-1');
        expect(links[1].getAttribute('href')).toEqual('/comments/abc-2');
    });

    it('should support record with number identifier', async () => {
        const data = [
            { id: 1, title: 'hello' },
            { id: 2, title: 'world' },
        ];
        render(
            <TestMemoryRouter>
                <AdminContext
                    dataProvider={testDataProvider({
                        getManyReference: () =>
                            Promise.resolve<any>({ data, total: 2 }),
                    })}
                >
                    <ReferenceManyField {...defaultProps}>
                        <SingleFieldList>
                            <TextField source="title" />
                        </SingleFieldList>
                    </ReferenceManyField>
                </AdminContext>
            </TestMemoryRouter>
        );
        await waitFor(() => {
            expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
        });
        const links = await screen.findAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0].textContent).toEqual('hello');
        expect(links[1].textContent).toEqual('world');
        expect(links[0].getAttribute('href')).toEqual('/comments/1');
        expect(links[1].getAttribute('href')).toEqual('/comments/2');
    });

    it('should clear selection on bulk delete', async () => {
        render(<Basic />);
        await screen.findByText('War and Peace');
        const checkbox = (
            await screen.findAllByLabelText('ra.action.select_row')
        )[1];
        fireEvent.click(checkbox);
        await screen.findByText('ra.action.bulk_actions');
        screen.getByText('ra.action.delete').click();
        await waitFor(() => {
            expect(
                screen.queryAllByRole('ra.action.bulk_actions')
            ).toHaveLength(0);
        });
    });

    it('should use render prop when provided', async () => {
        render(<WithRenderProp />);
        await waitFor(() => {
            expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
        });
        const items = await screen.findAllByRole('listitem');
        expect(items).toHaveLength(5);
        expect(items[0].textContent).toEqual('War and Peace');
        expect(items[1].textContent).toEqual('Anna Karenina');
        expect(items[2].textContent).toEqual('Resurrection');
        expect(items[3].textContent).toEqual('The Idiot');
        expect(items[4].textContent).toEqual('The Last Day of a Condemned');
    });

    describe('pagination', () => {
        it('should render pagination based on total from getManyReference', async () => {
            const data = [
                { id: 1, title: 'hello' },
                { id: 2, title: 'world' },
            ];
            render(
                <TestMemoryRouter>
                    <AdminContext
                        dataProvider={testDataProvider({
                            getManyReference: () =>
                                Promise.resolve<any>({ data, total: 12 }),
                        })}
                    >
                        <ReferenceManyField
                            {...defaultProps}
                            pagination={<Pagination />}
                        >
                            <SingleFieldList>
                                <TextField source="title" />
                            </SingleFieldList>
                        </ReferenceManyField>
                    </AdminContext>
                </TestMemoryRouter>
            );
            await screen.findByText('hello');
            await screen.findByText('world');
            await screen.findByText('ra.navigation.page_range_info');
            await screen.findByText('1');
            await screen.findByText('2');
        });
        it('should render pagination based on pageInfo from getManyReference', async () => {
            const data = [
                { id: 1, title: 'hello' },
                { id: 2, title: 'world' },
            ];
            render(
                <TestMemoryRouter>
                    <AdminContext
                        dataProvider={testDataProvider({
                            getManyReference: () =>
                                Promise.resolve<any>({
                                    data,
                                    pageInfo: {
                                        hasPreviousPage: false,
                                        hasNextPage: true,
                                    },
                                }),
                        })}
                    >
                        <ReferenceManyField
                            {...defaultProps}
                            pagination={<Pagination />}
                        >
                            <SingleFieldList>
                                <TextField source="title" />
                            </SingleFieldList>
                        </ReferenceManyField>
                    </AdminContext>
                </TestMemoryRouter>
            );
            await screen.findByText('hello');
            await screen.findByText('world');
            await screen.findByText('ra.navigation.partial_page_range_info');
            await screen.findByLabelText('ra.navigation.previous');
            await screen.findByLabelText('ra.navigation.next');
        });
    });

    describe('empty', () => {
        it('should render the empty prop when the record is not found', async () => {
            render(<Empty />);
            await screen.findByText('no books');
        });

        it('should render the empty prop when the permanent filter matches no record', async () => {
            render(<WithPermanentFilter filter={{ year: 1700 }} />);
            await screen.findByText('no books');
        });
    });

    describe('filter', () => {
        it('should apply the permanent filter in addition to the user filters', async () => {
            render(<WithPermanentFilter />);
            await screen.findByText('War and Peace');
            await screen.findByText('The Idiot');
            expect(screen.queryByText('Anna Karenina')).toBeNull();

            fireEvent.change(screen.getByLabelText('Search'), {
                target: { value: 'idiot' },
            });
            await waitFor(
                () => {
                    expect(screen.queryByText('War and Peace')).toBeNull();
                },
                { timeout: 2000 }
            );
            await screen.findByText('The Idiot');
            expect(screen.queryByText('Anna Karenina')).toBeNull();
        });

        it('should use filterDefaultValues as initial filters that users can remove', async () => {
            render(<WithFilterDefaultValues />);
            await screen.findByText('War and Peace');
            expect(screen.queryByText('Anna Karenina')).toBeNull();
            const searchInput =
                screen.getByLabelText<HTMLInputElement>('Search');
            await waitFor(() => {
                expect(searchInput.value).toBe('war');
            });

            fireEvent.change(searchInput, { target: { value: '' } });
            await screen.findByText('Anna Karenina', undefined, {
                timeout: 2000,
            });
            await screen.findByText('War and Peace');
        });

        it('should not let users remove the permanent filter', async () => {
            render(<WithPermanentFilter />);
            await screen.findByText('War and Peace');
            // no user filter yet, so there is nothing to remove
            expect(screen.queryByText('Add filter')).toBeNull();

            fireEvent.change(screen.getByLabelText('Search'), {
                target: { value: 'idiot' },
            });
            await waitFor(
                () => {
                    expect(screen.queryByText('War and Peace')).toBeNull();
                },
                { timeout: 2000 }
            );

            fireEvent.click(await screen.findByText('Add filter'));
            fireEvent.click(await screen.findByText('Remove all filters'));
            await screen.findByText('War and Peace');
            await screen.findByText('The Idiot');
            expect(screen.queryByText('Anna Karenina')).toBeNull();
        });
    });

    describe('"Select all" button', () => {
        it('should be displayed if all the items of the page are selected', async () => {
            render(<WithPagination />);
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(6);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            expect(
                await screen.findByRole('button', { name: 'Select all' })
            ).toBeDefined();
        });
        it('should not be displayed if all item are manually selected', async () => {
            render(
                <WithPagination
                    dataProvider={testDataProvider({
                        getManyReference: () =>
                            Promise.resolve<any>({
                                data: [
                                    {
                                        id: 0,
                                        title: 'War and Peace',
                                        author: 'Leo Tolstoy',
                                        year: 1869,
                                    },
                                    {
                                        id: 1,
                                        title: 'Pride and Prejudice',
                                        author: 'Jane Austen',
                                        year: 1813,
                                    },
                                ],
                                total: 2,
                            }),
                    })}
                />
            );
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(3);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            await screen.findByText('2 items selected');
            expect(
                screen.queryByRole('button', { name: 'Select all' })
            ).toBeNull();
        });
        it('should not be displayed if all items are selected with the "Select all" button', async () => {
            render(<WithPagination />);
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(6);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            await screen.findByText('5 items selected');
            fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
            await screen.findByText('7 items selected');
            expect(
                screen.queryByRole('button', { name: 'Select all' })
            ).toBeNull();
        });
        it('should not be displayed if we reached the limit by a manual selection', async () => {
            render(
                <WithPaginationAndSelectAllLimit
                    limit={2}
                    dataProvider={testDataProvider({
                        getManyReference: () =>
                            Promise.resolve<any>({
                                data: [
                                    {
                                        id: 0,
                                        title: 'War and Peace',
                                        author: 'Leo Tolstoy',
                                        year: 1869,
                                    },
                                    {
                                        id: 1,
                                        title: 'Pride and Prejudice',
                                        author: 'Jane Austen',
                                        year: 1813,
                                    },
                                    {
                                        id: 2,
                                        title: 'The Picture of Dorian Gray',
                                        author: 'Oscar Wilde',
                                        year: 1890,
                                    },
                                ],
                                total: 3,
                            }),
                    })}
                />
            );
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(4);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[1]);
            fireEvent.click(screen.getAllByRole('checkbox')[2]);
            await screen.findByText('2 items selected');
            expect(
                screen.queryByRole('button', { name: 'Select all' })
            ).toBeNull();
        });
        it('should not be displayed if we reached the selectAllLimit by a click on the "Select all" button', async () => {
            render(<WithPaginationAndSelectAllLimit />);
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(6);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            await screen.findByText('5 items selected');
            fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
            await screen.findByText('6 items selected');
            await screen.findByText(
                'There are too many elements to select them all. Only the first 6 elements were selected.'
            );
            expect(
                screen.queryByRole('button', { name: 'Select all' })
            ).toBeNull();
        });
        it('should select all items', async () => {
            render(<WithPagination />);
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(6);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            await screen.findByText('5 items selected');
            fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
            await screen.findByText('7 items selected');
        });
        it('should select the maximum items possible until we reach the selectAllLimit', async () => {
            render(<WithPaginationAndSelectAllLimit />);
            await waitFor(() => {
                expect(screen.queryAllByRole('checkbox')).toHaveLength(6);
            });
            fireEvent.click(screen.getAllByRole('checkbox')[0]);
            await screen.findByText('5 items selected');
            fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
            await screen.findByText('6 items selected');
            await screen.findByText(
                'There are too many elements to select them all. Only the first 6 elements were selected.'
            );
        });
    });
    it('should render the default offline component node when offline', async () => {
        render(<Offline />);
        fireEvent.click(await screen.findByText('Simulate offline'));
        fireEvent.click(await screen.findByText('Toggle Child'));
        await screen.findByText('No connectivity. Could not fetch data.');
        fireEvent.click(await screen.findByText('Simulate online'));
        await screen.findByText("Harry Potter and the Philosopher's Stone");
        expect(
            screen.queryByText('No connectivity. Could not fetch data.')
        ).toBeNull();
        fireEvent.click(await screen.findByText('Simulate offline'));
        await screen.findByText('You are offline, the data may be outdated');
        fireEvent.click(screen.getByLabelText('Go to page 2'));
        await screen.findByText('No connectivity. Could not fetch data.');
        fireEvent.click(screen.getByLabelText('Go to page 1'));
        await screen.findByText("Harry Potter and the Philosopher's Stone");
        fireEvent.click(await screen.findByText('Simulate online'));
    });
    it('should render the custom offline component node when offline', async () => {
        const CustomOffline = () => {
            return <Alert severity="warning">You are offline!</Alert>;
        };
        render(<Offline offline={<CustomOffline />} />);
        fireEvent.click(await screen.findByText('Simulate offline'));
        fireEvent.click(await screen.findByText('Toggle Child'));
        await screen.findByText('You are offline!');
        fireEvent.click(await screen.findByText('Simulate online'));
        await screen.findByText("Harry Potter and the Philosopher's Stone");
        expect(screen.queryByText('You are offline!')).toBeNull();
        fireEvent.click(await screen.findByText('Simulate offline'));
        await screen.findByText('You are offline, the data may be outdated');
        fireEvent.click(screen.getByLabelText('Go to page 2'));
        await screen.findByText('You are offline!');
        fireEvent.click(screen.getByLabelText('Go to page 1'));
        await screen.findByText("Harry Potter and the Philosopher's Stone");
        fireEvent.click(await screen.findByText('Simulate online'));
    });
});
