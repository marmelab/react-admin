import * as React from 'react';
import { act, render, screen } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { ListContextProvider } from './ListContextProvider';
import { ListControllerResult } from './useListController';
import { InfinitePaginationBase } from './InfinitePaginationBase';
import { Basic, Offline, Options } from './InfinitePaginationBase.stories';

describe('<InfinitePaginationBase />', () => {
    let originalIntersectionObserver;
    let observers: {
        callback: IntersectionObserverCallback;
        options?: IntersectionObserverInit;
    }[];
    const intersect = () =>
        act(() => {
            observers[observers.length - 1].callback(
                [{ isIntersecting: true } as IntersectionObserverEntry],
                {} as IntersectionObserver
            );
        });

    beforeEach(() => {
        observers = [];
        originalIntersectionObserver = window.IntersectionObserver;
        window.IntersectionObserver = jest
            .fn()
            .mockImplementation((callback, options) => {
                observers.push({ callback, options });
                return { observe: () => null, unobserve: () => null };
            });
    });
    afterEach(() => {
        window.IntersectionObserver = originalIntersectionObserver;
        onlineManager.setOnline(true);
    });

    it('should fetch the next page when the element becomes visible', async () => {
        render(<Basic />);
        await screen.findByText('War and Peace by Leo Tolstoy');
        expect(
            screen.queryByText('Pride and Prejudice by Jane Austen')
        ).toBeNull();
        intersect();
        await screen.findByText('Pride and Prejudice by Jane Austen');
        expect(
            screen.queryByText('The Time Machine by H. G. Wells')
        ).toBeNull();
        intersect();
        await screen.findByText('The Time Machine by H. G. Wells');
        await screen.findByText('No more books');
    });

    it('should pass the options to the IntersectionObserver', async () => {
        render(<Options />);
        await screen.findByText('War and Peace by Leo Tolstoy');
        expect(observers[observers.length - 1].options).toEqual({
            rootMargin: '200px',
        });
    });

    it('should report when the next page cannot be fetched because the user is offline', async () => {
        const { rerender } = render(<Offline />);
        await screen.findByText('War and Peace by Leo Tolstoy');
        rerender(<Offline isOnline={false} />);
        intersect();
        await screen.findByText('You are offline, cannot load more books');
        rerender(<Offline isOnline />);
        await screen.findByText('Pride and Prejudice by Jane Austen');
        expect(
            screen.queryByText('You are offline, cannot load more books')
        ).toBeNull();
    });

    it('should throw an error when used outside of an InfinitePaginationContext', () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        expect(() =>
            render(
                <ListContextProvider
                    value={{ isPending: false } as ListControllerResult}
                >
                    <InfinitePaginationBase render={() => null} />
                </ListContextProvider>
            )
        ).toThrow(
            'useInfinitePagination must be used inside an InfinitePaginationContext'
        );
    });
});
