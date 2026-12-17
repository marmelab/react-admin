import * as React from 'react';

import {
    CoreAdminContext,
    RecordContextProvider,
    ResourceContextProvider,
    TestMemoryRouter,
    useIsOffline,
    IsOffline,
    downloadCSV,
} from 'ra-core';
import { Admin, ListGuesser, Resource } from 'react-admin';
import type { AdminProps } from 'react-admin';
import polyglotI18nProvider from 'ra-i18n-polyglot';
import englishMessages from 'ra-language-english';
import fakeDataProvider from 'ra-data-fakerest';
import { onlineManager } from '@tanstack/react-query';
import { Alert, ThemeProvider, Box, Stack } from '@mui/material';
import { createTheme } from '@mui/material/styles';

import { TextField } from '../field';
import { ReferenceManyField } from './ReferenceManyField';
import {
    BulkActionsToolbar,
    DataTable,
    FilterButton,
    Pagination,
    SingleFieldList,
    FilterForm,
} from '../list';
import { Notification } from '../layout/Notification';
import { TextInput } from '../input';
import { Edit } from '../detail';
import { SimpleForm } from '../form';
import { ExportButton, SelectAllButton, BulkDeleteButton } from '../button';

export default { title: 'ra-ui-materialui/fields/ReferenceManyField' };

const author = { id: 1, name: 'Leo Tolstoi' };
const authors = [
    author,
    { id: 2, name: 'Victor Hugo' },
    { id: 3, name: 'Alexandre Dumas' },
    { id: 4, name: 'J.K. Rowling' },
];
let books = [
    { id: 1, title: 'War and Peace', author_id: 1, year: 1869 },
    { id: 2, title: 'Les Misérables', author_id: 2, year: 1862 },
    { id: 3, title: 'Anna Karenina', author_id: 1, year: 1877 },
    { id: 4, title: 'The Count of Monte Cristo', author_id: 3, year: 1844 },
    { id: 5, title: 'Resurrection', author_id: 1, year: 1899 },
    { id: 6, title: 'The Three Musketeers', author_id: 3, year: 1844 },
    { id: 7, title: 'The Idiot', author_id: 1, year: 1869 },
    { id: 8, title: 'The Last Day of a Condemned', author_id: 1, year: 1869 },
    { id: 9, title: 'The Queen Margot', author_id: 3, year: 1844 },
    {
        id: 10,
        title: "Harry Potter and the Philosopher's Stone",
        author_id: 4,
        year: 1997,
    },
    {
        id: 11,
        title: 'Harry Potter and the Chamber of Secrets',
        author_id: 4,
        year: 1998,
    },
    {
        id: 12,
        title: 'Harry Potter and the Prisoner of Azkaban',
        author_id: 4,
        year: 1999,
    },
    {
        id: 13,
        title: 'Harry Potter and the Goblet of Fire',
        author_id: 4,
        year: 2000,
    },
    {
        id: 14,
        title: 'Harry Potter and the Order of the Phoenix',
        author_id: 4,
        year: 2003,
    },
    {
        id: 15,
        title: 'Harry Potter and the Half-Blood Prince',
        author_id: 4,
        year: 2005,
    },
    {
        id: 16,
        title: 'Harry Potter and the Deathly Hallows',
        author_id: 4,
        year: 2007,
    },
];

const fullDataProvider = fakeDataProvider(
    { books, authors },
    process.env.NODE_ENV === 'development'
);

const defaultDataProvider = {
    getManyReference: (resource, params) => {
        const result = books
            .filter(book => book.author_id === params.id)
            .filter(book =>
                params?.filter?.q
                    ? book.title
                          .toLowerCase()
                          .includes(params.filter.q.toLowerCase())
                    : true
            );
        return Promise.resolve({
            data: result,
            total: result.length,
        });
    },
    deleteMany: (resource, params) => {
        const ids = params.ids;
        books = books.filter(book => !ids.includes(book.id));
        return Promise.resolve({ data: ids });
    },
} as any;

const Wrapper = ({
    children,
    i18nProvider,
    dataProvider = defaultDataProvider,
    record = author,
}: any) => (
    <ThemeProvider theme={createTheme()}>
        <CoreAdminContext
            dataProvider={dataProvider}
            i18nProvider={i18nProvider}
        >
            <ResourceContextProvider value="authors">
                <RecordContextProvider value={record}>
                    <Box mx={2} mt={7}>
                        {children}
                    </Box>
                </RecordContextProvider>
            </ResourceContextProvider>
            <Notification />
        </CoreAdminContext>
    </ThemeProvider>
);

export const Basic = () => (
    <Wrapper>
        <ReferenceManyField reference="books" target="author_id">
            <DataTable>
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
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
        <ReferenceManyField
            reference="books"
            target="author_id"
            exporter={simpleExporter}
        >
            <ExportButton />
            <DataTable>
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const Empty = () => (
    <Wrapper
        dataProvider={fakeDataProvider(
            { authors, books: [] },
            process.env.NODE_ENV === 'development'
        )}
    >
        <ReferenceManyField
            reference="books"
            target="author_id"
            empty="no books"
        >
            <DataTable>
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const WithSingleFieldList = () => (
    <Wrapper>
        <ReferenceManyField reference="books" target="author_id">
            <SingleFieldList sx={{ gap: 1 }}>
                <TextField source="title" />
            </SingleFieldList>
        </ReferenceManyField>
    </Wrapper>
);

const filters = [<TextInput source="q" label="Search" />];

export const WithFilter = () => (
    <Wrapper>
        <ReferenceManyField reference="books" target="author_id">
            <FilterButton filters={filters} />
            <FilterForm filters={filters} />
            <DataTable bulkActionButtons={false}>
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

const alwaysOnFilters = [<TextInput source="q" label="Search" alwaysOn />];

export const WithPermanentFilter = ({
    filter = { year: 1869 },
}: {
    filter?: any;
}) => (
    <Wrapper
        dataProvider={fullDataProvider}
        i18nProvider={polyglotI18nProvider(() => englishMessages)}
    >
        <ReferenceManyField
            reference="books"
            target="author_id"
            filter={filter}
            empty="no books"
        >
            <FilterButton filters={alwaysOnFilters} />
            <FilterForm filters={alwaysOnFilters} />
            <DataTable bulkActionButtons={false}>
                <DataTable.Col source="title" />
                <DataTable.Col source="year" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const WithFilterDefaultValues = () => (
    <Wrapper
        dataProvider={fullDataProvider}
        i18nProvider={polyglotI18nProvider(() => englishMessages)}
    >
        <ReferenceManyField
            reference="books"
            target="author_id"
            filterDefaultValues={{ q: 'war' }}
        >
            <FilterButton filters={alwaysOnFilters} />
            <FilterForm filters={alwaysOnFilters} />
            <DataTable bulkActionButtons={false}>
                <DataTable.Col source="title" />
                <DataTable.Col source="year" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const WithMeta = () => (
    <Wrapper>
        <ReferenceManyField
            reference="books"
            target="author_id"
            queryOptions={{
                meta: { foo: 'bar' },
            }}
        >
            <DataTable>
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const StoreKey = () => (
    <Wrapper>
        <Stack direction="row" spacing={2}>
            <ReferenceManyField
                reference="books"
                target="author_id"
                queryOptions={{
                    meta: { foo: 'bar' },
                }}
            >
                <DataTable>
                    <DataTable.Col source="title" />
                </DataTable>
            </ReferenceManyField>
            <ReferenceManyField
                reference="books"
                target="author_id"
                queryOptions={{
                    meta: { foo: 'bar' },
                }}
                storeKey="custom"
            >
                <DataTable>
                    <DataTable.Col source="title" />
                </DataTable>
            </ReferenceManyField>
        </Stack>
    </Wrapper>
);

export const WithPagination = ({
    dataProvider = fullDataProvider,
    selectAllButton,
}: {
    dataProvider?: AdminProps['dataProvider'];
    selectAllButton?: React.ReactElement;
}) => (
    <Wrapper
        i18nProvider={polyglotI18nProvider(() => englishMessages)}
        dataProvider={dataProvider}
        record={authors[3]}
    >
        <ReferenceManyField
            reference="books"
            target="author_id"
            pagination={<Pagination />}
            perPage={5}
        >
            <DataTable
                bulkActionsToolbar={
                    <BulkActionsToolbar selectAllButton={selectAllButton}>
                        <BulkDeleteButton />
                    </BulkActionsToolbar>
                }
            >
                <DataTable.Col source="title" />
            </DataTable>
        </ReferenceManyField>
    </Wrapper>
);

export const WithPaginationAndSelectAllLimit = ({
    dataProvider,
    limit = 6,
}: {
    dataProvider?: AdminProps['dataProvider'];
    limit?: number;
}) => (
    <WithPagination
        selectAllButton={<SelectAllButton limit={limit} />}
        dataProvider={dataProvider}
    />
);

const AuthorEdit = () => (
    <Edit>
        <SimpleForm>
            <TextInput source="name" />
            <ReferenceManyField
                reference="books"
                target="author_id"
                pagination={<Pagination />}
                perPage={5}
            >
                <ExportButton />
                <DataTable>
                    <DataTable.Col source="title" />
                    <DataTable.Col source="year" />
                </DataTable>
            </ReferenceManyField>
        </SimpleForm>
    </Edit>
);

export const FullApp = () => (
    <TestMemoryRouter initialEntries={['/authors/4']}>
        <Admin
            dataProvider={fullDataProvider}
            i18nProvider={polyglotI18nProvider(() => englishMessages)}
        >
            <Resource name="authors" list={ListGuesser} edit={AuthorEdit} />
            <Resource name="books" list={ListGuesser} />
        </Admin>
    </TestMemoryRouter>
);

export const WithRenderProp = () => (
    <Wrapper>
        <ReferenceManyField
            reference="books"
            target="author_id"
            render={({ error, isPending, data }) => {
                if (isPending) {
                    return <p>Loading...</p>;
                }

                if (error) {
                    return <p style={{ color: 'red' }}>{error.message}</p>;
                }
                return (
                    <>
                        {data?.map((datum, index) => (
                            <li role="listitem" key={index}>
                                {datum.title}
                            </li>
                        ))}
                    </>
                );
            }}
        />
    </Wrapper>
);

export const Offline = ({ offline }: { offline?: React.ReactNode }) => (
    <Wrapper
        i18nProvider={polyglotI18nProvider(() => englishMessages)}
        dataProvider={defaultDataProvider}
        record={authors[3]}
    >
        <RenderChildOnDemand>
            <ReferenceManyField
                reference="books"
                target="author_id"
                pagination={<Pagination />}
                perPage={5}
                offline={offline}
            >
                <IsOffline>
                    <Alert severity="warning">
                        You are offline, the data may be outdated
                    </Alert>
                </IsOffline>
                <DataTable>
                    <DataTable.Col source="title" />
                </DataTable>
            </ReferenceManyField>
        </RenderChildOnDemand>
        <SimulateOfflineButton />
    </Wrapper>
);

const CustomOffline = () => {
    return <Alert severity="warning">You are offline!</Alert>;
};

Offline.args = {
    offline: 'default',
};

Offline.argTypes = {
    offline: {
        name: 'Offline component',
        control: { type: 'radio' },
        options: ['default', 'custom'],
        mapping: {
            default: undefined,
            custom: <CustomOffline />,
        },
    },
};

const SimulateOfflineButton = () => {
    const isOffline = useIsOffline();
    return (
        <button
            type="button"
            onClick={() => onlineManager.setOnline(isOffline)}
        >
            {isOffline ? 'Simulate online' : 'Simulate offline'}
        </button>
    );
};

const RenderChildOnDemand = ({ children }) => {
    const [showChild, setShowChild] = React.useState(false);
    return (
        <>
            <button onClick={() => setShowChild(!showChild)}>
                Toggle Child
            </button>
            {showChild && <div>{children}</div>}
        </>
    );
};
