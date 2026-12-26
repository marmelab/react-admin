import { FieldValues, Resolver } from 'react-hook-form';

/**
 * Convert a simple validation function that returns an object matching the form shape with errors
 * to a validation resolver compatible with react-hook-form.
 *
 * @example
 * const validate = (values: { username: string }) => {
 *     if (values.username == null || values.username.trim() === '') {
 *         return { username: 'Required' };
 *     }
 * };
 *
 * const validationResolver = getSimpleValidationResolver(validate);
 *
 * const UserForm = () => (
 *     <Form
 *         defaultValues={{ username: 'John' }}
 *         validationResolver={validationResolver}
 *     >
 *         <TextField source="username" />
 *     </Form>
 * );
 */
export const getSimpleValidationResolver =
    <TFieldValues extends FieldValues = FieldValues>(
        validate: ValidateForm<TFieldValues>
    ): Resolver<TFieldValues> =>
    async (data: TFieldValues) => {
        const errors = await validate(data);

        // If there are no errors, early return the form values
        if (!errors || isEmptyObject(errors)) {
            return { values: data, errors: {} };
        }

        // Else, we return an error object shaped like errors but having for each leaf
        // `type: 'manual'` and a `message` prop like react-hook-form expects it
        const transformedErrors = transformErrorFields(errors);

        // Sometimes we still need to transform the error object to realize there are actually
        // no errors in it.
        //   e.g. with an ArrayInput we can get something like: `{backlinks: [{}, {}]}`
        // If, after transformation, there are no errors, we return the form values
        if (!transformedErrors || isEmptyObject(transformedErrors)) {
            return { values: data, errors: {} };
        }

        // Else return the errors and no values
        return {
            values: {},
            errors: transformedErrors,
        };
    };

const transformErrorFields = (error: object) => {
    return Object.keys(error).reduce((acc, field) => {
        const transformedError = transformError(error[field]);
        return isEmptyObject(transformedError)
            ? acc
            : { ...acc, [field]: transformedError };
    }, {} as FieldValues);
};

const transformError = (error: any) => {
    if (isEmptyObject(error)) {
        return undefined;
    }

    // Handle arrays
    if (Array.isArray(error)) {
        const transformedArrayErrors = error.map(transformError);
        return transformedArrayErrors.every(isEmptyObject)
            ? undefined
            : transformedArrayErrors;
    }

    // Handle objects
    if (typeof error === 'object' && !isRaTranslationObj(error)) {
        return transformErrorFields(error);
    }

    // Handle leaf (either primary type or RaTranslationObj)
    return addTypeAndMessage(error);
};

const addTypeAndMessage = (error: object) => ({
    type: 'manual',
    message: isRaTranslationObj(error) ? error : { message: error },
});

const isRaTranslationObj = (obj: object) =>
    Object.keys(obj).includes('message') && Object.keys(obj).includes('args');

const isEmptyObject = (obj: object) =>
    obj == null || Object.getOwnPropertyNames(obj).length === 0;

export type ValidateForm<TFieldValues extends FieldValues = FieldValues> = (
    data: TFieldValues
) =>
    | Partial<Record<keyof TFieldValues, any>>
    | undefined
    | Promise<Partial<Record<keyof TFieldValues, any>> | undefined>;
