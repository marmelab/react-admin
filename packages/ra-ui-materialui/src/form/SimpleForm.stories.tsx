import * as React from 'react';
import {
    maxValue,
    required,
    ResourceContextProvider,
    testDataProvider,
    TestMemoryRouter,
} from 'ra-core';
import {
    Stack,
    Grid,
    ThemeProvider,
    createTheme,
    Typography,
} from '@mui/material';

import { AdminContext } from '../AdminContext';
import { Edit } from '../detail';
import { NumberInput, TextInput } from '../input';
import { SimpleForm } from './SimpleForm';
import { Labeled } from '../Labeled';
import { TextField, NumberField } from '../field';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export default { title: 'ra-ui-materialui/forms/SimpleForm' };

const data = {
    id: 1,
    title: 'War and Peace',
    author: 'Leo Tolstoy',
    year: 1869,
};

const Wrapper = ({
    children,
    i18nProvider = {
        translate: (x, options) => options?._ ?? x,
        changeLocale: () => Promise.resolve(),
        getLocale: () => 'en',
    },
}) => (
    <AdminContext
        i18nProvider={i18nProvider}
        dataProvider={testDataProvider({
            getOne: () => Promise.resolve({ data }),
        } as any)}
        defaultTheme="light"
    >
        <ResourceContextProvider value="books">
            <Edit id={1} sx={{ width: 600 }}>
                {children}
            </Edit>
        </ResourceContextProvider>
    </AdminContext>
);

export const Basic = () => (
    <Wrapper>
        <SimpleForm>
            <TextInput source="title" />
            <TextInput source="author" />
            <NumberInput source="year" />
        </SimpleForm>
    </Wrapper>
);

export const CustomLayout = () => (
    <Wrapper>
        <SimpleForm>
            <TextInput source="title" />
            <Stack direction="row" gap={1} width="100%">
                <TextInput source="author" sx={{ width: '50%' }} />
                <NumberInput source="year" sx={{ width: '50%' }} />
            </Stack>
        </SimpleForm>
    </Wrapper>
);

export const StackProps = () => (
    <Wrapper>
        <SimpleForm spacing={3} alignItems="center">
            <TextInput source="title" />
            <TextInput source="author" />
            <NumberInput source="year" />
        </SimpleForm>
    </Wrapper>
);

const LabelAndInput = ({ label, input }) => (
    <Grid container columnSpacing={2}>
        <Grid item xs={3} textAlign={'right'} alignContent="space-around">
            <Typography variant="body2" color="text.secondary">
                {label}
            </Typography>
        </Grid>
        <Grid item xs={9}>
            {React.cloneElement(input, {
                label: '',
                helperText: false,
                margin: 'none',
                variant: 'outlined',
            })}
        </Grid>
    </Grid>
);

export const SideLabel = () => (
    <Wrapper>
        <SimpleForm alignItems="center" gap={1}>
            <LabelAndInput label="Title" input={<TextInput source="title" />} />
            <LabelAndInput
                label="Author"
                input={<TextInput source="author" />}
            />
            <LabelAndInput label="Year" input={<NumberInput source="year" />} />
        </SimpleForm>
    </Wrapper>
);

export const NoToolbar = () => (
    <Wrapper>
        <SimpleForm toolbar={false}>
            <TextInput source="title" />
            <TextInput source="author" />
            <NumberInput source="year" />
        </SimpleForm>
    </Wrapper>
);

export const WithFields = () => (
    <Wrapper
        i18nProvider={{
            translate: x => x,
            changeLocale: async () => {},
            getLocale: () => 'en',
        }}
    >
        <SimpleForm>
            <TextInput source="title" />
            <TextInput source="author" />
            <NumberInput source="year" />
            <Labeled>
                <TextField source="title" />
            </Labeled>
            <Labeled>
                <TextField source="author" />
            </Labeled>
            <Labeled>
                <NumberField source="year" />
            </Labeled>
        </SimpleForm>
    </Wrapper>
);

const translate = (x, options) => {
    switch (x) {
        case 'resources.books.name':
            return 'Books';
        case 'ra.page.edit':
            return 'Edit';
        case 'resources.books.fields.title':
            return 'Title';
        case 'resources.books.fields.author':
            return 'Author';
        case 'resources.books.fields.year':
            return 'Year';
        case 'ra.action.save':
            return 'Save';
        case 'ra.action.delete':
            return 'Delete';
        case 'ra.validation.required.author':
            return 'The author is required';
        case 'ra.validation.maxValue':
            return `The year must be less than ${options.max}`;
        default:
            console.warn(`Missing translation for key '${x}'`);
            return options?._ ?? x;
    }
};

const validate = values => {
    const errors = {} as any;
    if (!values.title) {
        errors.title = 'The title is required';
    }
    if (!values.author) {
        errors.author = 'ra.validation.required.author';
    }
    if (values.year > 2000) {
        errors.year = {
            message: 'ra.validation.maxValue',
            args: { max: 2000 },
        };
    }
    return errors;
};

export const GlobalValidation = () => (
    <Wrapper
        i18nProvider={{
            translate,
            changeLocale: () => Promise.resolve(),
            getLocale: () => 'en',
        }}
    >
        <SimpleForm validate={validate}>
            <TextInput source="title" />
            <TextInput source="author" />
            <NumberInput source="year" />
        </SimpleForm>
    </Wrapper>
);

export const InputBasedValidation = () => (
    <Wrapper
        i18nProvider={{
            translate,
            changeLocale: () => Promise.resolve(),
            getLocale: () => 'en',
        }}
    >
        <SimpleForm>
            <TextInput
                source="title"
                validate={required('The title is required')}
            />
            <TextInput
                source="author"
                validate={required('ra.validation.required.author')}
            />
            <NumberInput
                source="year"
                validate={maxValue(2000, 'ra.validation.maxValue')}
            />
        </SimpleForm>
    </Wrapper>
);

export const SubmitOnlyInputs = () => {
    const [updateData, setUpdateData] = React.useState<any>();
    const dataProvider = React.useMemo(
        () =>
            testDataProvider({
                getOne: () => Promise.resolve({ data }),
                update: (_resource, params) => {
                    setUpdateData(params.data);
                    return Promise.resolve({
                        data: { ...params.previousData, ...params.data },
                    });
                },
            } as any),
        []
    );
    return (
        <AdminContext
            i18nProvider={{
                translate: (x, options) => options?._ ?? x,
                changeLocale: () => Promise.resolve(),
                getLocale: () => 'en',
            }}
            dataProvider={dataProvider}
            defaultTheme="light"
        >
            <ResourceContextProvider value="books">
                <Edit
                    id={1}
                    mutationMode="pessimistic"
                    redirect={false}
                    sx={{ width: 600 }}
                >
                    <SimpleForm submitOnlyInputs>
                        <TextInput source="title" />
                        <TextInput source="author" />
                    </SimpleForm>
                </Edit>
                <Typography variant="body2" sx={{ mt: 2 }}>
                    Data sent to dataProvider.update():
                </Typography>
                <pre data-testid="update-data">
                    {JSON.stringify(updateData, null, 2)}
                </pre>
            </ResourceContextProvider>
        </AdminContext>
    );
};

export const Controlled = () => {
    const [record, setRecord] = React.useState({} as any);
    return (
        <TestMemoryRouter>
            <ThemeProvider theme={createTheme()}>
                <QueryClientProvider client={new QueryClient()}>
                    <ResourceContextProvider value="books">
                        <SimpleForm onSubmit={values => setRecord(values)}>
                            <TextInput source="title" />
                            <TextInput source="author" />
                            <NumberInput source="year" />
                        </SimpleForm>
                        <div>Record values: {JSON.stringify(record)}</div>
                    </ResourceContextProvider>
                </QueryClientProvider>
            </ThemeProvider>
        </TestMemoryRouter>
    );
};
