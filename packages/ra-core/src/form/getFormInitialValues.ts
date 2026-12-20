import cloneDeep from 'lodash/cloneDeep.js';
import mergeWith from 'lodash/mergeWith.js';
import { RaRecord } from '../types';

export default function getFormInitialValues(
    defaultValues: DefaultValue,
    record?: Partial<RaRecord>
) {
    const finalInitialValues = mergeWith(
        {},
        getValues(defaultValues, record),
        record,
        // The record value replaces a default array instead of being merged
        // with it item by item, which would keep the extra default items
        (_, recordValue) =>
            Array.isArray(recordValue) ? cloneDeep(recordValue) : undefined
    );
    return finalInitialValues;
}

function getValues(values, record) {
    if (typeof values === 'object') {
        return values;
    }

    if (typeof values === 'function') {
        return values(record);
    }

    return {};
}

interface DefaultValueObject {
    [key: string]: any;
}
type DefaultValueFunction = (record: RaRecord) => DefaultValueObject;
type DefaultValue = DefaultValueObject | DefaultValueFunction;
