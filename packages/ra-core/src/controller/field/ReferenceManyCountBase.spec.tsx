import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
    AccessControl,
    Basic,
    Link,
    ErrorState,
    LoadingState,
    Offline,
    WithRender,
    Wrapper,
} from './ReferenceManyCountBase.stories';
import { RecordContextProvider } from '../record';
import { ReferenceManyCountBase } from './ReferenceManyCountBase';
import { onlineManager } from '@tanstack/react-query';

describe('ReferenceManyCountBase', () => {
    beforeEach(() => {
        onlineManager.setOnline(true);
    });
    it('should display an error if error is defined', async () => {
        jest.spyOn(console, 'error')
            .mockImplementationOnce(() => {})
            .mockImplementationOnce(() => {});

        render(<ErrorState />);
        await screen.findByText('Error!');
    });

    it('should display the loading state', async () => {
        render(<LoadingState />);
        await screen.findByText('loading...', undefined, { timeout: 2000 });
    });

    it('should render the total', async () => {
        render(<Basic />);
        await screen.findByText('3');
    });

    it('should accept a render function', async () => {
        render(<WithRender />);
        await screen.findByText('3 comments');
    });

    it('should render the offline prop node when offline', async () => {
        render(<Offline />);
        fireEvent.click(await screen.findByText('Simulate offline'));
        fireEvent.click(await screen.findByText('Toggle Child'));
        await screen.findByText('You are offline, cannot load data');
        fireEvent.click(await screen.findByText('Simulate online'));
        await screen.findByText('3');
        fireEvent.click(await screen.findByText('Simulate offline'));
        expect(
            screen.queryByText('You are offline, cannot load data')
        ).toBeNull();
        await screen.findByText('3');
        fireEvent.click(await screen.findByText('Simulate online'));
    });

    it('should render a link to the filtered list when link is true', async () => {
        render(<Link />);
        expect(await screen.findByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/comments?filter={"post_id":1}'
        );
    });

    it('should not render a link when users cannot access the reference list', async () => {
        render(<AccessControl canAccessComments={false} />);
        await screen.findByText('3');
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('should render a link when users can access the reference list', async () => {
        render(<AccessControl canAccessComments />);
        await screen.findByRole('link', { name: '3' });
    });

    it('should check access to the reference list once, whatever the current record', async () => {
        const authProvider = {
            login: () => Promise.resolve(),
            logout: () => Promise.resolve(),
            checkAuth: () => Promise.resolve(),
            checkError: () => Promise.resolve(),
            canAccess: jest.fn(() => Promise.resolve(true)),
        };
        render(
            <Wrapper
                dataProvider={{
                    getManyReference: () =>
                        Promise.resolve({ data: [], total: 0 }),
                }}
                authProvider={authProvider}
            >
                <RecordContextProvider value={{ id: 1 }}>
                    <ReferenceManyCountBase
                        reference="comments"
                        target="post_id"
                        link
                    />
                </RecordContextProvider>
                <RecordContextProvider value={{ id: 2 }}>
                    <ReferenceManyCountBase
                        reference="comments"
                        target="post_id"
                        link
                    />
                </RecordContextProvider>
            </Wrapper>
        );
        await waitFor(() =>
            expect(screen.getAllByRole('link')).toHaveLength(2)
        );
        expect(authProvider.canAccess).toHaveBeenCalledTimes(1);
    });
});
