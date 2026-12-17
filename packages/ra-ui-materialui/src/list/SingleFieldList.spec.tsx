import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { ListContext, ResourceContextProvider } from 'ra-core';

import { AdminContext } from '../AdminContext';
import { SingleFieldList } from './SingleFieldList';
import { ChipField } from '../field';
import { Divider, Empty, Link } from './SingleFieldList.stories';

describe('<SingleFieldList />', () => {
    it('should render a link to the Edit page of the related record by default', () => {
        render(
            <AdminContext>
                <ResourceContextProvider value="posts">
                    <ListContext.Provider
                        value={{
                            data: [
                                { id: 1, title: 'foo' },
                                { id: 2, title: 'bar' },
                            ],
                            resource: 'posts',
                        }}
                    >
                        <SingleFieldList>
                            <ChipField source="title" />
                        </SingleFieldList>
                    </ListContext.Provider>
                </ResourceContextProvider>
            </AdminContext>
        );
        const linkElements = screen.queryAllByRole('link');
        expect(linkElements).toHaveLength(2);
        expect(linkElements.map(link => link.getAttribute('href'))).toEqual([
            '#/posts/1',
            '#/posts/2',
        ]);
    });

    it('should render a link to the Edit page of the related record when the resource contains slashes', () => {
        render(
            <AdminContext>
                <ResourceContextProvider value="posts/foo">
                    <ListContext.Provider
                        value={{
                            data: [
                                { id: 1, title: 'foo' },
                                { id: 2, title: 'bar' },
                            ],
                        }}
                    >
                        <SingleFieldList>
                            <ChipField source="title" />
                        </SingleFieldList>
                    </ListContext.Provider>
                </ResourceContextProvider>
            </AdminContext>
        );
        const linkElements = screen.queryAllByRole('link');
        expect(linkElements).toHaveLength(2);
        expect(linkElements.map(link => link.getAttribute('href'))).toEqual([
            '#/posts/foo/1',
            '#/posts/foo/2',
        ]);
    });

    ['edit', 'show'].forEach(action => {
        it(`should render a link to the Edit page of the related record when the resource is named ${action}`, () => {
            render(
                <AdminContext>
                    <ResourceContextProvider value={action}>
                        <ListContext.Provider
                            value={{
                                data: [
                                    { id: 1, title: 'foo' },
                                    { id: 2, title: 'bar' },
                                ],
                                resource: action,
                            }}
                        >
                            <SingleFieldList>
                                <ChipField source="title" />
                            </SingleFieldList>
                        </ListContext.Provider>
                    </ResourceContextProvider>
                </AdminContext>
            );
            const linkElements = screen.queryAllByRole('link');
            expect(linkElements).toHaveLength(2);
            expect(linkElements.map(link => link.getAttribute('href'))).toEqual(
                [`#/${action}/1`, `#/${action}/2`]
            );
        });
    });

    it('should render a link to the Show page of the related record when the linkType is show', () => {
        render(
            <AdminContext>
                <ResourceContextProvider value="prefix/bar">
                    <ListContext.Provider
                        value={{
                            data: [
                                { id: 1, title: 'foo' },
                                { id: 2, title: 'bar' },
                            ],
                            resource: 'prefix/bar',
                        }}
                    >
                        <SingleFieldList linkType="show">
                            <ChipField source="title" />
                        </SingleFieldList>
                    </ListContext.Provider>
                </ResourceContextProvider>
            </AdminContext>
        );

        const linkElements = screen.queryAllByRole('link');
        expect(linkElements).toHaveLength(2);
        expect(linkElements.map(link => link.getAttribute('href'))).toEqual([
            '#/prefix/bar/1/show',
            '#/prefix/bar/2/show',
        ]);
    });

    ['edit', 'show'].forEach(action => {
        it(`should render a link to the Edit page of the related record when the resource is named ${action} and linkType is show`, () => {
            render(
                <AdminContext>
                    <ResourceContextProvider value={action}>
                        <ListContext.Provider
                            value={{
                                data: [
                                    { id: 1, title: 'foo' },
                                    { id: 2, title: 'bar' },
                                ],
                                resource: action,
                            }}
                        >
                            <SingleFieldList linkType="show">
                                <ChipField source="title" />
                            </SingleFieldList>
                        </ListContext.Provider>
                    </ResourceContextProvider>
                </AdminContext>
            );
            const linkElements = screen.queryAllByRole('link');
            expect(linkElements).toHaveLength(2);
            expect(linkElements.map(link => link.getAttribute('href'))).toEqual(
                [`#/${action}/1/show`, `#/${action}/2/show`]
            );
        });
    });

    describe('linkType', () => {
        it('should render no link when the linkType is false', () => {
            render(
                <AdminContext>
                    <ResourceContextProvider value="bar">
                        <ListContext.Provider
                            value={{
                                data: [
                                    { id: 1, title: 'foo' },
                                    { id: 2, title: 'bar' },
                                ],
                                resource: 'bar',
                            }}
                        >
                            <SingleFieldList linkType={false}>
                                <ChipField source="title" />
                            </SingleFieldList>
                        </ListContext.Provider>
                    </ResourceContextProvider>
                </AdminContext>
            );

            const linkElements = screen.queryAllByRole('link');
            expect(linkElements).toHaveLength(0);
            expect(screen.queryByText('foo')).not.toBeNull();
            expect(screen.queryByText('bar')).not.toBeNull();
        });
    });

    describe('link', () => {
        it('should accept edit, show, false, or a function', async () => {
            render(<Link />);
            await waitFor(() => {
                expect(
                    screen
                        .getAllByRole('link')
                        .map(link => link.getAttribute('href'))
                ).toEqual([
                    '/books/2',
                    '/books/4',
                    '/books/1',
                    '/books/2/show',
                    '/books/4/show',
                    '/books/1/show',
                    '/genres/2/show',
                    '/genres/4/show',
                    '/genres/1/show',
                ]);
            });
        });
    });

    describe('empty', () => {
        it('should use the empty element when there is no data', () => {
            render(<Empty />);
            expect(screen.queryByText('No genres')).not.toBeNull();
        });
        it('should not render the empty element while loading', () => {
            render(
                <Empty listContext={{ isPending: true, data: [] } as any} />
            );
            expect(screen.queryByText('No genres')).toBeNull();
        });
    });

    it('should accept MUI Stack props', async () => {
        render(<Divider />);
        const item = await screen.findByText('Horror');
        expect(
            item.closest('.MuiStack-root').querySelectorAll('[data-separator]')
        ).toHaveLength(2);
    });
});
