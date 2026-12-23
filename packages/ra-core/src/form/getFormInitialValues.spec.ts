import getFormInitialValues from './getFormInitialValues';

describe('getFormInitialValues', () => {
    test('should merge initial values from all sources when all are objects', () => {
        jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
        expect(
            getFormInitialValues(
                {
                    value1: 'value1',
                    value2: 'value2',
                },
                {
                    value2: 'value2record',
                    value3: 'value3',
                }
            )
        ).toEqual({
            value1: 'value1',
            value2: 'value2record',
            value3: 'value3',
        });
    });
    test('should merge initial values from all sources when defaultValue is a function and other sources are objects', () => {
        jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
        expect(
            getFormInitialValues(
                () => ({
                    value1: 'value1',
                    value2: 'value2',
                }),
                {
                    value2: 'value2record',
                    value3: 'value3',
                }
            )
        ).toEqual({
            value1: 'value1',
            value2: 'value2record',
            value3: 'value3',
        });
    });
    test('should not merge the default items of an array with the array of the record', () => {
        expect(
            getFormInitialValues(
                { tags: ['a', 'b', 'c'] },
                { id: 1, tags: ['x'] }
            )
        ).toEqual({ id: 1, tags: ['x'] });
    });
    test('should not restore the default items of an array emptied in the record', () => {
        expect(
            getFormInitialValues({ tags: ['a', 'b'] }, { id: 1, tags: [] })
        ).toEqual({ id: 1, tags: [] });
    });
    test('should not merge the default fields of the items of an array with the items of the record', () => {
        expect(
            getFormInitialValues(
                { items: [{ qty: 1, note: 'default' }] },
                { id: 1, items: [{ qty: 5 }] }
            )
        ).toEqual({ id: 1, items: [{ qty: 5 }] });
    });
    test('should use the default array when the record has no value for it', () => {
        expect(getFormInitialValues({ tags: ['a', 'b'] }, { id: 1 })).toEqual({
            id: 1,
            tags: ['a', 'b'],
        });
    });
    test('should still merge nested objects', () => {
        expect(
            getFormInitialValues(
                { address: { city: 'Paris', zip: '75001' } },
                { id: 1, address: { city: 'Lyon' } }
            )
        ).toEqual({ id: 1, address: { city: 'Lyon', zip: '75001' } });
    });
});
