import * as React from 'react';
import { FunctionComponent } from 'react';
import inferElementFromValues from './inferElementFromValues';
import InferredElement from './InferredElement';

interface Props {
    source: string;
    reference?: string;
}
describe('inferElementFromValues', () => {
    const Good: FunctionComponent<Props> = () => <span />;
    const Bad: FunctionComponent<Props> = () => <span />;
    const Dummy: FunctionComponent<{ [key: string]: any }> = () => <span />;

    it('should return an InferredElement', () => {
        const types = {
            string: { component: Good },
        };
        expect(inferElementFromValues('id', ['foo'], types)).toBeInstanceOf(
            InferredElement
        );
    });
    it('should fall back to the nearest type if type is absent', () => {
        const types = {
            string: { component: Good },
        };
        expect(
            inferElementFromValues('id', ['foo'], types).getElement()
        ).toEqual(<Good source="id" />);
    });
    it('should return an id field for field named id', () => {
        const types = {
            id: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues('id', ['foo', 'bar'], types).getElement()
        ).toEqual(<Good source="id" />);
    });
    it('should return a reference field for field named *_id', () => {
        const types = {
            reference: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues('foo_id', ['foo', 'bar'], types).getElement()
        ).toEqual(<Good source="foo_id" reference="foos" />);
    });
    it('should return a reference field for field named *Id', () => {
        const types = {
            reference: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues('fooId', ['foo', 'bar'], types).getElement()
        ).toEqual(<Good source="fooId" reference="foos" />);
    });
    it.each([
        ['admin/user_id', 'admin/users'],
        ['author.userId', 'author.users'],
    ])(
        'should keep the path of the field name %s in the reference',
        (fieldName, reference) => {
            const types = {
                reference: { component: Good },
                string: { component: Bad },
            };
            expect(
                inferElementFromValues(
                    fieldName,
                    ['foo', 'bar'],
                    types
                ).getElement()
            ).toEqual(<Good source={fieldName} reference={reference} />);
        }
    );
    it.each([
        '../users_id',
        'a/../../userId',
        'users?role=admin&_ids',
        'users#_id',
        '%2e%2e/userIds',
        '..\\users_id',
        '.\t./users_id',
        '/evil.example/tag_id',
    ])('should not turn the field name %s into a resource name', fieldName => {
        const types = {
            reference: { component: Bad },
            referenceArray: { component: Bad },
            string: { component: Good },
        };
        expect(
            inferElementFromValues(
                fieldName,
                ['foo', 'bar'],
                types
            ).getElement()
        ).toEqual(<Good source={fieldName} />);
    });
    it('should return a reference array field for field named *_ids', () => {
        const types = {
            referenceArray: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo_ids',
                ['foo', 'bar'],
                types
            ).getElement()
        ).toEqual(<Good source="foo_ids" reference="foos" />);
    });
    it('should return a reference array field for field named *Ids', () => {
        const types = {
            referenceArray: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues('fooIds', ['foo', 'bar'], types).getElement()
        ).toEqual(<Good source="fooIds" reference="foos" />);
    });
    it('should return a string field for no values', () => {
        const types = {
            string: { component: Good },
            number: { component: Bad },
        };
        expect(inferElementFromValues('foo', [], types).getElement()).toEqual(
            <Good source="foo" />
        );
    });
    it('should return an array field for array of object values', () => {
        const types = {
            array: { component: Good },
            string: { component: Bad },
            number: { component: Dummy },
        };
        expect(
            inferElementFromValues(
                'foo',
                [
                    [{ bar: 1 }, { bar: 2 }],
                    [{ bar: 3 }, { bar: 4 }],
                ],
                types
            ).getElement()
        ).toEqual(<Good source="foo">{[<Dummy key="0" source="bar" />]}</Good>);
    });
    it('should return a string field for array of non-object values', () => {
        const types = {
            array: { component: Bad },
            string: { component: Good },
        };
        expect(
            inferElementFromValues(
                'foo',
                [
                    [1, 2],
                    [3, 4],
                ],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a boolean field for boolean values', () => {
        const types = {
            boolean: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                [true, false, true],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a date field for date values', () => {
        const types = {
            date: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                [new Date('2018-10-01'), new Date('2018-12-03')],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return an email field for email name', () => {
        const types = {
            email: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues('email', ['whatever'], types).getElement()
        ).toEqual(<Good source="email" />);
    });
    it.skip('should return an email field for email string values', () => {
        const types = {
            email: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                ['me@example.com', 'you@foo.co.uk'],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a url field for url name', () => {
        const types = {
            url: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'url',
                ['whatever', 'whatever'],
                types
            ).getElement()
        ).toEqual(<Good source="url" />);
    });
    it.skip('should return a url field for url string values', () => {
        const types = {
            url: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                ['http://foo.com/bar', 'https://www.foo.com/index.html#foo'],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a date field for date string values', () => {
        const types = {
            date: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                ['2018-10-01', '2018-12-03'],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a rich text field for HTML values', () => {
        const types = {
            richText: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                ['This is <h1>Good</h1>', '<body><h1>hello</h1>World</body>'],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a string field for string values', () => {
        const types = {
            string: { component: Good },
            richText: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                ['This is Good', 'hello, World!'],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should return a number field for number values', () => {
        const types = {
            number: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                [12, 1e23, 653.56],
                types
            ).getElement()
        ).toEqual(<Good source="foo" />);
    });
    it('should not return a date field for values that are all zero or empty', () => {
        const types = {
            date: { component: Bad },
            number: { component: Good },
            string: { component: Dummy },
        };
        expect(
            inferElementFromValues('foo', [0, 0], types).getElement()
        ).toEqual(<Good source="foo" />);
        expect(
            inferElementFromValues('foo', ['', ''], types).getElement()
        ).toEqual(<Dummy source="foo" />);
    });
    it('should return a typed field for object values', () => {
        const types = {
            number: { component: Good },
            string: { component: Bad },
        };
        expect(
            inferElementFromValues(
                'foo',
                [
                    { bar: 1, baz: 2 },
                    { bar: 3, baz: 4 },
                ],
                types
            ).getElement()
        ).toEqual(<Good source="foo.bar" />);
    });
});
