---
layout: default
title: "Realtime Setup"
---

# Realtime Setup

`ra-realtime` provides helper functions to add real-time capabilities to an existing data provider if you use the following real-time backends:

-  [Supabase](#supabase)
-  [API Platform](#api-platform)
-  [Mercure](#mercure)

It also provides a helper adding the lock methods based on [a lock resource](#locks-based-on-a-lock-resource). Combine a real-time adapter with the lock adapter to get all of them.

For other backends, you'll need to write your own implementation. Check the [Writing a custom adapter](#writing-a-custom-adapter) section below for more information.

**Tip**: `ra-realtime` is part of the [Enterprise Edition](https://react-admin-ee.marmelab.com/). Follow [the installation instructions](./Realtime.md#installation) to add it to your project.

## Realtime Methods & Signature

To enable real-time features, the `dataProvider` must implement three new methods:

-   `subscribe(topic, callback)`: call `callback(event)` for each event published on `topic`
-   `unsubscribe(topic, callback)`: stop calling `callback` for events published on `topic`
-   `publish(topic, event)`: send `event` to all subscribers of `topic` (optional - publication is often done server-side)

These methods should return an empty Promise resolved when the action was acknowledged by the real-time bus.

In addition, to support the lock features, the `dataProvider` must implement 4 more methods:

-   `lock(resource, { id, identity, meta })`: lock the record `id` for `identity`
-   `unlock(resource, { id, identity, meta })`: release the lock `identity` holds on the record `id`
-   `getLock(resource, { id, meta })`: get the current lock on the record `id`, if any
-   `getLocks(resource, { meta })`: get all the current locks on `resource`

```tsx
const dataProviderWithRealtime: DataProvider & RealTimeDataProvider & LocksDataProvider = {
    ...dataProvider,

    subscribe: async (topic: string, callback: SubscriptionCallback) => {
        // call callback(event) each time an event is published on topic
        // ...
        return { data: null };
    },
    unsubscribe: async (topic: string, callback: SubscriptionCallback) => {
        // stop calling callback for the events published on topic
        // ...
        return { data: null };
    },
    publish: async (topic: string, event: Event) => {
        const { type, payload } = event;
        // ...
        return { data: null };
    },

    lock: async (resource: string, params: LockParams): Promise<LockResult> => {
        const { id, identity, meta } = params;
        // ...
        return { data: lock };
    },
    unlock: async (resource: string, params: UnlockParams) => {
        const { id, identity, meta } = params;
        // ...
        return { data: lock };
    },
    getLock: async (resource: string, params: GetLockParams): Promise<GetLockResult> => {
        const { id, meta } = params;
        // ...
        return { data: lock }; // or { data: undefined } if the record isn't locked
    },
    getLocks: async (resource: string, params: GetLocksParams): Promise<GetLocksResult> => {
        const { meta } = params;
        // ...
        return { data: locks };
    },
};
```

**Tip**: `useLockCallbacks`, `useLockOnMount`, `useLockOnCall` and `<LockOnMount>` default `identity` to the `id` returned by `authProvider.getIdentity()`.

**Tip**: `lock` should resolve with the existing lock when the same identity already holds it, and reject when someone else holds it (`ErrorLockedBySomeoneElse`). `unlock` should reject when there is no lock (`ErrorNoExistingLock`) or someone else holds it (`ErrorCannotUnlock`).

## Topic And Event Format

A `topic` is a string naming a real-time channel, e.g. a chat room or a record. Built-in components use `resource/[name]` and `resource/[name]/[id]` ([CRUD events](#crud-events)), and `lock/[name]` and `lock/[name]/[id]` ([lock events](#lock-events)). Use any other topic for your own events.

An `event` is an object with a `type` and an optional `payload`. Other fields (e.g. `topic`, `date`) are passed as is to subscribers:

```js
{
    type: 'created',
    payload: 'New message',
}
```

CRUD events use the types `'created'`, `'updated'` and `'deleted'` (the `EventType` enum).

## CRUD Events

Ra-realtime components subscribe to two topics per resource. When a record changes, your `dataProvider` must call the callbacks of every topic concerned (topics are matched exactly). It may map these topics to your backend's own channels, as the [Supabase adapter](#supabase) does.

### Record Topic: `resource/[name]/[id]`

Components showing a single record subscribe to this topic: [`useGetOneLive`](./useGetOneLive.md), [`<EditLive>`](./EditLive.md) and [`<ShowLive>`](./ShowLive.md). They expect an event when the record is updated or deleted. `<EditLive>` and `<ShowLive>` use the event `type` to tell the user which one happened.

For instance, when post 123 is updated, subscribers of `resource/posts/123` should receive:

```js
{
    type: 'updated', // or 'deleted'
    payload: { ids: [123] },
}
```

### List Topic: `resource/[name]`

Components showing several records subscribe to this topic: [`useGetListLive`](./useGetListLive.md), [`<ListLiveUpdate>`](./ListLiveUpdate.md) and [`<MenuLiveItemLink>`](./MenuLive.md#menuliveitemlink). They expect an event when any record of the resource is created, updated, or deleted. `<MenuLiveItemLink>` counts the `payload.ids` to update its badge.

For instance, when post 123 is created, subscribers of `resource/posts` should receive:

```js
{
    type: 'created', // or 'updated', 'deleted'
    payload: { ids: [123] },
}
```

So an update or a deletion reaches both topics, and a creation only the list topic.

## Lock Events

To show locks in real time, your `dataProvider` must send an event on both `lock/[name]/[id]` and `lock/[name]` each time a record is locked or unlocked.

When a record is locked:

```js
{ type: 'created' }
```

When a record is unlocked:

```js
{ type: 'deleted' }
```

[`useGetLockLive`](./useGetLockLive.md) and [`useGetLocksLive`](./useGetLocksLive.md) refetch the locks on either event (`payload` ignored by default). [`addLocksMethodsBasedOnALockResource`](#locks-based-on-a-lock-resource) can publish these events from the client.

## Lock Format

A `lock` prevents concurrent editing of the same record. It stores:

-   the resource (`resource`)
-   the record id (`recordId`)
-   the locker identity (`identity`)
-   the time at which the lock was acquired (`createdAt`)

Example:

```js
{
    resource: 'posts',
    recordId: 123,
    identity: 'julien',
    createdAt: '2023-01-02T21:36:35.133Z',
}
```

`identity` and `createdAt` are optional. If your API stores locks as records, a lock also has an `id`.

The `dataProvider.getLock()` and `dataProvider.getLocks()` methods should return these locks.

As for the mutation methods (`dataProvider.lock()`, `dataProvider.unlock()`), they expect the following parameters:

-   `resource`: the resource name (e.g. `'posts'`)
-   `params`: an object containing the following
    -   `id`: the record id (e.g. `123`)
    -   `identity`: an identifier (string or number) corresponding to the identity of the locker (e.g. `'julien'`). This could be an authentication token for instance.
    -   `meta`: an object that will be forwarded to the dataProvider (optional)

Example:

```js
dataProvider.lock('posts', { id: 123, identity: 'julien' });
```

## Supabase

The `ra-realtime` package contains a function augmenting a regular (API-based) `dataProvider` with real-time methods based on the capabilities of [Supabase](https://supabase.com/docs/guides/realtime). 

This adapter subscribes to [Postgres Changes](https://supabase.com/docs/guides/realtime/extensions/postgres-changes), and transforms the events into the format expected by `ra-realtime`.

```jsx
import { createClient } from '@supabase/supabase-js';
import { supabaseDataProvider } from 'ra-supabase';
import { addRealTimeMethodsBasedOnSupabase, ListLiveUpdate } from '@react-admin/ra-realtime';
import { Admin, Resource, DataTable, List, EmailField } from 'react-admin';

const supabaseClient = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

const dataProvider = supabaseDataProvider({
    instanceUrl: process.env.SUPABASE_URL,
    apiKey: process.env.SUPABASE_ANON_KEY,
    supabaseClient
});

const realTimeDataProvider = addRealTimeMethodsBasedOnSupabase({
    dataProvider,
    supabaseClient,
});

export const App = () => (
    <Admin dataProvider={realTimeDataProvider}>
        <Resource name="sales" list={SaleList} />
    </Admin>
);

const SaleList = () => (
    <List>
        <DataTable>
            <DataTable.Col source="id" />
            <DataTable.Col source="first_name" />
            <DataTable.Col source="last_name" />
            <DataTable.Col source="email" field={EmailField} />
        </DataTable>
        <ListLiveUpdate />
    </List>
);
```

**Tip:** Realtime features are not enabled in Supabase by default, you need to enable them. This can be done either from the [Replication](https://app.supabase.com/project/_/database/replication) section of your Supabase Dashboard, or by running the following SQL query with the [SQL Editor](https://app.supabase.com/project/_/sql):

```sql
begin;

-- remove the supabase_realtime publication
drop
  publication if exists supabase_realtime;

-- re-create the supabase_realtime publication with no tables
create publication supabase_realtime;

commit;

-- add a table to the publication
alter
  publication supabase_realtime add table sales;
alter
  publication supabase_realtime add table contacts;
alter
  publication supabase_realtime add table contactNotes;
```

Have a look at the Supabase [Replication Setup](https://supabase.com/docs/guides/realtime/extensions/postgres-changes#replication-setup) documentation section for more info.

`addRealTimeMethodsBasedOnSupabase` accepts the following parameters:

| Prop              | Required | Type             | Default | Description                                              |
| ----------------- | -------- | ---------------- | ------- | -------------------------------------------------------- |
| `dataProvider`    | Required | `DataProvider`   | -       | The base dataProvider to augment with realtime methods   |
| `supabaseClient`  | Required | `SupabaseClient` | -       | The Supabase JS Client                                   |

**Tip**: You may choose to sign your own tokens to customize claims that can be checked in your RLS policies. In order to use these custom tokens with `addRealTimeMethodsBasedOnSupabase`, you must pass an `apikey` field in both Realtime's `headers` and `params` when creating the `supabaseClient`. Please follow the instructions from the [Supabase documentation](https://supabase.com/docs/guides/realtime/extensions/postgres-changes#custom-tokens) for more information about how to do so.

## API-Platform

The `ra-realtime` package contains a function augmenting a regular (API-based) `dataProvider` with real-time methods based on the capabilities of [API-Platform](https://api-platform.com/). Use it as follows:

```jsx
import { DataTable, EditButton, List, ListProps } from 'react-admin';
import {
    HydraAdmin,
    ResourceGuesser,
    FieldGuesser,
    hydraDataProvider,
} from '@api-platform/admin';
import {
    ListLiveUpdate,
    addRealTimeMethodsBasedOnApiPlatform,
} from '@react-admin/ra-realtime';

const dataProvider = hydraDataProvider('https://localhost:8443');
const dataProviderWithRealtime = addRealTimeMethodsBasedOnApiPlatform(
    // The original dataProvider (should be a hydra data provider passed by API-Platform)
    dataProvider,
    // The API-Platform Mercure Hub URL
    'https://localhost:1337/.well-known/mercure',
    // JWT token to authenticate against the API-Platform Mercure Hub
    'your.jwt.token',
    // The topic URL used by API-Platform (without a slash at the end)
    'https://localhost:8443'
);

const App = () => (
    <HydraAdmin
        entrypoint="https://localhost:8443"
        dataProvider={dataProviderWithRealtime}
    >
        <ResourceGuesser name="greetings" list={GreetingsList} />
    </HydraAdmin>
);


// Example for connecting a list of greetings
const GreetingsList = () => (
    <List>
        <DataTable>
            <DataTable.Col source="name" field={FieldGuesser} />
            <DataTable.Col>
                <EditButton />
            </DataTable.Col>
        </DataTable>
        <ListLiveUpdate />
    </List>
);
```

By default, the adapter speaks the Mercure 0.x protocol and subscribes with the `topic` parameter. If the Mercure hub of your API Platform is a Mercure 1.0 hub, pass `'1.0'` as the 6th argument. The adapter then subscribes with the `match` parameter, and converts topics containing a URI template (like `/greetings/{id}`) into a URL pattern (`/greetings/:id`) sent with the `match_urlpattern` parameter.

```jsx
const dataProviderWithRealtime = addRealTimeMethodsBasedOnApiPlatform(
    dataProvider,
    'https://localhost:1337/.well-known/mercure',
    'your.jwt.token',
    'https://localhost:8443',
    // Use the default transformTopicFromRaRealtime function
    undefined,
    // Subscribe with the `match` parameters of the Mercure 1.0 protocol
    '1.0'
);
```

**Tip**: Mercure 1.0 hubs no longer read the `mercure.subscribe` JWT claim. The token must grant the `subscribe` action with the `authorization_details` claim instead. Check the [Mercure upgrade guide](https://github.com/dunglas/mercure/blob/main/docs/UPGRADE.md) for details.

## Mercure

The `ra-realtime` package contains a function augmenting a regular (API-based) `dataProvider` with real-time methods based on [a Mercure hub](https://mercure.rocks/). Use it as follows:

```jsx
import { addRealTimeMethodsBasedOnMercure } from '@react-admin/ra-realtime';

const dataProviderWithRealtime = addRealTimeMethodsBasedOnMercure(
    // original dataProvider
    dataProvider,
    // Mercure hub URL
    'http://path.to.my.api/.well-known/mercure',
    // JWT token to authenticate against the Mercure Hub
    'your.jwt.token'
);

const App = () => (
    <Admin dataProvider={dataProviderWithRealtime}>{/* ... */}</Admin>
);
```

By default, the adapter speaks the Mercure 0.x protocol and subscribes with the `topic` parameter. If your hub is a Mercure 1.0 hub, pass `'1.0'` as the 5th argument to subscribe with the `match` parameter instead:

```jsx
const dataProviderWithRealtime = addRealTimeMethodsBasedOnMercure(
    dataProvider,
    'http://path.to.my.api/.well-known/mercure',
    'your.jwt.token',
    // The prefix used for each topic (without a slash at the end)
    'http://localhost/mercure',
    // Subscribe with the `match` parameter of the Mercure 1.0 protocol
    '1.0'
);
```

**Tip**: Mercure 1.0 hubs no longer read the `mercure.publish` and `mercure.subscribe` JWT claims. The token must grant the `publish` and `subscribe` actions with the `authorization_details` claim instead. Check the [Mercure upgrade guide](https://github.com/dunglas/mercure/blob/main/docs/UPGRADE.md) for details.

## Locks Based On A Lock Resource

The `ra-realtime` package offers a function augmenting a regular (API-based) `dataProvider` with locks methods based on a `locks` resource.

It will translate a `dataProvider.getLocks()` call to a `dataProvider.getList('locks')` call, and a `dataProvider.lock()` call to a `dataProvider.create('locks')` call.

The `lock` resource should contain the following fields:

```json
{
    "id": 123,
    "identity": "Toad",
    "resource": "people",
    "recordId": 18,
    "createdAt": "2020-09-29 10:20"
}
```

Please note that the `identity` and the `createdAt` formats depend on your API.

Here is how to use it in your react-admin application:

```jsx
import { Admin } from 'react-admin';
import { addLocksMethodsBasedOnALockResource } from '@react-admin/ra-realtime';

const dataProviderWithLocks = addLocksMethodsBasedOnALockResource(
    dataProvider // original dataProvider
);

const App = () => (
    <Admin dataProvider={dataProviderWithLocks}>{/* ... */}</Admin>
);
```

`addLocksMethodsBasedOnALockResource` accepts two optional arguments: the name of the locks resource (`'locks'` by default), and whether to publish [lock events](#lock-events) after each `lock()` and `unlock()` (`false` by default). Publishing requires the original `dataProvider` to implement `publish()`:

```jsx
const dataProviderWithLocks = addLocksMethodsBasedOnALockResource(
    dataProviderWithRealtime, // a dataProvider with real-time methods
    'locks',
    true
);
```

## Writing a Custom Adapter

If you're using another transport for real-time messages (WebSockets, long polling, GraphQL subscriptions, etc.), you'll have to implement `subscribe`, `unsubscribe`, and `publish` yourself in your `dataProvider`. As an example, here is an implementation using a local variable, that `ra-realtime` uses in tests:

```jsx
let subscriptions = [];

const dataProvider = {
    // regular dataProvider methods like getList, getOne, etc,
    // ...
    subscribe: async (topic, subscriptionCallback) => {
        subscriptions.push({ topic, subscriptionCallback });
        return Promise.resolve({ data: null });
    },

    unsubscribe: async (topic, subscriptionCallback) => {
        subscriptions = subscriptions.filter(
            subscription =>
                subscription.topic !== topic ||
                subscription.subscriptionCallback !== subscriptionCallback
        );
        return Promise.resolve({ data: null });
    },

    publish: (topic, event) => {
        if (!topic) {
            return Promise.reject(new Error('missing topic'));
        }
        if (!event.type) {
            return Promise.reject(new Error('missing event type'));
        }
        subscriptions.map(
            subscription =>
                topic === subscription.topic &&
                subscription.subscriptionCallback(event)
        );
        return Promise.resolve({ data: null });
    },
};
```

You can check the behavior of the real-time components by using the default console logging provided in `addRealTimeMethodsInLocalBrowser`.

## Calling the `dataProvider` Methods Directly

Once you've set a real-time `dataProvider` in your `<Admin>`, you can call the real-time methods in your React components via the `useDataProvider` hook.

For instance, here is a component displaying messages posted to the 'messages' topic in real time:

```jsx
import React, { useState } from 'react';
import { useDataProvider, useNotify } from 'react-admin';

const MessageList = () => {
    const notify = useNotify();
    const [messages, setMessages] = useState([]);
    const dataProvider = useDataProvider();

    useEffect(() => {
        const callback = event => {
            // event is like
            // {
            //     topic: 'messages',
            //     type: 'created',
            //     payload: 'New message',
            // }
            setMessages(messages => [...messages, event.payload]);
            notify('New message');
        };
        // subscribe to the 'messages' topic on mount
        dataProvider.subscribe('messages', callback);
        // unsubscribe on unmount
        return () => dataProvider.unsubscribe('messages', callback);
    }, [setMessages, notify, dataProvider]);

    return (
        <ul>
            {messages.map((message, index) => (
                <li key={index}>{message}</li>
            ))}
        </ul>
    );
};
```

And here is a button for publishing an event to the `messages` topic. All the subscribers to this topic will execute their callback:

```jsx
import React from 'react';
import { useDataProvider, useNotify } from 'react-admin';

const SendMessageButton = () => {
    const dataProvider = useDataProvider();
    const notify = useNotify();
    const handleClick = () => {
        dataProvider
            .publish('messages', { type: 'created', payload: 'New message' })
            .then(() => notify('Message sent'));
    };

    return <Button onClick={handleClick}>Send new message</Button>;
};
```

**Tip**: You should not need to call `publish()` directly very often. Most real-time backends publish events in reaction to a change in the data. So the previous example is fictive. In reality, a typical `<SendMessageButton>` would simply call `dataProvider.create('messages')`, and the API would create the new message AND publish the 'created' event to the real-time bus.
