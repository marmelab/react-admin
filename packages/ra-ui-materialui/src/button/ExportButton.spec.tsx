import * as React from 'react';
import {
    act,
    screen,
    render,
    waitFor,
    fireEvent,
} from '@testing-library/react';
import expect from 'expect';
import {
    CoreAdminContext,
    testDataProvider,
    ListContextProvider,
} from 'ra-core';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import { ExportButton } from './ExportButton';
import { ServerSide } from './ExportButton.stories';

const theme = createTheme();
const novemberId = 'posts-2026-11-DESC';

describe('<ExportButton />', () => {
    it('should invoke dataProvider with meta', async () => {
        const exporter = jest.fn().mockName('exporter');
        const dataProvider = testDataProvider({
            getList: jest.fn().mockResolvedValueOnce({ data: [], total: 0 }),
        });

        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <ThemeProvider theme={theme}>
                    <ListContextProvider
                        value={
                            {
                                resource: 'test',
                                filterValues: { filters: 'override' },
                            } as any
                        }
                    >
                        <ExportButton
                            exporter={exporter}
                            meta={{ pass: 'meta' }}
                        />
                    </ListContextProvider>
                </ThemeProvider>
            </CoreAdminContext>
        );

        fireEvent.click(screen.getByLabelText('ra.action.export'));

        await waitFor(() => {
            expect(dataProvider.getList).toHaveBeenCalledWith('test', {
                filter: { filters: 'override' },
                pagination: { page: 1, perPage: 1000 },
                meta: { pass: 'meta' },
            });

            expect(exporter).toHaveBeenCalled();
        });
    });

    it('should use getData from the ListContext when available', async () => {
        const exporter = jest.fn().mockName('exporter');
        const getData = jest.fn().mockResolvedValueOnce([{ id: 1 }]);
        const dataProvider = testDataProvider({
            getList: jest.fn().mockResolvedValueOnce({ data: [], total: 0 }),
        });

        render(
            <CoreAdminContext dataProvider={dataProvider}>
                <ThemeProvider theme={theme}>
                    <ListContextProvider
                        value={
                            {
                                resource: 'test',
                                filterValues: {},
                                getData,
                            } as any
                        }
                    >
                        <ExportButton
                            exporter={exporter}
                            meta={{ pass: 'meta' }}
                        />
                    </ListContextProvider>
                </ThemeProvider>
            </CoreAdminContext>
        );

        fireEvent.click(screen.getByLabelText('ra.action.export'));

        await waitFor(() => {
            expect(getData).toHaveBeenCalledWith({
                maxResults: 1000,
                meta: { pass: 'meta' },
            });
            expect(dataProvider.getList).not.toHaveBeenCalled();
            expect(exporter).toHaveBeenCalled();
            const [call] = exporter.mock.calls;
            expect(call[0]).toEqual([{ id: 1 }]);
            expect(call[1]).toEqual(expect.any(Function));
            expect(call[3]).toBe('test');
        });
    });

    it('should check the same export without fetching pages', async () => {
        const download = jest.fn();
        const provider = testDataProvider({
            getList: jest.fn(),
            requestExport: jest.fn().mockResolvedValue({ id: novemberId }),
            getExport: jest
                .fn()
                .mockResolvedValueOnce({ data: {} })
                .mockResolvedValueOnce({ status: 'pending' })
                .mockResolvedValueOnce({
                    status: 'succeeded',
                    csv: 'id,title\n2,Second post\n1,First post',
                }),
        });

        render(<ServerSide provider={provider} download={download} />);

        fireEvent.click(screen.getByLabelText('Request export'));
        await screen.findByText('Export requested.');
        expect(provider.requestExport).toHaveBeenCalledWith('posts', {
            id: novemberId,
            filter: { month: '2026-11', published: true },
            sort: { field: 'id', order: 'DESC' },
        });

        fireEvent.click(screen.getByLabelText('Check export'));
        await screen.findByText(
            'Could not check the export. Try checking again.'
        );
        expect(download).not.toHaveBeenCalled();

        fireEvent.click(screen.getByLabelText('Check export'));
        await screen.findByText('Still preparing the CSV.');
        expect(download).not.toHaveBeenCalled();

        fireEvent.click(screen.getByLabelText('Check export'));
        await screen.findByText('Download started.');
        expect(provider.requestExport).toHaveBeenCalledTimes(1);
        expect(provider.getExport.mock.calls).toEqual([
            [novemberId],
            [novemberId],
            [novemberId],
        ]);
        expect(provider.getList).not.toHaveBeenCalled();
        expect(download).toHaveBeenCalledWith(
            'id,title\n2,Second post\n1,First post',
            'posts'
        );
    });

    it('should check the original ID after a lost reply', async () => {
        const download = jest.fn();
        const provider = testDataProvider({
            requestExport: jest
                .fn()
                .mockRejectedValue(new DOMException('Timed out', 'AbortError')),
            getExport: jest.fn().mockResolvedValue({
                status: 'succeeded',
                csv: 'id,title',
            }),
        });
        render(<ServerSide provider={provider} download={download} />);

        fireEvent.click(screen.getByLabelText('Request export'));
        await screen.findByText(
            'Request unconfirmed. Check the original export.'
        );
        fireEvent.click(screen.getByLabelText('Check export'));
        await screen.findByText('Download started.');
        expect(provider.requestExport).toHaveBeenCalledTimes(1);
        expect(provider.getExport).toHaveBeenCalledWith(novemberId);
        expect(download).toHaveBeenCalledWith('id,title', 'posts');
    });

    it('should skip a download after the list unmounts', async () => {
        const download = jest.fn();
        let finish: (result: unknown) => void;
        const pending = new Promise(resolve => {
            finish = resolve;
        });
        const provider = testDataProvider({
            requestExport: async () => ({ id: novemberId }),
            getExport: jest.fn().mockReturnValue(pending),
        });
        const { unmount } = render(
            <ServerSide provider={provider} download={download} />
        );
        fireEvent.click(screen.getByLabelText('Request export'));
        await screen.findByText('Export requested.');
        fireEvent.click(screen.getByLabelText('Check export'));
        expect(provider.getExport).toHaveBeenCalledWith(novemberId);
        unmount();

        await act(async () => {
            finish({ status: 'succeeded', csv: 'id,title' });
            await pending;
        });
        expect(download).not.toHaveBeenCalled();
    });
});
