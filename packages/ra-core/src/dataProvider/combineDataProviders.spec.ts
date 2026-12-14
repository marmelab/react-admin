import expect from 'expect';
import { testDataProvider } from './testDataProvider';
import { combineDataProviders } from './combineDataProviders';
import { defaultDataProvider } from './defaultDataProvider';

describe('combineDataProviders', () => {
    it('calls the right dataProvider depending on the matcher function', async () => {
        const dataProvider1 = testDataProvider({
            getOne: jest
                .fn()
                .mockResolvedValue({ data: { id: 1, foo: 'bar' } }),
        });
        const dataProvider2 = testDataProvider({
            getOne: jest
                .fn()
                .mockResolvedValue({ data: { id: 1, foo: 'bar' } }),
        });
        const dataProvider = combineDataProviders(resource => {
            switch (resource) {
                case 'posts':
                    return dataProvider1;
                case 'comments':
                    return dataProvider2;
                default:
                    throw new Error('Unknown resource');
            }
        });
        await dataProvider.getOne('comments', { id: 1 });
        expect(dataProvider1.getOne).not.toHaveBeenCalled();
        expect(dataProvider2.getOne).toHaveBeenCalledWith('comments', {
            id: 1,
        });
    });
    it('works with a dataProvider that returns a promise', async () => {
        const dataProvider1 = testDataProvider({
            getOne: jest
                .fn()
                .mockResolvedValue({ data: { id: 1, foo: 'bar' } }),
        });
        const dataProvider2 = testDataProvider({
            getOne: jest
                .fn()
                .mockResolvedValue({ data: { id: 1, foo: 'bar' } }),
        });
        const dataProviderValue = combineDataProviders(resource => {
            switch (resource) {
                case 'posts':
                    return dataProvider1;
                case 'comments':
                    return dataProvider2;
                default:
                    throw new Error('Unknown resource');
            }
        });
        const dataProvider = await dataProviderValue;
        await dataProvider.getOne('comments', { id: 1 });
        expect(dataProvider1.getOne).not.toHaveBeenCalled();
        expect(dataProvider2.getOne).toHaveBeenCalledWith('comments', {
            id: 1,
        });
    });
    it('allows to enable supportAbortSignal on the combined dataProvider', () => {
        const dataProvider = combineDataProviders(() =>
            testDataProvider({ supportAbortSignal: true })
        );
        expect(dataProvider.supportAbortSignal).not.toBe(true);
        dataProvider.supportAbortSignal = true;
        expect(dataProvider.supportAbortSignal).toBe(true);
    });
    it('does not modify the default dataProvider when setting a property', () => {
        const dataProvider1 = combineDataProviders(() => testDataProvider());
        const dataProvider2 = combineDataProviders(() => testDataProvider());
        dataProvider1.supportAbortSignal = true;
        expect(
            (defaultDataProvider as { supportAbortSignal?: boolean })
                .supportAbortSignal
        ).toBeUndefined();
        expect(dataProvider2.supportAbortSignal).not.toBe(true);
    });
});
