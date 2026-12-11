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

If the built-in stores don't fit your needs (e.g. to keep preferences in `sessionStorage`, or to synchronize them with a server), you can write your own store and pass it to the `<CoreAdmin store>` prop. A store is an object with the following methods:

| Method | Description |
| --- | --- |
| `setup()` | Called when the app mounts |
| `teardown()` | Called when the app unmounts |
| `getItem(key, defaultValue?)` | Returns the value of the key, or the default value |
| `setItem(key, value)` | Sets the value of the key |
| `removeItem(key)` | Removes the key |
| `removeItems(keyPrefix)` | Removes the keys starting with the prefix |
| `reset()` | Removes all the keys. Called when the user logs out |
| `subscribe(key, callback)` | Calls `callback` with the new value when the key changes. Returns an unsubscribe function |
| `listItems(keyPrefix?)` | Optional. Returns the items, or those whose key starts with the prefix |

When writing a store, keep in mind that:

- `getItem` must be **synchronous**, so that components can use the stored value from their first render. To persist preferences on a server, keep a copy in memory and synchronize it in the background.
- Every change must **notify the subscribers** of the key (with `undefined` when the key is removed), otherwise components using [`useStore`](./useStore.md) won't re-render.
- `setup()` runs after the first render, so `getItem` and `setItem` may be called **before `setup()`**.

For instance, here is a store keeping preferences in `sessionStorage`, i.e. until the user closes the tab:

```tsx
import type { Store } from 'ra-core';

type Subscription = { key: string; callback: (value: any) => void };

export const sessionStorageStore = (prefix = 'RaStore.'): Store => {
    const subscriptions = new Set<Subscription>();
    const publish = (key: string, value: any) =>
        subscriptions.forEach(s => s.key === key && s.callback(value));

    const store: Store = {
        setup: () => {},
        teardown: () => {},
        getItem: (key, defaultValue) => {
            const value = sessionStorage.getItem(prefix + key);
            return value == null ? defaultValue : JSON.parse(value);
        },
        setItem: (key, value) => {
            if (value === undefined) return store.removeItem(key);
            sessionStorage.setItem(prefix + key, JSON.stringify(value));
            publish(key, value);
        },
        removeItem: key => {
            sessionStorage.removeItem(prefix + key);
            publish(key, undefined);
        },
        removeItems: keyPrefix =>
            Object.keys(sessionStorage)
                .filter(key => key.startsWith(prefix + keyPrefix))
                .forEach(key => store.removeItem(key.slice(prefix.length))),
        reset: () => store.removeItems(''),
        subscribe: (key, callback) => {
            const subscription = { key, callback };
            subscriptions.add(subscription);
            return () => subscriptions.delete(subscription);
        },
    };
    return store;
};
```

Use it like the built-in stores: `<CoreAdmin store={sessionStorageStore()}>`.

**Tip**: To change only part of the behavior of a built-in store, override some of its methods. For instance, this store keeps the locale when the user logs out:

```tsx
import { localStorageStore, type Store } from 'ra-core';

const baseStore = localStorageStore();

const store: Store = {
    ...baseStore,
    reset: () =>
        Object.keys(baseStore.listItems!())
            .filter(key => key !== 'locale')
            .forEach(key => baseStore.removeItem(key)),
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
