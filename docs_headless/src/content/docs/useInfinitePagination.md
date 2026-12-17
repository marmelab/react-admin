---
title: "useInfinitePagination"
---

`useInfinitePagination` loads the next page of an [`<InfiniteListBase>`](./InfiniteListBase.md) when an element becomes visible, usually at the bottom of the list. It returns a `ref` to attach to that element, and the pagination state to display a loading indicator or an offline message.

It's the hook behind [`<InfinitePaginationBase>`](./InfinitePaginationBase.md). Use it to build your own infinite scroll pagination component.

## Usage

Call `useInfinitePagination` in a component rendered inside an `<InfiniteListBase>`, and attach the returned `ref` to the element that should trigger the fetch of the next page when scrolled into view:

```tsx
import { InfiniteListBase, useInfinitePagination } from 'ra-core';

const InfinitePagination = () => {
    const { ref, isPending, isFetchingNextPage, isOffline } =
        useInfinitePagination<HTMLDivElement>();
    if (isPending) return null;
    return (
        <div ref={ref}>
            {isOffline
                ? 'You are offline, cannot load more books'
                : isFetchingNextPage
                  ? 'Loading more books...'
                  : null}
        </div>
    );
};

export const BookList = () => (
    <InfiniteListBase resource="books">
        <BookItems />
        <InfinitePagination />
    </InfiniteListBase>
);
```

`useInfinitePagination` must be used inside an `<InfiniteListBase>` (or an `<InfiniteList>`). It throws an error otherwise.

**Tip**: The generic type parameter (`<HTMLDivElement>` above) sets the type of the `ref`, so it matches the element you attach it to. It defaults to `HTMLElement`.

## Parameters

| Parameter | Required | Type                       | Default            | Description                                   |
| --------- | -------- | -------------------------- | ------------------ | --------------------------------------------- |
| `options` | Optional | `IntersectionObserverInit` | `{ threshold: 0 }` | Options passed to the `IntersectionObserver`. |

## `options`

`useInfinitePagination` uses an [`IntersectionObserver`](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver) to detect when the element is visible. You can pass [its options](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/IntersectionObserver#options) to customize when the next page is fetched. For instance, to start fetching the next page 200px before the element becomes visible:

```tsx
const { ref } = useInfinitePagination({ options: { rootMargin: '200px' } });
```

## Return Value

`useInfinitePagination` returns an object with the following properties:

- `ref`: the ref to attach to the element that triggers the fetch of the next page
- `hasNextPage`: `true` if there are more records to fetch
- `isFetchingNextPage`: `true` while the next page is being fetched
- `isPending`: `true` while the first page is being fetched
- `isOffline`: `true` when the next page was requested while the user is offline
