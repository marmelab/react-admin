import { isMatch, isValid, parseISO } from 'date-fns';

// Some assertions accept empty values (e.g. '' or 0), but these say nothing about
// the type on their own, so at least one of the values must not be empty.
const everyIncludingNonEmpty = (
    values: any[],
    assertion: (value: any) => boolean
) => values.some(Boolean) && values.every(assertion);

export const isNumeric = (value: any) =>
    !isNaN(parseFloat(value)) && isFinite(value);
export const valuesAreNumeric = (values: any[]) => values.every(isNumeric);

export const isInteger = (value: any) =>
    Number.isInteger(value) || !isNaN(parseInt(value));
export const valuesAreInteger = (values: any[]) => values.every(isInteger);

export const isBoolean = (value: any) => typeof value === 'boolean';
export const valuesAreBoolean = (values: any[]) => values.every(isBoolean);

export const isBooleanString = (value: any) =>
    ['true', 'false'].includes(value.toString().toLowerCase());
export const valuesAreBooleanString = (values: any[]) =>
    values.every(isBooleanString);

// Field names come from the records: reject those that would make the guessed
// resource name leave its path in API URLs (URL parsers turn \ into /, drop tabs
// and newlines, and decode %2e as a dot). A leading / would turn
// `${apiUrl}/${resource}` into a protocol-relative URL when apiUrl is empty.
const pathEscapingCharacters = /[?#%\\\t\n\r]/;
export const isResourceName = (name: string) =>
    !pathEscapingCharacters.test(name) &&
    !name.startsWith('/') &&
    !name.split('/').includes('..');

export const isString = (value: any) => typeof value === 'string';
export const valuesAreString = (values: any[]) => values.every(isString);

const HtmlRegexp = /<([A-Z][A-Z0-9]*)\b[^>]*>(.*?)<\/\1>/i;
export const isHtml = (value: any) => !value || HtmlRegexp.test(value);
export const valuesAreHtml = (values: any[]) =>
    everyIncludingNonEmpty(values, isHtml);

const UrlRegexp = /http(s*):\/\/.*/i;
export const isUrl = (value: any): value is string =>
    !value || UrlRegexp.test(value);
export const valuesAreUrl = (values: any[]) =>
    everyIncludingNonEmpty(values, isUrl);

const ImageUrlRegexp =
    /^http(s*):\/\/.*\.(jpeg|jpg|jfif|pjpeg|pjp|png|svg|gif|webp|apng|bmp|ico|cur|tif|tiff)/i;
export const isImageUrl = (value: any): value is string =>
    !value || ImageUrlRegexp.test(value);
export const valuesAreImageUrl = (values: any[]) =>
    everyIncludingNonEmpty(values, isImageUrl);

// This is a very simple regex to find emails
// It is NOT meant to validate emails as the spec is way more complicated but is
// enough for our inference needs
const EmailRegexp = /@{1}/;
export const isEmail = (value: any): value is string =>
    !value || EmailRegexp.test(value);
export const valuesAreEmail = (values: any[]) =>
    everyIncludingNonEmpty(values, isEmail);

export const isArray = (value: any): value is Array<any> =>
    Array.isArray(value);
export const valuesAreArray = (values: any[]): values is Array<any>[] =>
    values.every(isArray);

export const isDate = (value: any): value is Date =>
    !value || value instanceof Date;
export const valuesAreDate = (values: any[]): values is Date[] =>
    everyIncludingNonEmpty(values, isDate);

export const isDateString = (value: any): value is string =>
    !value ||
    (typeof value === 'string' &&
        (isMatch(value, 'MM/dd/yyyy') ||
            isMatch(value, 'MM/dd/yy') ||
            isValid(parseISO(value))));

export const valuesAreDateString = (values: any[]): values is string[] =>
    everyIncludingNonEmpty(values, isDateString);

export const isObject = (value: any): value is object =>
    Object.prototype.toString.call(value) === '[object Object]';
export const valuesAreObject = (values: any[]): values is Array<object> =>
    values.every(isObject);
