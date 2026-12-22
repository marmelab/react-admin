---
title: "<ReferenceManyCountBase>"
---

When you need to render the number of records related to another record via a one-to-many relationship (e.g. the number of comments related to a post), use the `<ReferenceManyCountBase>` component. It calls `dataProvider.getManyReference()` with the `pagination` parameter set to retrieve no data - only the total number of records.

## Usage

Use `<ReferenceManyCountBase>` anywhere inside a [`RecordContext`](./useRecordContext.md). You must set the `reference` and `target` props to match the relationship:

- `reference` is the name of the related resource to fetch (e.g. `comments`)
- `target` is the name of the field in the related resource that points to the current resource (e.g. `post_id`)

For instance, to display the number of comments related to a post in a List view:

```jsx
import { 
    ListBase,
    RecordsIterator,
    ReferenceManyCountBase,
} from 'ra-core';
import { TextField } from './TextField';
import { DateField } from './DateField';

export const PostList = () => (
    <ListBase>
        <table>
            <thead>
                <tr>
                    <th>Id</th>
                    <th>Title</th>
                    <th>Published</th>
                    <th>Nb comments</th>
                </tr>
            </thead>
            <tbody>
                <RecordsIterator>
                    <tr>
                        <td><TextField source="id" /></td>
                        <td><TextField source="title" /></td>
                        <td><DateField source="published_at" /></td>
                        <td>
                            <ReferenceManyCountBase
                                reference="comments"
                                target="post_id"
                            />
                        </td>
                    </tr>
                </RecordsIterator>
            </tbody>
        </table>
    </ListBase>
)
```


## Props

| Prop        | Required | Type                                        | Default                          | Description                                                               |
| ----------- | -------- | ------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------- |
| `reference` | Required | string                                      | -                                | Name of the related resource to fetch (e.g. `comments`)                   |
| `target`    | Required | string                                      | -                                | Name of the field in the related resource that points to the current one. |
| `filter`    | Optional | Object                                      | -                                | Filter to apply to the query.                                             |
| `link`      | Optional | bool                                        | `false`                          | If true, wraps the count in a link to the filtered list view.             |
| `linkClassName` | Optional | string                                      | -                                | CSS class name of the link.                                               |
| `render`    | Optional | Function                                    | -                                | Function used to render the count.                                        |
| `resource`  | Optional | string                                      | -                                | Resource to count. Default to the current `ResourceContext`               |
| `sort`      | Optional | `{ field: string, order: 'ASC' or 'DESC' }` | `{ field: 'id', order: 'DESC' }` | The sort option sent to `getManyReference`                                |
| `timeout`   | Optional | number                                      | 1000                             | Number of milliseconds to wait before displaying the loading indicator.   |


## `render`

By default, `<ReferenceManyCountBase>` renders the total as a raw number. You can pass a `render` function to customize the rendering:

```jsx
import { ReferenceManyCountBase } from 'ra-core';

<ReferenceManyCountBase
    reference="comments"
    target="post_id"
    render={({ total }) => <span>{total} comments</span>}
/>
```

## `filter`

If you want to count the number of records matching a given filter, pass it as the `filter` prop. For example, to count the number of comments already published:

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
    filter={{ is_published: true }}
/>
```

## `link`

If you want to wrap the count in a link to the list view filtered for the current record, pass `true` to the `link` prop.

```jsx
<ReferenceManyCountBase
    reference="comments"
    target="post_id"
    link
/>
```

When used in conjunction to the `filter` prop, the link points to the list view with the filter applied.

**Tip**: If your `authProvider` implements [the `canAccess` method](./AuthProviderWriting.md#canaccess), the count is only wrapped in a link when users can access the list view of the `reference` resource. See [Access Control](#access-control).

## `linkClassName`

Use the `linkClassName` prop to set the CSS class name of the link rendered when [`link`](#link) is true.

```jsx
<ReferenceManyCountBase
    reference="comments"
    target="post_id"
    link
    linkClassName="comments-link"
/>
```

## `reference`

The `reference` prop is required and must be the name of the related resource to fetch. For instance, to fetch the number of comments related to the current post:

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
/>
```

## `resource`

By default, the `<ReferenceManyCountBase>` component uses the current `ResourceContext`, so you don't need to pass the `resource` prop to count the number of records in the current Resource. If you want to count a different resource, pass it as the `resource` prop.

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
    resource="posts"
/>
```

## `sort`

If you want to customize the sort options passed to `getManyReference` (for instance because your relation table does not have an `id` column), you can pass a custom `sort` prop:

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
    sort={{ field: 'custom_id', order: 'ASC' }}
/>
```

## `target`

The `target` prop is required and must be the name of the field in the related resource that points to the current one. For instance, when fetching the number of comments related to the current post, if a comment relates to a post via a `post_id` foreign key, you must set the `target` prop to `post_id`:

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
/>
```

## `timeout`

The `<ReferenceManyCountBase>` component displays a loading indicator after 1 second. This is useful to avoid displaying a loading indicator when the count is retrieved in a few milliseconds. You can change this delay by passing a `timeout` prop.

```jsx
<ReferenceManyCountBase 
    label="Comments"
    reference="comments"
    target="post_id"
    timeout={500}
/>
```

## Access Control

If your `authProvider` implements [the `canAccess` method](./AuthProviderWriting.md#canaccess) and you set the [`link`](#link) prop, `<ReferenceManyCountBase>` verifies whether users have access to the List view of the `reference` resource. If they don't, it renders the count without a link.

For instance, given the following `<ReferenceManyCountBase>`:

```jsx
<ReferenceManyCountBase reference="comments" target="post_id" link />
```

React-admin calls `canAccess` with the following parameters:

```js
{ action: "list", resource: "comments" }
```

The current record isn't passed, so react-admin calls `canAccess` only once, even when the component is rendered for every row of a list.
