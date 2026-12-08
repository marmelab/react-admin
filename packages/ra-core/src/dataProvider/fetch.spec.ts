import expect from 'expect';
import {
    createHeadersFromOptions,
    queryParameters,
    flattenObject,
} from './fetch';

describe('queryParameters', () => {
    it('should generate a query parameter', () => {
        const data = { foo: 'bar' };
        expect(queryParameters(data)).toEqual('foo=bar');
    });

    it('should generate multiple query parameters', () => {
        const data = { foo: 'fooval', bar: 'barval' };
        const actual = queryParameters(data);
        expect(['foo=fooval&bar=barval', 'bar=barval&foo=fooval']).toContain(
            actual
        );
    });

    it('should generate multiple query parameters with a same name', () => {
        const data = { foo: ['bar', 'baz'] };
        expect(queryParameters(data)).toEqual('foo=bar&foo=baz');
    });

    it('should generate an encoded query parameter', () => {
        const data = ['foo=bar', 'foo?bar&baz'];
        expect(queryParameters({ [data[0]]: data[1] })).toEqual(
            data.map(encodeURIComponent).join('=')
        );
    });
});

describe('flattenObject', () => {
    it('should return null with null', () => {
        expect(flattenObject(null)).toBeNull();
    });

    it('should return itself with a string', () => {
        expect(flattenObject('foo')).toEqual('foo');
    });

    it('should return itself with an array', () => {
        expect(flattenObject(['foo'])).toEqual(['foo']);
    });

    it('should return a same object with an empty object', () => {
        expect(flattenObject({})).toEqual({});
    });

    it('should return a same object with a non-nested object', () => {
        const value = { foo: 'fooval', bar: 'barval' };
        expect(flattenObject(value)).toEqual(value);
    });

    it('should return a same object with a nested object', () => {
        const input = { foo: 'foo', bar: { baz: 'barbaz' } };
        const expected = { foo: 'foo', 'bar.baz': 'barbaz' };
        expect(flattenObject(input)).toEqual(expected);
    });
});

describe('createHeadersFromOptions', () => {
    it('should add a Content-Type header for POST requests if there is a body', () => {
        const optionsWithBody = {
            method: 'POST',
            body: JSON.stringify(null),
        };

        const headers = createHeadersFromOptions(optionsWithBody);
        expect(headers.get('Content-Type')).toStrictEqual('application/json');
    });

    it('should not add a Content-Type header for POST requests with no body', () => {
        const optionsWithoutBody = {
            method: 'POST',
        };

        const headersWithoutBody = createHeadersFromOptions(optionsWithoutBody);
        expect(headersWithoutBody.get('Content-Type')).toBeNull();
    });

    it('should not add a Content-Type header for GET requests', () => {
        const optionsWithoutMethod = {};
        const optionsWithMethod = {
            method: 'GET',
        };

        const headersWithMethod = createHeadersFromOptions(optionsWithMethod);
        expect(headersWithMethod.get('Content-Type')).toBeNull();

        const headersWithoutMethod =
            createHeadersFromOptions(optionsWithoutMethod);
        expect(headersWithoutMethod.get('Content-Type')).toBeNull();
    });

    it('should not add a Content-Type header for DELETE requests with no body', () => {
        const optionsWithDelete = {
            method: 'DELETE',
        };

        const headersWithDelete = createHeadersFromOptions(optionsWithDelete);
        expect(headersWithDelete.get('Content-Type')).toBeNull();
        const optionsWithDeleteAndBody = {
            method: 'DELETE',
            body: JSON.stringify(null),
        };

        const headersWithDeleteAndBody = createHeadersFromOptions(
            optionsWithDeleteAndBody
        );
        expect(headersWithDeleteAndBody.get('Content-Type')).toStrictEqual(
            'application/json'
        );
    });

    it.each([
        ['FormData', () => new FormData()],
        [
            'URLSearchParams',
            () => new URLSearchParams({ grant_type: 'password' }),
        ],
        ['Blob', () => new Blob(['a,b'], { type: 'text/csv' })],
        ['File', () => new File(['a,b'], 'data.csv', { type: 'text/csv' })],
    ])(
        'should not add a Content-Type header for a %s body, as fetch sets it',
        (_, createBody) => {
            const headers = createHeadersFromOptions({
                method: 'POST',
                body: createBody(),
            });
            expect(headers.get('Content-Type')).toBeNull();
        }
    );

    it('should not add a Content-Type header if there already is a Content-Type header', () => {
        const optionsWithContentType = {
            headers: new Headers({
                'Content-Type': 'not undefined',
            }) as Headers,
            method: 'POST',
            body: 'not undefined either',
        };

        const headersWithContentType = createHeadersFromOptions(
            optionsWithContentType
        );
        expect(headersWithContentType.get('Content-Type')).toStrictEqual(
            'not undefined'
        );
    });

    it('should accept headers as a Headers object', () => {
        const headers = new Headers();
        headers.append('X-Custom-Header', 'foo');
        const headersFromObject = createHeadersFromOptions({
            headers,
            method: 'POST',
            body: JSON.stringify(null),
        });
        expect(headersFromObject.get('X-Custom-Header')).toStrictEqual('foo');
        expect(headersFromObject.get('Content-Type')).toStrictEqual(
            'application/json'
        );
    });

    it('should accept headers as a plain object', () => {
        const headersFromObject = createHeadersFromOptions({
            headers: { 'X-Custom-Header': 'foo' },
            method: 'POST',
            body: JSON.stringify(null),
        });
        expect(headersFromObject.get('X-Custom-Header')).toStrictEqual('foo');
        expect(headersFromObject.get('Content-Type')).toStrictEqual(
            'application/json'
        );
    });

    it('should accept headers as an array of pairs', () => {
        const headersFromPairs = createHeadersFromOptions({
            headers: [['X-Custom-Header', 'bar']],
            user: { authenticated: true, token: 'Bearer token' },
        });
        expect(headersFromPairs.get('X-Custom-Header')).toStrictEqual('bar');
        expect(headersFromPairs.get('Authorization')).toStrictEqual(
            'Bearer token'
        );
    });

    it('should not modify the headers passed in the options', () => {
        const headers = new Headers({ Accept: 'application/json' });
        createHeadersFromOptions({
            headers,
            method: 'POST',
            body: JSON.stringify(null),
            user: { authenticated: true, token: 'Bearer token' },
        });
        expect(headers.get('Content-Type')).toBeNull();
        expect(headers.get('Authorization')).toBeNull();
    });
});
