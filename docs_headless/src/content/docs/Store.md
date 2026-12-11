---
title: "Preferences"
sidebar:
  order: 8
---

Ra-core contains a global, synchronous, persistent store for storing user preferences. Think of the Store as a key-value database that persists between page loads.

Users expect that UI choices, like changing the interface language or theme, should only be made once. Let's call these choices "preferences". The ra-core Store is the perfect place to store preferences.

The store uses the browser local storage (or a memory storage when `localStorage` isn't available). The store is emptied when the user logs out.

It requires no setup, and is available via [the `useStore` hook](./useStore.md).

## Usage

Ra-core provides the following hooks to interact with the Store: 

* [`useStore`](./useStore.md)
* [`useRemoveFromStore`](./useRemoveFromStore.md)
* [`useResetStore`](./useResetStore.md)
* [`useStoreContext`](./useStoreContext.md)

Some ra-core components use the Store internally. For example the [list controller](./useListController.md) stores the list parameters (like pagination and filters) in it.

For instance, here is how to use it to show or hide a help panel:

```jsx
import { useStore } from 'ra-core';

const HelpButton = () => {
    const [helpOpen, setHelpOpen] = useStore('help.open', false);
    return (
        <div>
            <button onClick={() => setHelpOpen(v => !v)}>
                {helpOpen ? 'Hide' : 'Show'} help
            </button>
            {helpOpen && (
                <div style={{ 
                    position: 'absolute', 
                    background: 'white', 
                    border: '1px solid #ccc', 
                    padding: '1rem',
                    borderRadius: '4px'
                }}>
                    Help content goes here
                </div>
            )}
        </div>
    );
};
```

## Store-Based Hooks

Ra-core components don't access the store directly ; instead, they use purpose-driven hooks, which you can use, too:

- `useLocaleState()` for the locale
- `useUnselect()`, `useUnselectAll()`, `useRecordSelection()` for the selected records for a resource
- `useExpanded()` for the expanded rows in a datatable

Using specialized hooks avoids depending on a store key.

## Forward Compatibility

If you store complex objects in the Store, and you change the structure of these objects in the application code, the new code relying on the new object structure may fail when running with an old stored object.

For instance, let's imagine an app storing a User Preferences object in the Store under the `'preferences'` key. The object looks like:

```jsx
{ fontSize: 'large', colorScheme: 'dark' }
```

Then, the developer changes the structure of the object:

```jsx
{
    ui: {
        fontSize: 'large',
        mode: 'dark',
    }
}
```

The new code reads the preferences from the Store and expects the value to respect the new structure:

```jsx
const preferences = useStore('preferences');
// this will throw an error if a user has an old preferences object
const { fontSize, mode } = preferences.ui;
```

To avoid this type of error, the code using the Store should always make sure that the object from the Store has the expected structure, and use a default value if not. To put it otherwise, always assume that the data from the store may have the wrong shape - it's the only way to ensure forward compatibility.

```jsx
let preferences = useStore('preferences');
if (!preferences.ui || !preferences.ui.fontSize || !preferences.ui.mode) {
    preferences = { ui: { fontSize: 'large', mode: 'dark' } };
}
// this will never fail
const { fontSize, mode } = preferences.ui;
```

You may want to use libraries that validate the schema of an object, like [Yup](https://github.com/jquense/yup), [Zod](https://github.com/vriad/zod), [Superstruct](https://github.com/ianstormtaylor/superstruct), or [Joi](https://github.com/hapijs/joi).

Even better: don't store objects in the Store at all, only store scalar values instead. You can call `useStore` several times:

```jsx
let fontSize = useStore('preferences.ui.fontSize');
let mode = useStore('preferences.ui.mode');
```

## Store Invalidation

If your application cannot check the shape of a stored object, ra-core provides an escape hatch to avoid errors for users with an old value: store invalidation. 

The idea is that you can specify a version number for your Store. If the Store contains data with a different version number than the code, the Store resets all preferences.

To create a Store with a different version number, call the `localStorageStore()` function with a version identifier, then pass the resulting object as the `<CoreAdmin store>` prop:

```jsx
import { CoreAdmin, Resource, localStorageStore } from 'ra-core';

const STORE_VERSION = "2";

const App = () => (
    <CoreAdmin dataProvider={dataProvider} store={localStorageStore(STORE_VERSION)}>
        <Resource name="posts" />
    </CoreAdmin>
);
```

Increase the version number each time you push code that isn't compatible with the stored values. 

## Share/separate Store data between same domain instances

If you are running multiple instances of ra-core applications on the same domain, you can distinguish their stored objects by defining different application keys. By default, the application key is empty to allow configuration sharing between instances.

```jsx
import { CoreAdmin, Resource, localStorageStore } from 'ra-core';

const APP_KEY = 'blog';

const App = () => (
    <CoreAdmin dataProvider={dataProvider} store={localStorageStore(undefined, APP_KEY)}>
        <Resource name="posts" />
    </CoreAdmin>
);
```


## Transient Store

If you don't want the store to be persisted between sessions, you can override the default `<CoreAdmin store>` component:

```jsx
import { CoreAdmin, Resource, memoryStore } from 'ra-core';

const App = () => (
    <CoreAdmin dataProvider={dataProvider} store={memoryStore()}>
        <Resource name="posts" />
    </CoreAdmin>
);
```

This way, each time the application is loaded, the store will be reset to an empty state.

## Writing A Custom Store

If the built-in stores don't fit your needs (e.g. to store preferences in `sessionStorage`, to encrypt them, or to synchronize them with a server), you can write your own store. A store is an object implementing the `Store` interface, that you pass to the `<CoreAdmin store>` prop.

A store must have the following methods:

| Method                        | Description                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `setup()`                     | Called when the application mounts. Use it to initialize the storage and add event listeners.           |
| `teardown()`                  | Called when the application unmounts. Use it to remove event listeners.                                 |
| `getItem(key, defaultValue?)` | Returns the value stored for the key, or the default value if there is none.                            |
| `setItem(key, value)`         | Stores a value for the key, and notifies the subscribers of that key.                                   |
| `removeItem(key)`             | Removes the key, and notifies its subscribers with `undefined`.                                         |
| `removeItems(keyPrefix)`      | Removes all the keys starting with the prefix, and notifies their subscribers with `undefined`.         |
| `reset()`                     | Removes all the keys, and notifies their subscribers with `undefined`. Called when the user logs out.   |
| `subscribe(key, callback)`    | Registers a callback to be called with the new value each time the key changes. Returns an unsubscribe function. |
| `listItems(keyPrefix?)`       | Optional. Returns an object containing all the stored items, or only those whose key starts with the prefix. |

When writing a store, follow these rules:

- **Be synchronous**. `getItem` must return the value immediately, not a promise. This lets components render with the stored value from the first render (for instance, a list fetches the right page directly instead of fetching the first page, then the stored one). To persist preferences on a server, read from and write to an in-memory copy, and synchronize that copy with the server in the background.
- **Notify the subscribers on every change**. [`useStore`](./useStore.md) relies on subscriptions to re-render components when a value changes. When a key is removed, call the subscribers with `undefined` so that they fall back to their default value.
- **Treat keys as flat strings**. Keys often contain dots (e.g. `posts.listParams`), but they aren't paths in a nested object.
- **Accept writes before `setup()`**. Components may call `setItem` before the store is set up, because React runs the effects of children before those of their parents. If your store initializes its storage in `setup()`, make sure it doesn't lose these early writes.
- **Create the store once**, outside of the component rendering `<CoreAdmin>`, so that the same instance is used for all renders.

For instance, here is a store that persists preferences in `sessionStorage`. Preferences survive page reloads, but are cleared when the user closes the tab:

```tsx
// in src/sessionStorageStore.ts
import type { Store } from 'ra-core';

const PREFIX = 'RaStore.';

export const sessionStorageStore = (): Store => {
    const subscriptions = new Map<string, Set<(value: any) => void>>();

    const publish = (key: string, value: any) =>
        subscriptions.get(key)?.forEach(callback => callback(value));

    const getKeys = (keyPrefix = '') =>
        Object.keys(sessionStorage)
            .filter(key => key.startsWith(PREFIX + keyPrefix))
            .map(key => key.substring(PREFIX.length));

    const getItem = (key: string, defaultValue?: any) => {
        const value = sessionStorage.getItem(PREFIX + key);
        return value == null ? defaultValue : JSON.parse(value);
    };

    const removeItem = (key: string) => {
        sessionStorage.removeItem(PREFIX + key);
        publish(key, undefined);
    };

    return {
        setup: () => {},
        teardown: () => {},
        getItem,
        setItem: (key, value) => {
            if (value === undefined) {
                removeItem(key);
                return;
            }
            sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
            publish(key, value);
        },
        removeItem,
        removeItems: keyPrefix => getKeys(keyPrefix).forEach(removeItem),
        reset: () => getKeys().forEach(removeItem),
        subscribe: (key, callback) => {
            if (!subscriptions.has(key)) {
                subscriptions.set(key, new Set());
            }
            subscriptions.get(key)!.add(callback);
            return () => {
                subscriptions.get(key)!.delete(callback);
            };
        },
        listItems: keyPrefix =>
            Object.fromEntries(
                getKeys(keyPrefix).map(key => [key, getItem(key)])
            ),
    };
};
```

Then, pass this store to the `<CoreAdmin>` component:

```tsx
// in src/App.tsx
import { CoreAdmin, Resource } from 'ra-core';
import { sessionStorageStore } from './sessionStorageStore';

const store = sessionStorageStore();

const App = () => (
    <CoreAdmin dataProvider={dataProvider} store={store}>
        <Resource name="posts" />
    </CoreAdmin>
);
```

**Tip**: You don't always need to write a store from scratch. To change only part of the behavior of a built-in store, create one and override some of its methods. For instance, the following store keeps the locale when the user logs out:

```tsx
import { localStorageStore } from 'ra-core';
import type { Store } from 'ra-core';

const KEPT_KEYS = ['locale'];

const baseStore = localStorageStore();

export const store: Store = {
    ...baseStore,
    reset: () => {
        Object.keys(baseStore.listItems!())
            .filter(key => !KEPT_KEYS.includes(key))
            .forEach(key => baseStore.removeItem(key));
    },
};
```

## Testing Components Using The Store

The ra-core Store is persistent. This means that if a unit test modifies an item in the store, the value will be changed for the next test. This will cause random test failures when you use `useStore()` in your tests, or any feature depending on the store (e.g. row selection, sidebar state, language selection).

To isolate your unit tests, pass a new `memoryStore` for each test:

```jsx
import { CoreAdminContext, memoryStore } from 'ra-core';

test('<MyComponent>', async () => {
    const { getByText } = render(
        <CoreAdminContext store={memoryStore()}>
            <MyComponent />
        </CoreAdminContext>
    );
    const items = await screen.findAllByText(/Item #[0-9]: /)
    expect(items).toHaveLength(10)
})
```

If you don't need `<CoreAdminContext>`, you can just wrap your component with a `<StoreContextProvider>`:

```jsx
import { StoreContextProvider, memoryStore } from 'ra-core';

test('<MyComponent>', async () => {
    const { getByText } = render(
        <StoreContextProvider value={memoryStore()}>
            <MyComponent />
        </StoreContextProvider>
    );
    const items = await screen.findAllByText(/Item #[0-9]: /)
    expect(items).toHaveLength(10)
})
```
