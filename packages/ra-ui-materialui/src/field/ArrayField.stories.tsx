import * as React from 'react';
import {
    I18nContextProvider,
    RecordContextProvider,
    useListContext,
    useRecordContext,
    testDataProvider,
    TestMemoryRouter,
    ResourceContextProvider,
    downloadCSV,
    RecordsIterator,
} from 'ra-core';
import polyglotI18nProvider from 'ra-i18n-polyglot';
import englishMessages from 'ra-language-english';
import { Card, ThemeProvider, createTheme } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AdminContext } from '../AdminContext';
import { ArrayField } from './ArrayField';
import { DataTable, Datagrid, SingleFieldList } from '../list';
import { ChipField } from './ChipField';
import { SimpleShowLayout } from '../detail';
import { TextField } from './TextField';
import { Pagination } from '../list/pagination';
import { Button, ExportButton } from '../button';

export default { title: 'ra-ui-materialui/fields/ArrayField' };

const books = [
    { id: 1, title: 'War and Peace', author_id: 1 },
    { id: 2, title: 'Les Misérables', author_id: 2 },
    { id: 3, title: 'Anna Karenina', author_id: 1 },
    { id: 4, title: 'The Count of Monte Cristo', author_id: 3 },
    { id: 5, title: 'Resurrection', author_id: 1 },
];

const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
        <TestMemoryRouter>
            <ResourceContextProvider value="authors">
                {children}
            </ResourceContextProvider>
        </TestMemoryRouter>
    </QueryClientProvider>
);

export const Basic = () => (
    <Wrapper>
        <ArrayField record={{ id: 123, books }} source="books">
            <SingleFieldList linkType={false}>
                <ChipField source="title" />
            </SingleFieldList>
        </ArrayField>
    </Wrapper>
);

export const WithRecordsIterator = () => (
    <TestMemoryRouter>
        <ArrayField record={{ id: 123, books }} source="books">
            <ul>
                <RecordsIterator
                    render={record => <li key={record.id}>{record.title}</li>}
                />
            </ul>
        </ArrayField>
    </TestMemoryRouter>
);

const i18nProvider = polyglotI18nProvider(() => englishMessages);

export const PerPage = () => (
    <ThemeProvider theme={createTheme()}>
        <Wrapper>
            <I18nContextProvider value={i18nProvider}>
                <ArrayField
                    record={{ id: 123, books }}
                    source="books"
                    perPage={2}
                >
                    <SingleFieldList linkType={false}>
                        <ChipField source="title" />
                    </SingleFieldList>
                    <Pagination />
                </ArrayField>
            </I18nContextProvider>
        </Wrapper>
    </ThemeProvider>
);

export const Sort = () => (
    <Wrapper>
        <ArrayField
            record={{ id: 123, books }}
            source="books"
            sort={{ field: 'title', order: 'ASC' }}
        >
            <SingleFieldList linkType={false}>
                <ChipField source="title" />
            </SingleFieldList>
        </ArrayField>
    </Wrapper>
);

export const Filter = () => (
    <Wrapper>
        <ArrayField
            record={{ id: 123, books }}
            source="books"
            filter={{ title: 'Anna Karenina' }}
        >
            <SingleFieldList linkType={false}>
                <ChipField source="title" />
            </SingleFieldList>
        </ArrayField>
    </Wrapper>
);

export const Label = () => (
    <Wrapper>
        <SimpleShowLayout record={{ id: 123, books }}>
            <ArrayField source="books" label="List of Books">
                <SingleFieldList linkType={false}>
                    <ChipField source="title" />
                </SingleFieldList>
            </ArrayField>
        </SimpleShowLayout>
    </Wrapper>
);

interface Author {
    id: number;
    name: string;
    books: { id: number; title: string }[];
}

export const Generic = () => (
    <TestMemoryRouter>
        <ArrayField<Author> source="books">
            <SingleFieldList linkType={false}>
                <ChipField source="title" />
            </SingleFieldList>
        </ArrayField>
    </TestMemoryRouter>
);

const SortButton = () => {
    const { setSort } = useListContext();
    return (
        <button onClick={() => setSort({ field: 'title', order: 'ASC' })}>
            Sort by title
        </button>
    );
};

const FilterButton = () => {
    const { setFilters } = useListContext();
    return (
        <button onClick={() => setFilters({ title: 'Resurrection' }, {})}>
            Filter by title
        </button>
    );
};

const SelectedChip = () => {
    const { selectedIds, onToggleItem } = useListContext();
    const record = useRecordContext();
    if (!record) return null;
    return (
        <ChipField
            source="title"
            clickable
            onClick={() => {
                onToggleItem(record.id);
            }}
            color={selectedIds.includes(record.id) ? 'primary' : 'default'}
        />
    );
};

export const ListContext = () => (
    <QueryClientProvider client={new QueryClient()}>
        <TestMemoryRouter>
            <ArrayField record={{ id: 123, books }} source="books">
                <ResourceContextProvider value="books">
                    <SingleFieldList sx={{ p: 2 }} linkType={false}>
                        <SelectedChip />
                    </SingleFieldList>
                </ResourceContextProvider>
                <SortButton /> <FilterButton />
            </ArrayField>
        </TestMemoryRouter>
    </QueryClientProvider>
);

const simpleExporter = records => {
    const header = 'id,title';
    const rows = records.map(
        record => `${record.id},${record.title ?? record.name ?? ''}`
    );
    downloadCSV([header, ...rows].join('\n'), 'export');
};

export const WithExporter = () => (
    <Wrapper>
        <AdminContext
            dataProvider={testDataProvider({
                getList: () => Promise.resolve({ data: [], total: 0 }),
            })}
        >
            <Card sx={{ m: 1, p: 1 }}>
                <ArrayField
                    record={{ id: 123, books }}
                    source="books"
                    exporter={simpleExporter}
                >
                    <SingleFieldList linkType={false}>
                        <ChipField source="title" />
                    </SingleFieldList>
                    <ExportButton />
                </ArrayField>
            </Card>
        </AdminContext>
    </Wrapper>
);

export const InShowLayout = () => (
    <TestMemoryRouter>
        <AdminContext>
            <ResourceContextProvider value="posts">
                <RecordContextProvider
                    value={{
                        id: 123,
                        title: 'Lorem Ipsum Sit Amet',
                        tags: [
                            { name: 'dolor' },
                            { name: 'sit' },
                            { name: 'amet' },
                        ],
                        backlinks: [
                            {
                                uuid: '34fdf393-f449-4b04-a423-38ad02ae159e',
                                date: '2012-08-10T00:00:00.000Z',
                                url: 'http://example.com/foo/bar.html',
                            },
                            {
                                uuid: 'd907743a-253d-4ec1-8329-404d4c5e6cf1',
                                date: '2012-08-14T00:00:00.000Z',
                                url: 'https://blog.johndoe.com/2012/08/12/foobar.html',
                            },
                        ],
                    }}
                >
                    <Card sx={{ m: 1, p: 1 }}>
                        <SimpleShowLayout>
                            <TextField source="title" />
                            <ArrayField source="tags">
                                <SingleFieldList linkType={false}>
                                    <ChipField source="name" size="small" />
                                </SingleFieldList>
                            </ArrayField>
                            <ArrayField source="backlinks">
                                <DataTable bulkActionButtons={false}>
                                    <DataTable.Col source="uuid" />
                                    <DataTable.Col source="date" />
                                    <DataTable.Col source="url" />
                                </DataTable>
                            </ArrayField>
                        </SimpleShowLayout>
                    </Card>
                </RecordContextProvider>
            </ResourceContextProvider>
        </AdminContext>
    </TestMemoryRouter>
);

const backlinks = [
    {
        id: 1,
        date: '2012-08-10T00:00:00.000Z',
        url: 'http://example.com/foo/bar.html',
    },
    {
        id: 2,
        date: '2012-08-14T00:00:00.000Z',
        url: 'https://blog.johndoe.com/2012/08/12/foobar.html',
    },
];

const CopyUrlsButton = () => {
    const { data, selectedIds } = useListContext();
    return (
        <Button
            label="Copy URLs"
            onClick={() =>
                navigator.clipboard.writeText(
                    data
                        .filter(item => selectedIds.includes(item.id))
                        .map(item => item.url)
                        .join('\n')
                )
            }
        />
    );
};

export const BulkActionButtons = ({
    iterator = 'DataTable',
    bulkActionButtons = 'default',
}: {
    iterator?: 'DataTable' | 'Datagrid';
    bulkActionButtons?: 'default' | 'custom' | 'true';
}) => {
    const iteratorBulkActionButtons = {
        default: undefined,
        custom: <CopyUrlsButton />,
        true: true,
    }[bulkActionButtons];
    return (
        <TestMemoryRouter>
            <AdminContext>
                <ResourceContextProvider value="posts">
                    <RecordContextProvider
                        value={{
                            id: 123,
                            title: 'Lorem Ipsum Sit Amet',
                            backlinks,
                        }}
                    >
                        <Card sx={{ m: 1, p: 1 }}>
                            <SimpleShowLayout>
                                <TextField source="title" />
                                <ArrayField source="backlinks">
                                    {iterator === 'DataTable' ? (
                                        <DataTable
                                            bulkActionButtons={
                                                iteratorBulkActionButtons
                                            }
                                        >
                                            <DataTable.Col source="date" />
                                            <DataTable.Col source="url" />
                                        </DataTable>
                                    ) : (
                                        <Datagrid
                                            bulkActionButtons={
                                                iteratorBulkActionButtons
                                            }
                                        >
                                            <TextField source="date" />
                                            <TextField source="url" />
                                        </Datagrid>
                                    )}
                                </ArrayField>
                            </SimpleShowLayout>
                        </Card>
                    </RecordContextProvider>
                </ResourceContextProvider>
            </AdminContext>
        </TestMemoryRouter>
    );
};

BulkActionButtons.argTypes = {
    iterator: {
        options: ['DataTable', 'Datagrid'],
        control: { type: 'select' },
    },
    bulkActionButtons: {
        options: ['default', 'custom', 'true'],
        control: { type: 'select' },
    },
};
