import * as React from 'react';
import {
    useController,
    UseControllerProps,
    useFormContext,
    useFormState,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import polyglotI18nProvider from 'ra-i18n-polyglot';
import englishMessages from 'ra-language-english';
import fakeRestDataProvider from 'ra-data-fakerest';
import {
    Route,
    Routes,
    useNavigate,
    Link,
    HashRouter,
    useLocation,
} from 'react-router-dom';

import { CoreAdminContext } from '../core';
import {
    EditBase,
    RecordContextProvider,
    SaveContextProvider,
} from '../controller';
import { DeleteButton } from '../test-ui/DeleteButton';
import { Form, FormProps } from './Form';
import { useInput } from './useInput';
import { required, ValidationError } from './validation';
import { mergeTranslations } from '../i18n';
import { I18nProvider, RaRecord } from '../types';
import { TestMemoryRouter } from '../routing';
import { useNotificationContext } from '../notification';

export default {
    title: 'ra-core/form/Form',
};

const Input = props => {
    const { field, fieldState } = useInput(props);
    return (
        <div
            style={{
                display: 'flex',
                gap: '1em',
                margin: '1em',
                alignItems: 'center',
            }}
        >
            <label htmlFor={field.name}>{field.name}</label>
            <input
                aria-label={field.name}
                id={field.name}
                type="text"
                aria-invalid={fieldState.invalid}
                {...field}
            />
            {fieldState.error && fieldState.error.message ? (
                <ValidationError error={fieldState.error.message} />
            ) : null}
        </div>
    );
};

const SubmitButton = () => {
    const { dirtyFields } = useFormState();
    // useFormState().isDirty might differ from useFormState().dirtyFields (https://github.com/react-hook-form/react-hook-form/issues/4740)
    const isDirty = Object.keys(dirtyFields).length > 0;

    return (
        <button type="submit" disabled={!isDirty}>
            Submit
        </button>
    );
};

export const Basic = () => {
    const [submittedData, setSubmittedData] = React.useState<any>();
    return (
        <CoreAdminContext>
            <Form
                onSubmit={data => setSubmittedData(data)}
                record={{ id: 1, field1: 'bar', field6: null }}
            >
                <Input source="field1" />
                <Input source="field2" defaultValue="bar" />
                <Input source="field3" defaultValue="" />
                <Input source="field4" />
                <Input source="field5" parse={v => v || undefined} />
                <Input source="field6" />
                <SubmitButton />
            </Form>
            <pre>{JSON.stringify(submittedData, null, 2)}</pre>
        </CoreAdminContext>
    );
};

const CustomInput = (props: UseControllerProps) => {
    const { field, fieldState } = useController(props);
    return (
        <div
            style={{
                display: 'flex',
                gap: '1em',
                margin: '1em',
                alignItems: 'center',
            }}
        >
            <label htmlFor={field.name}>{field.name}</label>
            <input
                aria-label={field.name}
                id={field.name}
                type="text"
                aria-invalid={fieldState.invalid}
                {...field}
                value={field.value ?? ''}
            />
            <p>{fieldState.error?.message}</p>
        </div>
    );
};

export const SanitizeEmptyValues = () => {
    const [submittedData, setSubmittedData] = React.useState<any>();
    const field11 = { name: 'field11' };
    const field12 = {
        name: 'field12',
        defaultValue: 'bar',
    };
    const field13 = {
        name: 'field13',
        defaultValue: '',
    };
    const field14 = { name: 'field14' };
    const field16 = { name: 'field16' };
    return (
        <CoreAdminContext>
            <Form
                onSubmit={data => setSubmittedData(data)}
                record={{
                    id: 1,
                    field1: 'bar',
                    field6: null,
                    field11: 'bar',
                    field16: null,
                }}
                sanitizeEmptyValues
            >
                <Input source="field1" />
                <Input source="field2" defaultValue="bar" />
                <Input source="field3" defaultValue="" />
                <Input source="field4" />
                <Input source="field5" parse={v => v || undefined} />
                <Input source="field6" />
                <CustomInput {...field11} />
                <CustomInput {...field12} />
                <CustomInput {...field13} />
                <CustomInput {...field14} />
                <CustomInput {...field16} />

                <SubmitButton />
            </Form>
            <pre data-testid="result">
                {JSON.stringify(submittedData, null, 2)}
            </pre>
        </CoreAdminContext>
    );
};

const SetLanguageButton = () => {
    const { setValue } = useFormContext();
    return (
        <button
            type="button"
            onClick={() =>
                setValue('language', 'Russian', { shouldDirty: true })
            }
        >
            Set language to Russian
        </button>
    );
};

export const SubmitOnlyInputs = ({
    record = {
        id: 1,
        title: 'War and Peace',
        author: { first_name: 'Leo', last_name: 'Tolstoy' },
        year: 1869,
        language: 'English',
        created_at: '2025-03-12T08:15:00.000Z',
    },
    submitOnlyInputs = true,
}: {
    record?: Partial<RaRecord>;
    submitOnlyInputs?: boolean;
}) => {
    const [submittedData, setSubmittedData] = React.useState<any>();
    return (
        <CoreAdminContext>
            <Form
                onSubmit={data => setSubmittedData(data)}
                record={record}
                defaultValues={{ status: 'draft' }}
                submitOnlyInputs={submitOnlyInputs}
            >
                <Input source="title" />
                <Input source="author.first_name" />
                <SetLanguageButton />
                <button type="submit">Submit</button>
            </Form>
            <pre data-testid="result">
                {JSON.stringify(submittedData, null, 2)}
            </pre>
        </CoreAdminContext>
    );
};

SubmitOnlyInputs.args = {
    submitOnlyInputs: true,
};

SubmitOnlyInputs.argTypes = {
    submitOnlyInputs: { control: 'boolean' },
    record: { control: false },
};

export const NullValue = () => {
    const [result, setResult] = React.useState<any>();
    return (
        <CoreAdminContext>
            <Form record={{ foo: null }} onSubmit={data => setResult(data)}>
                <Input source="foo" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(result, null, 2)}</pre>
        </CoreAdminContext>
    );
};

export const UndefinedValue = () => {
    const [result, setResult] = React.useState<any>();
    return (
        <CoreAdminContext>
            <Form record={{}} onSubmit={data => setResult(data)}>
                <Input source="foo" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(result, null, 2)}</pre>
        </CoreAdminContext>
    );
};

const defaultI18nProvider = polyglotI18nProvider(() =>
    mergeTranslations(englishMessages, {
        app: {
            validation: {
                required: 'This field must be provided',
            },
        },
    })
);

export const FormLevelValidation = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => {
    const [submittedData, setSubmittedData] = React.useState<any>();
    return (
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Form
                onSubmit={data => setSubmittedData(data)}
                record={{ id: 1, field1: 'bar', field6: null }}
                validate={(values: any) => {
                    const errors: any = {};
                    if (!values.defaultMessage) {
                        errors.defaultMessage = 'ra.validation.required';
                    }
                    if (!values.customMessage) {
                        errors.customMessage = 'This field is required';
                    }
                    if (!values.customMessageTranslationKey) {
                        errors.customMessageTranslationKey =
                            'app.validation.required';
                    }
                    if (!values.missingCustomMessageTranslationKey) {
                        errors.missingCustomMessageTranslationKey =
                            'app.validation.missing';
                    }
                    return errors;
                }}
            >
                <Input source="defaultMessage" />
                <Input source="customMessage" />
                <Input source="customMessageTranslationKey" />
                <Input source="missingCustomMessageTranslationKey" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(submittedData, null, 2)}</pre>
        </CoreAdminContext>
    );
};

export const InputLevelValidation = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => {
    const [submittedData, setSubmittedData] = React.useState<any>();
    return (
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Form
                onSubmit={data => setSubmittedData(data)}
                record={{ id: 1, field1: 'bar', field6: null }}
            >
                <Input source="defaultMessage" validate={required()} />
                <Input
                    source="customMessage"
                    validate={required('This field is required')}
                />
                <Input
                    source="customMessageTranslationKey"
                    validate={required('app.validation.required')}
                />
                <Input
                    source="missingCustomMessageTranslationKey"
                    validate={required('app.validation.missing')}
                />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(submittedData, null, 2)}</pre>
        </CoreAdminContext>
    );
};

const zodSchema = z.object({
    defaultMessage: z.string(), //.min(1),
    customMessage: z.string({ error: 'This field is required' }),
    customMessageTranslationKey: z.string({ error: 'app.validation.required' }),
    missingCustomMessageTranslationKey: z.string({
        error: 'app.validation.missing',
    }),
});

export const ZodResolver = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => {
    const [result, setResult] = React.useState<any>();
    return (
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Form
                record={{}}
                onSubmit={data => setResult(data)}
                resolver={zodResolver(zodSchema)}
            >
                <Input source="defaultMessage" />
                <Input source="customMessage" />
                <Input source="customMessageTranslationKey" />
                <Input source="missingCustomMessageTranslationKey" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(result, null, 2)}</pre>
        </CoreAdminContext>
    );
};

type Schema = z.infer<typeof zodSchema>;

export const ZodResolverWithSchema = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => {
    const [result, setResult] = React.useState<any>();
    return (
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Form<Schema>
                record={{}}
                onSubmit={data => setResult(data)}
                resolver={zodResolver(zodSchema)}
            >
                <Input source="defaultMessage" />
                <Input source="customMessage" />
                <Input source="customMessageTranslationKey" />
                <Input source="missingCustomMessageTranslationKey" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(result, null, 2)}</pre>
        </CoreAdminContext>
    );
};

const yupSchema = yup.object({
    defaultMessage: yup.string().required(),
    customMessage: yup.string().required('This field is required'),
    customMessageTranslationKey: yup
        .string()
        .required('app.validation.required'),
    missingCustomMessageTranslationKey: yup
        .string()
        .required('app.validation.missing'),
});

export const YupResolver = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => {
    const [result, setResult] = React.useState<any>();
    return (
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Form
                record={{}}
                onSubmit={data => setResult(data)}
                resolver={yupResolver(yupSchema)}
            >
                <Input source="defaultMessage" />
                <Input source="customMessage" />
                <Input source="customMessageTranslationKey" />
                <Input source="missingCustomMessageTranslationKey" />
                <button type="submit">Submit</button>
            </Form>
            <pre>{JSON.stringify(result, null, 2)}</pre>
        </CoreAdminContext>
    );
};

const FormUnderTest = () => {
    const navigate = useNavigate();
    return (
        <>
            <Form
                record={{ title: 'lorem', body: 'ipsum' }}
                onSubmit={() => setTimeout(() => navigate('/'), 0)}
                warnWhenUnsavedChanges
            >
                <Input source="title" />
                <Input source="body" />
                <button type="submit">Submit</button>
            </Form>
            <Link to="/">Leave the form</Link>
        </>
    );
};

export const WarnWhenUnsavedChanges = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => (
    <CoreAdminContext i18nProvider={i18nProvider}>
        <Routes>
            <Route path="/" element={<Link to="/form">Go to form</Link>} />
            <Route path="/form" element={<FormUnderTest />} />
        </Routes>
    </CoreAdminContext>
);

export const InNonDataRouter = ({
    i18nProvider = defaultI18nProvider,
}: {
    i18nProvider?: I18nProvider;
}) => (
    <HashRouter
        future={{ v7_relativeSplatPath: false, v7_startTransition: false }}
    >
        <CoreAdminContext i18nProvider={i18nProvider}>
            <Routes>
                <Route path="/" element={<Link to="/form">Go to form</Link>} />
                <Route path="/form" element={<FormUnderTest />} />
            </Routes>
        </CoreAdminContext>
    </HashRouter>
);

const PostEditWithDelete = ({
    mutationMode,
}: {
    mutationMode: 'undoable' | 'optimistic' | 'pessimistic';
}) => (
    <EditBase resource="posts" id={1} mutationMode={mutationMode}>
        <Form warnWhenUnsavedChanges>
            <Input source="title" />
            <Input source="body" />
            <DeleteButton
                label="Delete"
                mutationMode={mutationMode}
                redirect="/posts"
            />
            <button type="submit">Submit</button>
        </Form>
    </EditBase>
);

/**
 * Edit a field (making the form dirty), then click Delete. The record is
 * deleted and the app redirects to the list, but the unsaved-changes blocker
 * pops a spurious "unsaved changes" confirm dialog even though the record is
 * already gone.
 */
export const WarnWhenUnsavedChangesWithDelete = ({
    i18nProvider = defaultI18nProvider,
    mutationMode = 'undoable',
}: {
    i18nProvider?: I18nProvider;
    mutationMode?: 'undoable' | 'optimistic' | 'pessimistic';
}) => (
    <TestMemoryRouter initialEntries={['/posts/1']}>
        <CoreAdminContext
            dataProvider={fakeRestDataProvider(
                {
                    posts: [
                        { id: 1, title: 'Hello', body: 'world' },
                        { id: 2, title: 'Foo', body: 'bar' },
                    ],
                },
                process.env.NODE_ENV !== 'test'
            )}
            i18nProvider={i18nProvider}
        >
            <Routes>
                <Route
                    path="/posts/:id"
                    element={<PostEditWithDelete mutationMode={mutationMode} />}
                />
                <Route path="/posts" element={<p>Post list</p>} />
            </Routes>
        </CoreAdminContext>
    </TestMemoryRouter>
);

WarnWhenUnsavedChangesWithDelete.argTypes = {
    mutationMode: {
        options: ['undoable', 'optimistic', 'pessimistic'],
        control: { type: 'select' },
    },
};

const Notifications = () => {
    const { notifications } = useNotificationContext();
    return (
        <ul>
            {notifications.map(({ message }, id) => (
                <li key={id}>{message}</li>
            ))}
        </ul>
    );
};

export const ServerSideValidation = () => {
    const save = React.useCallback(values => {
        const errors: any = {};
        if (!values.defaultMessage) {
            errors.defaultMessage = 'ra.validation.required';
        }
        if (!values.customMessage) {
            errors.customMessage = 'This field is required';
        }
        if (!values.customMessageTranslationKey) {
            errors.customMessageTranslationKey = 'app.validation.required';
        }
        if (!values.missingCustomMessageTranslationKey) {
            errors.missingCustomMessageTranslationKey =
                'app.validation.missing';
        }
        if (!values.customGlobalMessage) {
            errors.customGlobalMessage = 'ra.validation.required';
            errors.root = {
                serverError: 'There are validation errors. Please fix them.',
            };
        }
        return Object.keys(errors).length > 0 ? errors : undefined;
    }, []);
    return (
        <CoreAdminContext i18nProvider={defaultI18nProvider}>
            <SaveContextProvider value={{ save }}>
                <Form
                    record={{
                        id: 1,
                        defaultMessage: 'foo',
                        customMessage: 'foo',
                        customMessageTranslationKey: 'foo',
                        missingCustomMessageTranslationKey: 'foo',
                        customGlobalMessage: 'foo',
                    }}
                >
                    <Input source="defaultMessage" />
                    <Input source="customMessage" />
                    <Input source="customMessageTranslationKey" />
                    <Input source="missingCustomMessageTranslationKey" />
                    <Input source="customGlobalMessage" />
                    <button type="submit">Submit</button>
                </Form>
                <Notifications />
            </SaveContextProvider>
        </CoreAdminContext>
    );
};

export const MultiRoutesForm = ({
    url,
    initialRecord,
    defaultValues,
}: {
    url?: any;
    initialRecord?: Partial<RaRecord>;
    defaultValues?: Partial<RaRecord>;
}) => (
    <React.StrictMode>
        <TestMemoryRouter key={url} initialEntries={[url]}>
            <CoreAdminContext i18nProvider={defaultI18nProvider}>
                <Routes>
                    <Route
                        path="/form/*"
                        element={
                            <RecordContextProvider value={initialRecord}>
                                <FormWithSubRoutes
                                    defaultValues={defaultValues}
                                />
                            </RecordContextProvider>
                        }
                    />
                </Routes>
            </CoreAdminContext>
        </TestMemoryRouter>
    </React.StrictMode>
);

MultiRoutesForm.args = {
    url: 'unmodified',
    initialRecord: 'none',
};

MultiRoutesForm.argTypes = {
    url: {
        options: [
            'unmodified',
            'modified with location state',
            'modified with location search',
        ],
        mapping: {
            unmodified: '/form/general',
            'modified with location state': {
                pathname: '/form/general',
                state: { record: { body: 'from-state' } },
            },
            'modified with location search': `/form/general?source=${encodeURIComponent(JSON.stringify({ body: 'from-search' }))}`,
        },
        control: { type: 'select' },
    },
    defaultValues: {
        options: ['none', 'provided'],
        mapping: {
            none: undefined,
            provided: {
                category: 'default category',
            },
        },
        control: { type: 'select' },
    },
    initialRecord: {
        options: ['none', 'provided'],
        mapping: {
            none: undefined,
            provided: { title: 'lorem', body: 'unmodified' },
        },
        control: { type: 'select' },
    },
};

const FormWithSubRoutes = (props: Partial<FormProps>) => {
    return (
        <Form {...props}>
            <TabbedForm />
            <SubmitButton />
        </Form>
    );
};

const TabbedForm = () => {
    const location = useLocation();

    return (
        <>
            <div style={{ display: 'flex', gap: '1rem' }}>
                <Link
                    to={{
                        ...location,
                        pathname: 'general',
                    }}
                >
                    General
                </Link>
                <Link
                    to={{
                        ...location,
                        pathname: 'content',
                    }}
                >
                    Settings
                </Link>
            </div>
            <Tab name="general">
                <Input source="title" />
                <Input source="category" />
            </Tab>
            <Tab name="content">
                <Input source="body" />
            </Tab>
        </>
    );
};
const Tab = ({
    children,
    name,
}: {
    children: React.ReactNode;
    name: string;
}) => {
    const location = useLocation();

    return (
        <div
            style={{
                display: location.pathname.endsWith(`/${name}`)
                    ? 'flex'
                    : 'none',
            }}
        >
            {children}
        </div>
    );
};

const userFromLocation = {
    id: 2,
    name: 'Jane Doe',
    role: 'admin',
    nickname: 'jane',
    address: { city: 'Lyon', zip: '69001' },
    'address.city': 'Nancy',
};

// like <SaveButton type="button">
const SaveWithHandleSubmit = ({
    onSave,
}: {
    onSave: (values: any) => void;
}) => {
    const { handleSubmit } = useFormContext();
    return (
        <button type="button" onClick={handleSubmit(onSave)}>
            Save
        </button>
    );
};

export const PrefillFromLocation = ({
    url = `/?source=${encodeURIComponent(JSON.stringify(userFromLocation))}`,
    allowedLocationFields,
    disablePrefillFromLocation,
}: {
    url?: any;
    allowedLocationFields?: string[];
    disablePrefillFromLocation?: boolean;
}) => {
    const [submittedValues, setSubmittedValues] = React.useState<any>();
    return (
        <TestMemoryRouter
            key={JSON.stringify({
                url,
                allowedLocationFields,
                disablePrefillFromLocation,
            })}
            initialEntries={[url]}
        >
            <CoreAdminContext i18nProvider={defaultI18nProvider}>
                <Form
                    record={{
                        id: 1,
                        name: 'John Doe',
                        role: 'user',
                        address: { city: 'Paris', zip: '75001' },
                    }}
                    onSubmit={values => setSubmittedValues(values)}
                    allowedLocationFields={allowedLocationFields}
                    disablePrefillFromLocation={disablePrefillFromLocation}
                >
                    <Input source="id" />
                    <Input source="name" />
                    <Input source="address.city" />
                    <button type="submit">Submit</button>
                    <SaveWithHandleSubmit onSave={setSubmittedValues} />
                </Form>
                {submittedValues && (
                    <pre aria-label="Submitted values">
                        {JSON.stringify(submittedValues, null, 2)}
                    </pre>
                )}
            </CoreAdminContext>
        </TestMemoryRouter>
    );
};

PrefillFromLocation.args = {
    url: 'location search',
    allowedLocationFields: 'none',
    disablePrefillFromLocation: false,
};

PrefillFromLocation.argTypes = {
    url: {
        options: ['location search', 'location state'],
        mapping: {
            'location search': `/?source=${encodeURIComponent(JSON.stringify(userFromLocation))}`,
            'location state': {
                pathname: '/',
                state: { record: userFromLocation },
            },
        },
        control: { type: 'select' },
    },
    allowedLocationFields: {
        options: ['none', 'role', 'role and address'],
        mapping: {
            none: undefined,
            role: ['role'],
            'role and address': ['role', 'address'],
        },
        control: { type: 'select' },
    },
    disablePrefillFromLocation: {
        control: { type: 'boolean' },
    },
};
