---
title: "useCreateMany"
---

This hook allows to call `dataProvider.createMany()` when the callback is executed, and create several records at once.

If the data provider doesn't implement `createMany`, the hook [calls `dataProvider.create()` once per record](#fallback-to-dataprovidercreate) instead.

## Syntax

```tsx
const [createMany, { data, isPending, error }] = useCreateMany(
    resource,
    { data, meta },
    options
);
```

The `createMany()` method can be called with the same parameters as the hook:

```tsx
createMany(
    resource,
    { data },
    options
);
```

So, should you pass the parameters when calling the hook, or when executing the callback? It's up to you; but if you have the choice, we recommend passing the parameters when calling the `createMany` callback (second example below).

## Usage

```tsx
// set params when calling the hook
import { useCreateMany, useListContext } from 'ra-core';

const BulkAddToFavoritesButton = () => {
    const { selectedIds } = useListContext();
    const [createMany, { isPending, error }] = useCreateMany(
        'favorites',
        { data: selectedIds.map(id => ({ post_id: id })) }
    );
    const handleClick = () => {
        createMany();
    }
    if (error) { return <p>ERROR</p>; }
    return <button disabled={isPending} onClick={handleClick}>Add to favorites</button>;
};

// set params when calling the createMany callback
import { useCreateMany, useListContext } from 'ra-core';

const BulkAddToFavoritesButton = () => {
    const { selectedIds } = useListContext();
    const [createMany, { isPending, error }] = useCreateMany();
    const handleClick = () => {
        createMany(
            'favorites',
            { data: selectedIds.map(id => ({ post_id: id })) }
        );
    }
    if (error) { return <p>ERROR</p>; }
    return <button disabled={isPending} onClick={handleClick}>Add to favorites</button>;
};
```

## Params

The second argument of the `useCreateMany` hook is an object with the following properties:

- `data`: an array containing the data of the records to create,
- `meta`: an object to pass additional information to the dataProvider (optional).

```tsx
const [createMany, { isPending, error }] = useCreateMany('favorites', {
    data: [{ post_id: 123 }, { post_id: 456 }],
});
```

`meta` is helpful for passing additional information to the dataProvider. For instance, you can pass the current user to let a server-side audit system know who made the creation.

## Options

`useCreateMany`'s third parameter is an `options` object with the following properties:

- `mutationMode`,
- `onError`,
- `onSettled`,
- `onSuccess`,
- `returnPromise`.

```jsx
import { useCreateMany, useNotify, useUnselectAll } from 'ra-core';

const notify = useNotify();
const unselectAll = useUnselectAll('posts');

const [createMany, { isPending, error }] = useCreateMany(
    'favorites',
    { data: selectedIds.map(id => ({ post_id: id })) },
    {
        onSuccess: () => {
            notify('Posts added to favorites');
            unselectAll();
        },
        onError: (error) => {
            notify(`Error: ${error.message}`, { type: 'error' });
        },
    });
```

Additional options are passed to [React Query](https://tanstack.com/query/v5/)'s [`useMutation`](https://tanstack.com/query/v5/docs/framework/react/reference/useMutation) hook. This includes:

- `gcTime`,
- `networkMode`,
- `onMutate`,
- `retry`,
- `retryDelay`,
- `throwOnError`.

Check [the useMutation documentation](https://tanstack.com/query/v5/docs/framework/react/reference/useMutation) for a detailed description of all options.

## Return Value

The `useCreateMany` hook returns an array with two values:

- the `createMany` callback, and
- a mutation state object with the following properties:
  - `data`,
  - `error`,
  - `isError`,
  - `isIdle`,
  - `isPending`,
  - `isPaused`,
  - `isSuccess`,
  - `failureCount`,
  - `failureReason`,
  - `mutate`,
  - `mutateAsync`,
  - `reset`,
  - `status`,
  - `submittedAt`,
  - `variables`.

The `createMany` callback can be called with a `resource` and a `param` argument, or, if these arguments were defined when calling `useCreateMany`, with no argument at all:

```jsx
// Option 1: define the resource and params when calling the callback
const [createMany, { isPending }] = useCreateMany();
const handleClick = () => {
    createMany(resource, params, options);
};

// Option 2: define the resource and params when calling the hook
const [createMany, { isPending }] = useCreateMany(resource, params, options);
const handleClick = () => {
    createMany();
};
```

For a detailed description of the mutation state, check React-query's [`useMutation` documentation](https://tanstack.com/query/v5/docs/framework/react/reference/useMutation).

Once the mutation succeeds, `data` contains the created records, including their `id`.

## Fallback To `dataProvider.create`

[`createMany`](./DataProviderWriting.md#createmany) is an optional data provider method. When the data provider implements it, `useCreateMany` creates all the records in a single call.

Otherwise, `useCreateMany` calls `dataProvider.create()` once for each record, in parallel, and returns the created records just like `createMany` would. You can therefore use `useCreateMany` with any data provider. But you should know that with this fallback:

- **The creation is not atomic.** If some of the `create` calls fail, the other records are still created. The hook waits for all the calls to finish, then reports the first error.
- **The `retry` option creates duplicates.** A retry calls `dataProvider.create()` again for all the records, including the ones that were already created.

**Tip**: Data providers built with [`combineDataProviders`](./DataProviders.md#combining-data-providers) always use the fallback, even when the combined data providers implement `createMany`. The same goes for a custom data provider built with a JavaScript `Proxy` whose target has no `createMany` method.

**Tip**: When using [`withLifecycleCallbacks`](./withLifecycleCallbacks.md), a data provider implementing `createMany` triggers the `beforeCreateMany` and `afterCreateMany` callbacks, while the fallback triggers the `beforeCreate` and `afterCreate` callbacks for each record. The `beforeSave` and `afterSave` callbacks are executed for each record in both cases.

## `mutationMode`

The `mutationMode` option lets you switch between three rendering modes, which change how the success side effects are triggered:

- `pessimistic` (the default)
- `optimistic`, and
- `undoable`

**Note**: For `optimistic` and `undoable` modes, the `id` of each record must be generated client side. Those two modes are useful when building local first applications.

Here is an example of using the `optimistic` mode:

```jsx
// In optimistic mode, ids must be generated client side
const [createMany, { data, isPending, error }] = useCreateMany(
    'comments',
    {
        data: [
            { id: uuid.v4(), message: 'Lorem ipsum' },
            { id: uuid.v4(), message: 'Dolor sit amet' },
        ],
    },
    {
        mutationMode: 'optimistic',
        onSuccess: () => { /* ... */},
        onError: () => { /* ... */},
    }
);
```

In `pessimistic` mode, the `onSuccess` side effect executes *after* the dataProvider responds.

In `optimistic` mode, the `onSuccess` side effect executes right away, without waiting for the dataProvider response.

In `undoable` mode, the `onSuccess` side effect fires immediately. The actual call to the dataProvider is delayed until the create notification hides. If the user clicks the undo button, the dataProvider is never called.

See [Optimistic Rendering and Undo](./Actions.md#optimistic-rendering-and-undo) for more details.

**Tip**: If you need a side effect to be triggered after the dataProvider response in `optimistic` and `undoable` modes, use the `onSettled` callback.

**Tip**: In `optimistic` and `undoable` modes, ra-core snapshots the cache entry of each record before calling the dataProvider, and invalidates it once the dataProvider has responded. This work grows much faster than the number of records and can freeze the UI: when creating more than a few hundred records at once, prefer the `pessimistic` mode.

## `onError`

The `onError` callback is called when the mutation fails. It's the perfect place to display an error message to the user.

```jsx
import { useCreateMany, useNotify } from 'ra-core';

const notify = useNotify();
const [createMany, { data, isPending, error }] = useCreateMany(
    'favorites',
    { data: selectedIds.map(id => ({ post_id: id })) },
    {
        onError: () => {
            notify('Error: posts not added to favorites', { type: 'error' });
        },
    }
);
```

**Note**: If you use the `retry` option, the `onError` callback is called only after the last retry has failed.

## `onSettled`

The `onSettled` callback is called at the end of the mutation, whether it succeeds or fails. It will receive either the `data` or the `error`.

```jsx
const [createMany, { data, isPending, error }] = useCreateMany(
    'favorites',
    { data: selectedIds.map(id => ({ post_id: id })) },
    {
        onSettled: (data, error) => {
            // ...
        },
    }
);
```

**Tip**: The `onSettled` callback is perfect for calling a success side effect after the dataProvider response in `optimistic` and `undoable` modes.

## `onSuccess`

The `onSuccess` callback is called when the mutation succeeds. It's the perfect place to display a notification or to redirect the user to another page.

```jsx
import { useCreateMany, useNotify, useUnselectAll } from 'ra-core';

const notify = useNotify();
const unselectAll = useUnselectAll('posts');
const [createMany, { data, isPending, error }] = useCreateMany(
    'favorites',
    { data: selectedIds.map(id => ({ post_id: id })) },
    {
        onSuccess: () => {
            notify('Posts added to favorites');
            unselectAll();
        },
    }
);
```

In `pessimistic` mutation mode, `onSuccess` executes *after* the dataProvider responds. Ra-core passes the created records as the first argument to the `onSuccess` callback.

In `optimistic` mutation mode, `onSuccess` executes right away, without waiting for the dataProvider response. The callback receives the records passed in the `data` parameter.

In `undoable` mutation mode, `onSuccess` executes *before* the dataProvider is called. The actual call to the dataProvider is delayed until the create notification hides. If the user clicks the undo button, the dataProvider is never called. The callback receives the records passed in the `data` parameter.

## `returnPromise`

By default, the `createMany` callback that `useCreateMany` returns is synchronous and returns nothing. To execute a side effect after the mutation has succeeded, you can use the `onSuccess` callback.

If this is not enough, you can use the `returnPromise` option so that the `createMany` callback returns a promise that resolves to the created records when the mutation has succeeded and rejects when the mutation has failed.

`returnPromise` only works in `pessimistic` mode (the default). In `optimistic` and `undoable` modes, ra-core logs a warning and the promise resolves with nothing, before the dataProvider responds.

This can be useful if you need the newly created records, for instance to create other records referencing them.

```jsx
const [createMany] = useCreateMany(
    'tags',
    { data: [{ name: 'Urgent' }, { name: 'Follow-up' }] },
    { returnPromise: true }
);
const [createTaggings] = useCreateMany('taggings');

const tagPost = async () => {
    try {
        const tags = await createMany();
        createTaggings('taggings', {
            data: tags.map(tag => ({ post_id: record.id, tag_id: tag.id })),
        });
    } catch (error) {
        // handle error
    }
};
```

## TypeScript

The `useCreateMany` hook accepts a generic parameter for the record type and another for the error type:

```tsx
type Product = {
    id: number;
    reference: string;
}

useCreateMany<Product, Error>(undefined, undefined, {
    onError: (error) => {
        // TypeScript knows that error is of type Error
    },
    onSettled: (data, error) => {
        // TypeScript knows that data is of type Product[]
        // TypeScript knows that error is of type Error
    },
})
```
