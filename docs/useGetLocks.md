---
layout: default
title: "useGetLocks"
---

# `useGetLocks`

This [Enterprise Edition](https://react-admin-ee.marmelab.com)<img class="icon" src="./img/premium.svg" alt="React Admin Enterprise Edition icon" /> hook gets all the locks for a given resource. Calls `dataProvider.getLocks()` on mount.

## Installation

`useGetLocks` is part of the `@react-admin/ra-realtime` package, which requires a valid [Enterprise Edition](https://react-admin-ee.marmelab.com/) subscription. Once subscribed, follow the [instructions to get access to the private npm registry](https://react-admin-ee.marmelab.com/setup), then install the package:

```sh
npm install --save @react-admin/ra-realtime
# or
yarn add @react-admin/ra-realtime
```

## Usage

```jsx
import { useGetLocks } from '@react-admin/ra-realtime';

const { data } = useGetLocks('posts');
```

Here is how to use it in a custom [`<DataTable>`](./DataTable.md), to disable edit and delete buttons for locked records:

{% raw %}
```tsx
const MyPostGrid = () => {
    const resource = useResourceContext();
    const { data: locks } = useGetLocks(resource);
    return (
        <DataTable
            bulkActionButtons={false}
        >
            <DataTable.Col label="Title">
                <MyPostTitle locks={locks} />
            </DataTable.Col>
            <DataTable.Col label="Actions" align="right">
                <MyPostActions locks={locks} />
            </DataTable.Col>
        </DataTable>
    );
};

const MyPostTitle = ({ locks }: { locks: Lock[] }) => {
    const record = useRecordContext();
    const lock = locks.find(l => l.recordId === record.id);

    return (
        <>
            <TextField source="title" />
            {lock && (
                <span style={{ color: 'red' }}>
                    {` (Locked by ${lock.identity})`}
                </span>
            )}
        </>
    );
};

const MyPostActions = ({ locks }: { locks: Lock[] }) => {
    const record = useRecordContext();
    const locked = locks.find(l => l.recordId === record.id);

    return (
        <>
            <DeleteButton disabled={!!locked} />
            <LockableEditButton disabled={!!locked} />
        </>
    );
};
```
{% endraw %}
