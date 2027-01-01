import * as React from 'react';
import { act, render, screen } from '@testing-library/react';
import { Resource, TestMemoryRouter, testDataProvider } from 'ra-core';
import type { NavigateFunction } from 'react-router-dom';

import { AdminContext } from '../AdminContext';
import { AdminUI } from '../AdminUI';

describe('<Layout>', () => {
    it('should show the loading fallback when navigating to a lazy resource', async () => {
        let resolvePosts: () => void;
        const LazyPosts = React.lazy(
            () =>
                new Promise(resolve => {
                    resolvePosts = () =>
                        resolve({
                            default: () => <div>Post list</div>,
                        });
                })
        );
        let navigate: NavigateFunction;
        render(
            <TestMemoryRouter
                initialEntries={['/']}
                navigateCallback={n => {
                    navigate = n;
                }}
            >
                <AdminContext dataProvider={testDataProvider()}>
                    <AdminUI dashboard={() => <div>Dashboard</div>}>
                        <Resource name="posts" list={LazyPosts} />
                    </AdminUI>
                </AdminContext>
            </TestMemoryRouter>
        );
        await screen.findByText('Dashboard');
        act(() => {
            navigate('/posts');
        });
        expect(
            await screen.findByText('ra.page.loading', {}, { timeout: 2500 })
        ).toBeTruthy();
        expect(screen.queryByText('Dashboard')).toBeNull();
        await act(async () => {
            resolvePosts();
        });
        expect(await screen.findByText('Post list')).toBeTruthy();
    });
});
