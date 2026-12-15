import * as React from 'react';
import fakeRestProvider from 'ra-data-fakerest';
import { onlineManager } from '@tanstack/react-query';
import { CoreAdminContext } from '../../core';
import { TestMemoryRouter } from '../../routing';
import { InfiniteListBase } from './InfiniteListBase';
import { InfinitePaginationBase } from './InfinitePaginationBase';
import { useListContext } from './useListContext';

export default {
    title: 'ra-core/controller/list/InfinitePaginationBase',
};

const data = {
    books: [
        { id: 1, title: 'War and Peace', author: 'Leo Tolstoy' },
        {
            id: 2,
            title: 'The Little Prince',
            author: 'Antoine de Saint-Exupéry',
        },
        { id: 3, title: "Swann's Way", author: 'Marcel Proust' },
        { id: 4, title: 'A Tale of Two Cities', author: 'Charles Dickens' },
        { id: 5, title: 'The Lord of the Rings', author: 'J. R. R. Tolkien' },
        { id: 6, title: 'And Then There Were None', author: 'Agatha Christie' },
        { id: 7, title: 'Dream of the Red Chamber', author: 'Cao Xueqin' },
        { id: 8, title: 'The Hobbit', author: 'J. R. R. Tolkien' },
        {
            id: 9,
            title: 'She: A History of Adventure',
            author: 'H. Rider Haggard',
        },
        {
            id: 10,
            title: 'The Lion, the Witch and the Wardrobe',
            author: 'C. S. Lewis',
        },
        { id: 11, title: 'Pride and Prejudice', author: 'Jane Austen' },
        { id: 12, title: 'Ulysses', author: 'James Joyce' },
        { id: 13, title: 'The Catcher in the Rye', author: 'J. D. Salinger' },
        {
            id: 14,
            title: 'The Secret Garden',
            author: 'Frances Hodgson Burnett',
        },
        { id: 15, title: 'The Wind in the Willows', author: 'Kenneth Grahame' },
        {
            id: 16,
            title: 'The Wonderful Wizard of Oz',
            author: 'L. Frank Baum',
        },
        { id: 17, title: 'Madame Bovary', author: 'Gustave Flaubert' },
        { id: 18, title: 'The Phantom of the Opera', author: 'Gaston Leroux' },
        { id: 19, title: 'The Adventures of Tom Sawyer', author: 'Mark Twain' },
        { id: 20, title: 'The Time Machine', author: 'H. G. Wells' },
    ],
};

const dataProvider = fakeRestProvider(
    data,
    process.env.NODE_ENV !== 'test',
    300
);

const BookList = () => {
    const { data, isPending } = useListContext();
    if (isPending) return <p>Loading...</p>;
    return (
        <ul>
            {data.map(book => (
                <li key={book.id} style={{ padding: '1em 0' }}>
                    {book.title} by {book.author}
                </li>
            ))}
        </ul>
    );
};

const Pagination = ({ options }: { options?: IntersectionObserverInit }) => (
    <InfinitePaginationBase<HTMLDivElement>
        options={options}
        render={({
            ref,
            isPending,
            isFetchingNextPage,
            hasNextPage,
            isOffline,
        }) =>
            isPending ? null : (
                <div ref={ref} style={{ padding: '1em', textAlign: 'center' }}>
                    {isOffline
                        ? 'You are offline, cannot load more books'
                        : isFetchingNextPage
                          ? 'Loading more books...'
                          : hasNextPage
                            ? null
                            : 'No more books'}
                </div>
            )
        }
    />
);

export const Basic = ({ options }: { options?: IntersectionObserverInit }) => (
    <TestMemoryRouter>
        <CoreAdminContext dataProvider={dataProvider}>
            <InfiniteListBase resource="books" perPage={8}>
                <div style={{ height: 300, overflowY: 'auto' }}>
                    <BookList />
                    <Pagination options={options} />
                </div>
            </InfiniteListBase>
        </CoreAdminContext>
    </TestMemoryRouter>
);

export const Options = () => <Basic options={{ rootMargin: '200px' }} />;

export const Offline = ({ isOnline = true }: { isOnline?: boolean }) => {
    React.useEffect(() => {
        onlineManager.setOnline(isOnline);
    }, [isOnline]);
    return <Basic />;
};

Offline.args = {
    isOnline: true,
};

Offline.argTypes = {
    isOnline: {
        control: { type: 'boolean' },
    },
};
