import isEqual from 'lodash/isEqual.js';

/**
 * Remove from the form values the record properties that the form doesn't edit
 *
 * Keeps the values of the inputs, and the values that differ from the record
 * (e.g. form default values, or values changed with setValue()).
 * Works on top-level properties: a property is kept as a whole as soon as an input edits a part of it.
 * Only applies to existing records, i.e. records with an id.
 *
 * @example
 * // in a form with a single input for the title
 * getInputValues(
 *     { id: 123, title: 'Hello, world', views: 10 },
 *     { id: 123, title: 'Hello', views: 10 },
 *     ['title']
 * ) // { title: 'Hello, world' }
 */
export const getInputValues = (
    values: any,
    record: any,
    inputNames: string[]
): any => {
    if (record?.id == null) {
        return values;
    }
    const inputKeys = new Set(inputNames.map(name => name.split('.')[0]));
    const inputValues = {};
    Object.keys(values).forEach(key => {
        if (inputKeys.has(key) || !isEqual(values[key], record[key])) {
            inputValues[key] = values[key];
        }
    });
    return inputValues;
};
