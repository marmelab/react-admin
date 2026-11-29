import * as React from 'react';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { CoreAdminContext } from '../../core/CoreAdminContext';
import { CoreAdminRoutes } from '../../core/CoreAdminRoutes';
import { CustomRoutes } from '../../core/CustomRoutes';
import { Resource } from '../../core/Resource';
import { testDataProvider } from '../../dataProvider';
import { useBlocker } from '../useBlocker';
import { useNavigate } from '../useNavigate';

describe('reactRouterProvider', () => {
    beforeEach(() => {
        window.history.replaceState({}, '', '/#/');
    });

    describe('RouterWrapper', () => {
        it('should rerender the children when the parent rerenders', async () => {
            const App = () => {
                const [name, setName] = useState('John');
                return (
                    <>
                        <button onClick={() => setName('Jane')}>
                            Change name
                        </button>
                        <CoreAdminContext>
                            <Routes>
                                <Route path="/" element={<p>{name}</p>} />
                            </Routes>
                        </CoreAdminContext>
                    </>
                );
            };
            render(<App />);
            await screen.findByText('John');

            fireEvent.click(screen.getByText('Change name'));

            await screen.findByText('Jane');
        });

        it('should take the new basename into account when it changes', async () => {
            const GoToPosts = () => {
                const navigate = useNavigate();
                return (
                    <button onClick={() => navigate('/posts')}>
                        Go to posts
                    </button>
                );
            };
            const App = () => {
                const [basename, setBasename] = useState('/foo');
                return (
                    <>
                        <button
                            onClick={() => {
                                window.location.hash = '#/bar';
                                setBasename('/bar');
                            }}
                        >
                            Move to /bar
                        </button>
                        <CoreAdminContext basename={basename}>
                            <Routes>
                                <Route path="*" element={<GoToPosts />} />
                            </Routes>
                        </CoreAdminContext>
                    </>
                );
            };
            window.location.hash = '#/foo';
            render(<App />);
            fireEvent.click(await screen.findByText('Go to posts'));
            await waitFor(() => {
                expect(window.location.hash).toEqual('#/foo/posts');
            });

            fireEvent.click(screen.getByText('Move to /bar'));

            fireEvent.click(await screen.findByText('Go to posts'));
            await waitFor(() => {
                expect(window.location.hash).toEqual('#/bar/posts');
            });
        });

        it('should not lose the navigation state when the parent rerenders', async () => {
            const BlockingPage = () => {
                const navigate = useNavigate();
                const blocker = useBlocker(true);
                return (
                    <>
                        <button onClick={() => navigate('/next')}>Leave</button>
                        {blocker.state === 'blocked' ? (
                            <p>Unsaved changes</p>
                        ) : null}
                    </>
                );
            };
            const App = () => {
                const [, forceRerender] = useState(0);
                return (
                    <>
                        <button
                            onClick={() => forceRerender(count => count + 1)}
                        >
                            Rerender
                        </button>
                        <CoreAdminContext>
                            <Routes>
                                <Route path="/" element={<BlockingPage />} />
                                <Route
                                    path="/next"
                                    element={<p>Next page</p>}
                                />
                            </Routes>
                        </CoreAdminContext>
                    </>
                );
            };
            render(<App />);
            fireEvent.click(await screen.findByText('Leave'));
            await screen.findByText('Unsaved changes');

            fireEvent.click(screen.getByText('Rerender'));

            await screen.findByText('Unsaved changes');
        });
    });

    // https://github.com/marmelab/react-admin/issues/11484
    it('should redirect anonymous users to the login page only once with requireAuth', async () => {
        const pushState = jest.spyOn(window.history, 'pushState');
        const authProvider = {
            login: () => Promise.resolve(),
            logout: () => Promise.resolve(),
            checkAuth: () => Promise.reject(),
            checkError: () => Promise.resolve(),
            getPermissions: () => Promise.resolve(),
        };
        try {
            render(
                <CoreAdminContext
                    authProvider={authProvider}
                    dataProvider={testDataProvider()}
                >
                    <CoreAdminRoutes
                        layout={({ children }) => <>{children}</>}
                        loading={() => null}
                        catchAll={() => null}
                        requireAuth
                    >
                        <CustomRoutes noLayout>
                            <Route path="/login" element={<p>Login page</p>} />
                        </CustomRoutes>
                        <Resource name="posts" list={() => <p>PostList</p>} />
                    </CoreAdminRoutes>
                </CoreAdminContext>
            );
            await screen.findByText('Login page');
            await new Promise(resolve => setTimeout(resolve, 100));
            expect(
                pushState.mock.calls.filter(([, , url]) =>
                    String(url).endsWith('#/login')
                )
            ).toHaveLength(1);
        } finally {
            pushState.mockRestore();
        }
    });
});
