import expect from 'expect';
import { getInputValues } from './getInputValues';

describe('getInputValues', () => {
    const record = {
        id: 123,
        title: 'War and Peace',
        year: 1869,
        author: { first_name: 'Leo', last_name: 'Tolstoy' },
        tags: [{ name: 'novel', color: 'blue' }],
    };

    it('should remove the record properties that have no input', () => {
        expect(
            getInputValues({ ...record, title: 'Anna Karenina' }, record, [
                'title',
            ])
        ).toEqual({ title: 'Anna Karenina' });
    });

    it('should keep the input values that did not change', () => {
        expect(
            getInputValues({ ...record, title: 'Anna Karenina' }, record, [
                'title',
                'year',
            ])
        ).toEqual({ title: 'Anna Karenina', year: 1869 });
    });

    it('should keep the values that differ from the record even without input', () => {
        expect(
            getInputValues(
                { ...record, year: 1877, language: 'Russian' },
                record,
                ['title']
            )
        ).toEqual({ title: 'War and Peace', year: 1877, language: 'Russian' });
    });

    it('should keep an object as a whole when an input edits one of its properties', () => {
        expect(
            getInputValues(
                {
                    ...record,
                    author: { first_name: 'Lev', last_name: 'Tolstoy' },
                },
                record,
                ['author.first_name']
            )
        ).toEqual({ author: { first_name: 'Lev', last_name: 'Tolstoy' } });
    });

    it('should keep an array as a whole when an input edits one of its items', () => {
        expect(getInputValues(record, record, ['tags', 'tags.0.name'])).toEqual(
            { tags: [{ name: 'novel', color: 'blue' }] }
        );
    });

    it('should not remove anything when the record has no id', () => {
        const defaultRecord = { author: { last_name: 'Tolstoy' } };
        const values = { ...defaultRecord, title: 'War and Peace' };
        expect(getInputValues(values, defaultRecord, ['title'])).toEqual(
            values
        );
        expect(getInputValues(values, undefined, ['title'])).toEqual(values);
    });
});
