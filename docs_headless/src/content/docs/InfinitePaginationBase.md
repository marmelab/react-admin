---
title: "<InfinitePaginationBase>"
---

`<InfinitePaginationBase>` loads the next page of an [`<InfiniteListBase>`](./InfiniteListBase.md) when an element becomes visible, usually at the bottom of the list. It doesn't render anything by itself: it calls a `render` function with a `ref` to attach to that element, and with the pagination state to display a loading indicator or an offline message.

It relies on the [`useInfinitePagination`](./useInfinitePagination.md) hook.

## Usage

Place `<InfinitePaginationBase>` after the list items, inside an `<InfiniteListBase>`. Attach the `ref` to the element that should trigger the fetch of the next page when scrolled into view:

```tsx
import { InfiniteListBase, InfinitePaginationBase, useListContext } from 'ra-core';

const BookItems = () => {
    const { data, isPending } = useListContext();
    if (isPending) return <p>Loading...</p>;
    return (
        <ul>
            {data.map(book => (
                <li key={book.id}>{book.title}</li>
            ))}
        </ul>
    );
};

export const BookList = () => (
    <InfiniteListBase resource="books">
        <BookItems />
        <InfinitePaginationBase<HTMLDivElement>
            render={({ ref, isPending, isFetchingNextPage, isOffline }) =>
                isPending ? null : (
                    <div ref={ref}>
                        {isOffline
                            ? 'You are offline, cannot load more books'
                            : isFetchingNextPage
                              ? 'Loading more books...'
                              : null}
                    </div>
                )
            }
        />
    </InfiniteListBase>
);
```

`<InfinitePaginationBase>` must be used inside an `<InfiniteListBase>` (or an `<InfiniteList>`). It throws an error otherwise.

**Tip**: The generic type parameter (`<HTMLDivElement>` above) sets the type of the `ref`, so it matches the element you attach it to. It defaults to `HTMLElement`.

## Props

| Prop      | Required | Type                        | Default            | Description                                                                 |
| --------- | -------- | --------------------------- | ------------------ | --------------------------------------------------------------------------- |
| `render`  | Required | `(pagination) => ReactNode` | -                  | Function rendering the pagination from the `ref` and the pagination state. |
| `options` | Optional | `IntersectionObserverInit`  | `{ threshold: 0 }` | Options passed to the `IntersectionObserver`.                               |

## `options`

`<InfinitePaginationBase>` uses an [`IntersectionObserver`](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver) to detect when the element is visible. You can pass [its options](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/IntersectionObserver#options) to customize when the next page is fetched. For instance, to start fetching the next page 200px before the element becomes visible:

```tsx
<InfinitePaginationBase
    options={{ rootMargin: '200px' }}
    render={({ ref }) => <div ref={ref} />}
/>
```

## `render`

The `render` function receives an object with the following properties:

- `ref`: the ref to attach to the element that triggers the fetch of the next page
- `hasNextPage`: `true` if there are more records to fetch
- `isFetchingNextPage`: `true` while the next page is being fetched
- `isPending`: `true` while the first page is being fetched
- `isOffline`: `true` when the next page was requested while the user is offline

```tsx
<InfinitePaginationBase<HTMLDivElement>
    render={({ ref, hasNextPage, isPending }) =>
        isPending ? null : (
            <div ref={ref}>{hasNextPage ? null : 'No more books'}</div>
        )
    }
/>
```
