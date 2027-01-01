import * as React from 'react';
import {
    CoreAdminContext,
    ListContextProvider,
    downloadCSV,
    testDataProvider,
    DataProvider,
    FilterPayload,
    SortPayload,
    useDataProvider,
    useListContext,
} from 'ra-core';
import DownloadIcon from '@mui/icons-material/GetApp';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import fakeRestDataProvider from 'ra-data-fakerest';

import { Button } from './Button';
import { ExportButton } from './ExportButton';

export default { title: 'ra-ui-materialui/button/ExportButton' };

const theme = createTheme();

const dataProvider = testDataProvider({
    getList: () => Promise.resolve({ data: [], total: 0 }),
});

const simpleExporter = records => {
    const header = 'id,title';
    const rows = records.map(
        record => `${record.id},${record.title ?? record.name ?? ''}`
    );
    downloadCSV([header, ...rows].join('\n'), 'export');
};

export const Basic = () => (
    <CoreAdminContext dataProvider={dataProvider}>
        <ThemeProvider theme={theme}>
            <ListContextProvider
                value={
                    {
                        resource: 'posts',
                        filterValues: {},
                        exporter: simpleExporter,
                        total: 1,
                    } as any
                }
            >
                <ExportButton />
            </ListContextProvider>
        </ThemeProvider>
    </CoreAdminContext>
);

export const WithGetData = () => (
    <CoreAdminContext dataProvider={dataProvider}>
        <ThemeProvider theme={theme}>
            <ListContextProvider
                value={
                    {
                        resource: 'posts',
                        filterValues: {},
                        exporter: simpleExporter,
                        total: 1,
                        getData: () =>
                            Promise.resolve([{ id: 1, title: 'Book' }]),
                    } as any
                }
            >
                <ExportButton />
            </ListContextProvider>
        </ThemeProvider>
    </CoreAdminContext>
);

// A custom List action. Only the server needs to load all matching records.
const ServerExportButton = ({
    exportId,
    download = downloadCSV,
}: {
    exportId: string;
    download?: typeof downloadCSV;
}) => {
    const { resource, filterValues, filter, sort, total } = useListContext();
    const provider = useDataProvider<
        DataProvider & {
            requestExport: (
                resource: string,
                params: { id: string; filter: FilterPayload; sort: SortPayload }
            ) => Promise<{ id: string }>;
            getExport: (
                id: string
            ) => Promise<
                | { status: 'pending' | 'failed' }
                | { status: 'succeeded'; csv: string }
            >;
        }
    >();
    const button = React.useRef<HTMLButtonElement>(null);
    const [id, setId] = React.useState<string>();
    const [busy, setBusy] = React.useState(false);
    const [message, setMessage] = React.useState('');

    const handleClick = async () => {
        setBusy(true);
        try {
            if (!id) {
                // The request can succeed even if its reply is lost.
                setId(exportId);
                const job = await provider.requestExport(resource, {
                    id: exportId,
                    filter: { ...filterValues, ...filter },
                    sort,
                });
                if (job.id !== exportId) {
                    throw new Error('Unexpected export ID');
                }
                setMessage('Export requested.');
                return;
            }
            // Read the original export even if the list has changed.
            const job = await provider.getExport(id);
            // The user may have left this list while the request was in flight.
            if (!button.current) return;
            if (job.status === 'pending') {
                setMessage('Still preparing the CSV.');
            } else if (job.status === 'succeeded') {
                if (typeof job.csv !== 'string') throw new Error('Missing CSV');
                download(job.csv, resource);
                setId(undefined);
                setMessage('Download started.');
            } else if (job.status === 'failed') {
                setId(undefined);
                setMessage('Export failed.');
            } else {
                throw new Error('Unknown export status');
            }
        } catch {
            setMessage(
                id
                    ? 'Could not check the export. Try checking again.'
                    : 'Request unconfirmed. Check the original export.'
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Button
                ref={button}
                label={id ? 'Check export' : 'Request export'}
                disabled={busy || (!id && total === 0)}
                onClick={handleClick}
            >
                <DownloadIcon />
            </Button>
            <span role="status">{message}</span>
        </>
    );
};

// This story has a single fixed report. Use a distinct ID for each new export.
const novemberExportId = 'posts-2026-11-DESC';

// Simulate one pending check before the server finishes the export.
const createExportProvider = () => {
    const server = fakeRestDataProvider({
        exports: [
            {
                id: novemberExportId,
                status: 'succeeded',
                csv: 'id,title\n2,Second post\n1,First post',
            },
        ],
    });
    let pending = false;
    return {
        ...server,
        requestExport: async (_resource: string, { id }: { id: string }) => {
            pending = true;
            return { id };
        },
        getExport: async (id: string) => {
            if (pending) {
                pending = false;
                return { status: 'pending' };
            }
            const { data } = await server.getOne('exports', { id });
            return data;
        },
    };
};

export const ServerSide = ({
    provider,
    download,
}: {
    provider?: DataProvider;
    download?: typeof downloadCSV;
}) => {
    const [demo] = React.useState(createExportProvider);
    return (
        <CoreAdminContext dataProvider={provider ?? demo}>
            <ThemeProvider theme={theme}>
                <ListContextProvider
                    value={
                        {
                            resource: 'posts',
                            filterValues: { month: '2026-11' },
                            filter: { published: true },
                            sort: { field: 'id', order: 'DESC' },
                            total: 2,
                        } as any
                    }
                >
                    <ServerExportButton
                        exportId={novemberExportId}
                        download={download}
                    />
                </ListContextProvider>
            </ThemeProvider>
        </CoreAdminContext>
    );
};
