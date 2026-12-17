import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
    RecordContextProvider,
    ResourceContextProvider,
    testDataProvider,
    useArrayInput,
} from 'ra-core';

import { AdminContext } from '../../AdminContext';
import { SimpleForm } from '../../form';
import { NumberInput } from '../NumberInput';
import { TextInput } from '../TextInput';
import { ArrayInput } from './ArrayInput';
import { SimpleFormIterator } from './SimpleFormIterator';
import { useFormContext } from 'react-hook-form';
import {
    GlobalValidation,
    ScalarWithValidation,
    ValidationInFormTab,
    NestedInline,
    WithReferenceField,
    NestedInlineNoTranslation,
    Validation,
    Focus,
    Reset,
    ConditionalArrayInputValidationContent,
    TriggerValidation,
    PrefillFromLocation,
    PrefillFromLocationOnEdit,
} from './ArrayInput.stories';

describe('<ArrayInput />', () => {
    it('should pass array functions to child', async () => {
        let childProps;
        const MockChild = () => {
            childProps = useArrayInput();
            return null;
        };
        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="posts">
                    <SimpleForm
                        onSubmit={jest.fn}
                        defaultValues={{
                            foo: [{ id: 1 }, { id: 2 }],
                        }}
                    >
                        <ArrayInput source="foo">
                            <MockChild />
                        </ArrayInput>
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );

        await waitFor(() => {
            expect(childProps.fields.length).toEqual(2);
        });
    });

    it('should not create any section subform when the value is undefined', () => {
        const { baseElement } = render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="posts">
                    <SimpleForm onSubmit={jest.fn}>
                        <ArrayInput source="foo">
                            <SimpleFormIterator />
                        </ArrayInput>
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );
        expect(baseElement.querySelectorAll('section')).toHaveLength(0);
    });

    it('should create one section subform per value in the array', async () => {
        const { baseElement } = render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="bar">
                    <SimpleForm
                        onSubmit={jest.fn}
                        defaultValues={{
                            foo: [{}, {}, {}],
                        }}
                    >
                        <ArrayInput source="foo">
                            <SimpleFormIterator />
                        </ArrayInput>
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );
        await waitFor(() => {
            expect(
                baseElement.querySelectorAll('.RaSimpleFormIterator-line')
            ).toHaveLength(3);
        });
    });

    it('should render each input once per value in the array', () => {
        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="bar">
                    <SimpleForm
                        onSubmit={jest.fn}
                        defaultValues={{
                            arr: [
                                { id: 123, foo: 'bar' },
                                { id: 456, foo: 'baz' },
                            ],
                        }}
                    >
                        <ArrayInput source="arr">
                            <SimpleFormIterator>
                                <NumberInput source="id" />
                                <TextInput source="foo" />
                            </SimpleFormIterator>
                        </ArrayInput>
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );
        expect(
            screen.queryAllByLabelText('resources.bar.fields.arr.id')
        ).toHaveLength(2);
        expect(
            screen
                .queryAllByLabelText('resources.bar.fields.arr.id')
                .map(input => (input as HTMLInputElement).value)
        ).toEqual(['123', '456']);
        expect(
            screen.queryAllByLabelText('resources.bar.fields.arr.foo')
        ).toHaveLength(2);
        expect(
            screen
                .queryAllByLabelText('resources.bar.fields.arr.foo')
                .map(input => (input as HTMLInputElement).value)
        ).toEqual(['bar', 'baz']);
    });

    it('should apply validation to both itself and its inner inputs', async () => {
        render(<Validation />);

        fireEvent.click(await screen.findByLabelText('Add'));
        fireEvent.click(screen.getByText('Save'));
        await waitFor(() => {
            // The two inputs in each item are required
            expect(screen.queryAllByText('Required')).toHaveLength(2);
        });
        fireEvent.click(screen.getAllByLabelText('Remove')[2]);
        fireEvent.click(screen.getAllByLabelText('Remove')[1]);
        fireEvent.click(screen.getByText('Save'));

        await screen.findByText('You need two authors at minimum');
    });

    it('should maintain its form value after having been unmounted', async () => {
        let value, setArrayInputVisible;

        const MyArrayInput = () => {
            const [visible, setVisible] = React.useState(true);
            const { getValues } = useFormContext();
            value = jest.fn(() => getValues('arr'));
            value();

            setArrayInputVisible = setVisible;

            return visible ? (
                <ArrayInput source="arr">
                    <SimpleFormIterator>
                        <TextInput source="id" />
                        <TextInput source="foo" />
                    </SimpleFormIterator>
                </ArrayInput>
            ) : null;
        };

        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="bar">
                    <SimpleForm
                        onSubmit={jest.fn}
                        defaultValues={{
                            arr: [
                                { id: 1, foo: 'bar' },
                                { id: 2, foo: 'baz' },
                            ],
                        }}
                    >
                        <MyArrayInput />
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );

        await waitFor(() => {
            expect(value.mock.results[0].value).toEqual([
                { id: 1, foo: 'bar' },
                { id: 2, foo: 'baz' },
            ]);
        });

        setArrayInputVisible(false);

        await waitFor(() => {
            expect(value.mock.results[0].value).toEqual([
                { id: 1, foo: 'bar' },
                { id: 2, foo: 'baz' },
            ]);
        });
    });

    it('should not clear errors of children when unmounted', async () => {
        let setArrayInputVisible;

        const MyArrayInput = () => {
            const [visible, setVisible] = React.useState(true);

            setArrayInputVisible = setVisible;

            return visible ? (
                <ArrayInput source="arr">
                    <SimpleFormIterator>
                        <TextInput source="id" />
                        <TextInput source="foo" />
                    </SimpleFormIterator>
                </ArrayInput>
            ) : null;
        };

        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="bar">
                    <SimpleForm
                        onSubmit={jest.fn}
                        defaultValues={{
                            arr: [
                                { id: 1, foo: 'bar' },
                                { id: 2, foo: 'baz' },
                            ],
                        }}
                        validate={() => ({
                            arr: [{ foo: 'Must be "baz"' }, {}],
                        })}
                    >
                        <MyArrayInput />
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );

        // change one input to enable the SaveButton (which is disabled when the form is pristine)
        fireEvent.change(
            screen.getAllByLabelText('resources.bar.fields.arr.id')[0],
            {
                target: { value: '42' },
            }
        );
        fireEvent.click(await screen.findByLabelText('ra.action.save'));

        await screen.findByText('Must be "baz"');

        setArrayInputVisible(false);
        await waitFor(() => {
            expect(screen.queryByText('Must be "baz"')).toBeNull();
        });

        // ensure errors are still there after re-mount
        setArrayInputVisible(true);
        await screen.findByText('Must be "baz"');
    });

    it('should allow to have a helperText', () => {
        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="bar">
                    <SimpleForm onSubmit={jest.fn}>
                        <ArrayInput source="foo" helperText="test helper text">
                            <SimpleFormIterator />
                        </ArrayInput>
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );
        expect(screen.queryByText('test helper text')).not.toBeNull();
    });

    it('should not display a root-level array error immediately when mounted in onChange mode', async () => {
        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="books">
                    <SimpleForm mode="onChange" onSubmit={jest.fn()}>
                        <ConditionalArrayInputValidationContent />
                    </SimpleForm>
                </ResourceContextProvider>
            </AdminContext>
        );

        fireEvent.click(screen.getByText('Show array input'));

        await screen.findByLabelText('ra.action.add');
        expect(screen.queryByText('ra.validation.required')).toBeNull();

        fireEvent.click(await screen.findByLabelText('ra.action.add'));
        fireEvent.click(await screen.findByLabelText('ra.action.remove'));

        await screen.findByText('ra.validation.required');

        fireEvent.click(screen.getByText('ra.action.save'));

        await screen.findByText('ra.validation.required');
    });

    // Reproduces the WizardForm scenario where validation is triggered when
    // navigating between steps without the user having interacted with the field.
    it('should only submit the values from the location search that have an input', async () => {
        const create = jest.fn((_resource, params) =>
            Promise.resolve({ data: { ...params.data, id: 2 } })
        );
        render(
            <PrefillFromLocation
                dataProvider={testDataProvider({
                    create,
                    getOne: () => Promise.resolve({ data: { id: 2 } }) as any,
                })}
            />
        );
        await screen.findByDisplayValue('War and Peace');
        await screen.findByDisplayValue('Leo Tolstoy');
        fireEvent.click(screen.getByLabelText('Save'));
        await waitFor(() => {
            expect(create).toHaveBeenCalledWith(
                'books',
                expect.objectContaining({
                    data: {
                        title: 'War and Peace',
                        authors: [{ name: 'Leo Tolstoy' }],
                    },
                })
            );
        });
    });

    describe('with values from the location search on edit', () => {
        const renderPrefillFromLocationOnEdit = () => {
            const update = jest.fn((_resource, params) =>
                Promise.resolve({ data: params.data })
            );
            render(
                <PrefillFromLocationOnEdit
                    dataProvider={testDataProvider({
                        getOne: () =>
                            Promise.resolve({
                                data: {
                                    id: 1,
                                    title: 'War and Peace',
                                    authors: [
                                        {
                                            name: 'Leo Tolstoy',
                                            role: 'head_writer',
                                            country_id: 1,
                                        },
                                        {
                                            name: 'Alexander Pushkin',
                                            role: 'co_writer',
                                            country_id: 2,
                                        },
                                    ],
                                },
                            }) as any,
                        update,
                    })}
                />
            );
            return update;
        };

        it('should restore the values without input of the remaining items after removing an item', async () => {
            const update = renderPrefillFromLocationOnEdit();
            await screen.findByDisplayValue('Fyodor Dostoevsky');
            fireEvent.click(screen.getAllByLabelText('Remove')[0]);
            await waitFor(() => {
                expect(
                    screen.queryByDisplayValue('Fyodor Dostoevsky')
                ).toBeNull();
            });
            fireEvent.click(screen.getByLabelText('Save'));
            await waitFor(() => {
                expect(update).toHaveBeenCalledWith(
                    'books',
                    expect.objectContaining({
                        data: {
                            id: 1,
                            title: 'War and Peace',
                            authors: [
                                {
                                    name: 'Anton Chekhov',
                                    role: 'co_writer',
                                    country_id: 2,
                                },
                            ],
                        },
                    })
                );
            });
        });

        it('should restore the values without input of the items after reordering them', async () => {
            const update = renderPrefillFromLocationOnEdit();
            await screen.findByDisplayValue('Fyodor Dostoevsky');
            fireEvent.click(screen.getAllByLabelText('Move down')[0]);
            await waitFor(() => {
                expect(
                    screen
                        .getAllByLabelText('Name')
                        .map(input => (input as HTMLInputElement).value)
                ).toEqual(['Anton Chekhov', 'Fyodor Dostoevsky']);
            });
            fireEvent.click(screen.getByLabelText('Save'));
            await waitFor(() => {
                expect(update).toHaveBeenCalledWith(
                    'books',
                    expect.objectContaining({
                        data: {
                            id: 1,
                            title: 'War and Peace',
                            authors: [
                                {
                                    name: 'Anton Chekhov',
                                    role: 'co_writer',
                                    country_id: 2,
                                },
                                {
                                    name: 'Fyodor Dostoevsky',
                                    role: 'head_writer',
                                    country_id: 1,
                                },
                            ],
                        },
                    })
                );
            });
        });
    });

    it('should display the error after validation is triggered programmatically without user interaction', async () => {
        render(<TriggerValidation />);

        expect(screen.queryByText('Required')).toBeNull();

        fireEvent.click(await screen.findByText('Validate'));

        await screen.findByText('Required');
    });

    it('should update the form state to dirty, and allow submit, on updating an array input with default value', async () => {
        render(
            <AdminContext dataProvider={testDataProvider()}>
                <ResourceContextProvider value="posts">
                    {/**
                     * RecordContextProvider - required to mimic instantiating a form with default data so that the it reset by
                     * a react admin lifecycle and giving a non dirty form state. This in turn means the submit button is disabled on first render.
                     */}
                    <RecordContextProvider value={{ foo: 'bar' }}>
                        <SimpleForm onSubmit={jest.fn}>
                            <ArrayInput
                                source="arr"
                                defaultValue={[{ id: 'foo' }]}
                            >
                                <SimpleFormIterator>
                                    <TextInput source="id" />
                                </SimpleFormIterator>
                            </ArrayInput>
                        </SimpleForm>
                    </RecordContextProvider>
                </ResourceContextProvider>
            </AdminContext>
        );

        const submitButton = screen
            .getByLabelText('ra.action.save')
            .closest('button');

        await waitFor(() => {
            expect(submitButton?.disabled).toBe(true);
        });

        const firstArrayInput = screen.getByDisplayValue('foo');

        userEvent.type(firstArrayInput, 'bar');

        await waitFor(() => {
            expect(submitButton?.disabled).toBe(false);
        });
    });

    it('should correctly update validation state after removing an item', async () => {
        render(<ScalarWithValidation />);

        await screen.findByDisplayValue('classic');
        fireEvent.click(await screen.findByLabelText('Add'));
        fireEvent.click(await screen.findByText('Save'));
        await screen.findByText('Required');
        fireEvent.click((await screen.findAllByLabelText('Remove'))[0]);
        await waitFor(() => {
            expect(screen.queryByText('Required')).toBeNull();
        });
    });

    describe('used within a form with global validation', () => {
        it('should display an error if the array is required and empty', async () => {
            render(<GlobalValidation />);
            await screen.findByDisplayValue('Leo Tolstoy');
            const RemoveButtons = screen.getAllByLabelText('Remove');
            fireEvent.click(RemoveButtons[1]);
            fireEvent.click(RemoveButtons[0]);
            await waitFor(() => {
                expect(screen.queryAllByLabelText('Remove')).toHaveLength(0);
            });
            await screen.findByText('Required');
            const SaveButton = screen.getByText('Save');
            fireEvent.click(SaveButton);
            await screen.findByText(
                'The form is not valid. Please check for errors'
            );
        });
        it('should display an error if one of the required field is empty', async () => {
            render(<GlobalValidation />);
            await screen.findByDisplayValue('Leo Tolstoy');
            fireEvent.change(screen.queryAllByLabelText('Name *')[0], {
                target: { value: '' },
            });
            const SaveButton = screen.getByText('Save');
            fireEvent.click(SaveButton);
            await screen.findByText('A name is required');
        });
        it('should clear the error right after it has been fixed after submission', async () => {
            render(<GlobalValidation />);
            await screen.findByDisplayValue('Leo Tolstoy');
            fireEvent.change(screen.queryAllByLabelText('Name *')[0], {
                target: { value: '' },
            });
            const SaveButton = screen.getByText('Save');
            fireEvent.click(SaveButton);
            await screen.findByText('A name is required');
            fireEvent.change(screen.queryAllByLabelText('Name *')[0], {
                target: { value: 'Leo Dicaprio' },
            });
            await waitFor(() => {
                expect(screen.queryByText('A name is required')).toBeNull();
            });
        });
        it('should turn form tab in red if the array is required and empty', async () => {
            render(<ValidationInFormTab />);
            userEvent.type(screen.getByLabelText('Title'), 'a');
            await screen.findByDisplayValue('a');
            fireEvent.click(screen.getByText('Save'));
            const formTab = await screen.findByText('Main');
            await screen.findByText('Required');
            await waitFor(() => {
                expect(
                    formTab.classList.contains('RaTabbedForm-errorTabButton')
                ).toBe(true);
            });
            expect(formTab.classList.contains('error')).toBe(true);
        });
    });

    it('should support nested ArrayInput and inputs that set up SourceContexts', async () => {
        render(<NestedInline />);

        await screen.findByDisplayValue('Office Jeans');
        await screen.findByDisplayValue('Jean de bureau');
        await screen.findByDisplayValue('45.99');
        expect(
            await screen.findAllByDisplayValue('For you my love')
        ).toHaveLength(2);
        expect(
            await screen.findAllByDisplayValue('Pour toi mon amour')
        ).toHaveLength(2);
    });

    it('should support fields', async () => {
        render(<WithReferenceField />);
        await screen.findByText('Russia');
        await screen.findByText('Italy');
    });

    it('should correctly set inputs and field labels even nested', async () => {
        render(<NestedInlineNoTranslation />);
        await screen.findByLabelText('resources.orders.fields.customer');
        await screen.findByLabelText('resources.orders.fields.date');
        await screen.findByText('resources.orders.fields.items');
        await screen.findAllByText('resources.orders.fields.items.name');
        await screen.findAllByLabelText('resources.orders.fields.items.price');
    });

    it('should focus the first input of a newly added item', async () => {
        const { rerender } = render(<Focus input="text" />);
        fireEvent.click(await screen.findByLabelText('Add'));
        await waitFor(() => {
            expect(document.activeElement).toBe(
                screen.getAllByLabelText('Name')[2]
            );
        });

        rerender(<Focus input="date" />);
        fireEvent.click(await screen.findByLabelText('Add'));
        await waitFor(() => {
            expect(document.activeElement).toBe(
                screen.getAllByLabelText('Added at')[2]
            );
        });

        rerender(<Focus input="datetime" />);
        fireEvent.click(await screen.findByLabelText('Add'));
        await waitFor(() => {
            expect(document.activeElement).toBe(
                screen.getAllByLabelText('Added at')[2]
            );
        });

        rerender(<Focus input="autocomplete" />);
        fireEvent.click(await screen.findByLabelText('Add'));
        await waitFor(() => {
            expect(document.activeElement).toBe(
                screen.getAllByLabelText('Role')[2]
            );
        });
    });

    describe('should empty the input on form reset', () => {
        it('should remove a filled line twice', async () => {
            render(<Reset />);

            expect(screen.queryAllByRole('listitem')).toHaveLength(0);

            fireEvent.click(await screen.findByRole('button', { name: 'Add' }));
            fireEvent.change(screen.getByLabelText('Name'), {
                target: { value: 'Leo Tolstoy' },
            });
            fireEvent.change(screen.getByLabelText('Role'), {
                target: { value: 'Writer' },
            });

            expect(screen.queryAllByRole('listitem')).toHaveLength(1);
            fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
            await waitFor(() => {
                expect(screen.queryAllByRole('listitem')).toHaveLength(0);
            });

            fireEvent.click(await screen.findByRole('button', { name: 'Add' }));
            fireEvent.change(screen.getByLabelText('Name'), {
                target: { value: 'Leo Tolstoy' },
            });
            fireEvent.change(screen.getByLabelText('Role'), {
                target: { value: 'Writer' },
            });

            expect(screen.queryAllByRole('listitem')).toHaveLength(1);
            fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
            await waitFor(() => {
                expect(screen.queryAllByRole('listitem')).toHaveLength(0);
            });
        });

        it('should remove an empty line twice', async () => {
            render(<Reset />);

            expect(screen.queryAllByRole('listitem')).toHaveLength(0);

            fireEvent.click(await screen.findByRole('button', { name: 'Add' }));

            expect(screen.queryAllByRole('listitem')).toHaveLength(1);
            fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
            await waitFor(() => {
                expect(screen.queryAllByRole('listitem')).toHaveLength(0);
            });

            fireEvent.click(await screen.findByRole('button', { name: 'Add' }));

            expect(screen.queryAllByRole('listitem')).toHaveLength(1);
            fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
            await waitFor(() => {
                expect(screen.queryAllByRole('listitem')).toHaveLength(0);
            });
        });
    });
});
