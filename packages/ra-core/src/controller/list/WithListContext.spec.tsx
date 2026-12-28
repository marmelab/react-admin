import React from 'react';
import { render, screen } from '@testing-library/react';

import { ListContextProvider } from './ListContextProvider';
import { WithListContext } from './WithListContext';

import { Basic, Empty, Loading, Error } from './WithListContext.stories';

describe('WithListContext', () => {
    it('should display ', async () => {
        render(<Basic />);
        await screen.findByText('Total: 90');

        const rows = screen.getAllByRole('row');
        expect(rows).toHaveLength(92); // 90 records + 1 header row + 1 footer row
    });

    it('should display empty when no data', async () => {
        render(<Empty />);
        await screen.findByText('No fruits found');
    });

    it('should display loading when pending', async () => {
        render(<Loading />);
        await screen.findByText('Loading...');
    });

    it('should not display empty when the data could not be fetched', () => {
        render(
            <ListContextProvider
                value={
                    {
                        data: undefined,
                        // Error is shadowed by the story of the same name
                        error: new globalThis.Error('Error in dataProvider'),
                    } as any
                }
            >
                <WithListContext
                    empty={<p>No fruits found</p>}
                    render={({ error }) => <p>{error?.message}</p>}
                />
            </ListContextProvider>
        );
        expect(screen.queryByText('No fruits found')).toBeNull();
        screen.getByText('Error in dataProvider');
    });

    it('should display error when error', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        render(<Error />);
        await screen.findByText('Error loading data');
    });
});
