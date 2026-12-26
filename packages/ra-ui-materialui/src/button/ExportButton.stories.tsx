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
const ServerExportButton = ({ download = downloadCSV }) => {
    const { resource, filterValues, filter, sort, total } = useListContext();
    const provider = useDataProvider<
        DataProvider & {
            requestExport: (
                resource: string,
                params: { filter: FilterPayload; sort: SortPayload }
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
                const job = await provider.requestExport(resource, {
                    filter: { ...filterValues, ...filter },
                    sort,
                });
                if (typeof job.id !== 'string' || !job.id) {
                    throw new Error('Missing export ID');
                }
                setId(job.id);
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
                    : 'Check the server before requesting another export.'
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

// Simulate one pending check before the server finishes the export.
const createExportProvider = () => {
    const server = fakeRestDataProvider({
        exports: [
            {
                id: 'november',
                status: 'succeeded',
                csv: 'id,title\n2,Second post\n1,First post',
            },
        ],
    });
    let pending = false;
    return {
        ...server,
        requestExport: async () => {
            pending = true;
            return { id: 'november' };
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
                    <ServerExportButton download={download} />
                </ListContextProvider>
            </ThemeProvider>
        </CoreAdminContext>
    );
};
