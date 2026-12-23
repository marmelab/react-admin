/**
 * Type-level tests for <ListBase render>, checked by the CI type-check of this example.
 * render only receives loaded data when error, and either emptyWhileLoading
 * or both loading and offline, are set.
 *
 * Not imported by the app on purpose: it lives here because ra-core specs and
 * stories are not type-checked in CI.
 */
import * as React from 'react';
import { ListBase } from 'react-admin';

type Post = { id: number; title: string };

export const LoadingAndOfflineHandled = () => (
    <ListBase
        loading={null}
        offline={null}
        error={null}
        render={({ data }) => data.map(record => record.id)}
    />
);

export const EmptyWhileLoadingHandled = () => (
    <ListBase
        emptyWhileLoading
        error={null}
        render={({ data }) => data.map(record => record.id)}
    />
);

export const ExplicitRecordType = () => (
    <ListBase<Post>
        emptyWhileLoading
        error={null}
        render={({ data }) => data.map(record => record.title)}
    />
);

export const ErrorNotHandled = () => (
    <ListBase
        // @ts-expect-error data may be undefined when error is not handled
        render={({ data }) => data.map(record => record.id)}
    />
);

export const ErrorDisabled = () => (
    <ListBase
        loading={null}
        offline={null}
        error={false}
        // @ts-expect-error data may be undefined when error is disabled
        render={({ data }) => data.map(record => record.id)}
    />
);

export const ErrorMaybeUndefined = ({ showError }: { showError: boolean }) => (
    <ListBase
        emptyWhileLoading
        error={showError ? <p>Error</p> : undefined}
        // @ts-expect-error data may be undefined when error may not be handled
        render={({ data }) => data.map(record => record.id)}
    />
);

export const EmptyWhileLoadingWithoutError = () => (
    <ListBase
        emptyWhileLoading
        // @ts-expect-error data may be undefined when error is not handled
        render={({ data }) => data.map(record => record.id)}
    />
);

export const OfflineNotHandled = () => (
    <ListBase
        loading={null}
        error={null}
        // @ts-expect-error data may be undefined when offline is not handled
        render={({ data }) => data.map(record => record.id)}
    />
);
