import { asyncDebounce } from './asyncDebounce';

describe('asyncDebounce', () => {
    it('should return a debounced function that returns a promise resolving once the delay is passed', async () => {
        const func = jest.fn(value => Promise.resolve(value));
        const debounced = asyncDebounce(func, 100);

        const promise1 = debounced('not expected');
        const promise2 = debounced('not expected');
        const promise3 = debounced('expected');

        expect(func).not.toHaveBeenCalled();

        await new Promise(resolve => setTimeout(resolve, 110));

        expect(func).toHaveBeenCalledTimes(1);
        expect(func).not.toHaveBeenCalledWith('not expected');
        expect(func).toHaveBeenCalledWith('expected');
        expect(promise1).resolves.toBe('expected');
        expect(promise2).resolves.toBe('expected');
        expect(promise3).resolves.toBe('expected');
    });

    it('should return a debounced function that allow multiple calls after the delay', async () => {
        const func = jest.fn(value => Promise.resolve(value));
        const debounced = asyncDebounce(func, 100);

        const promise1 = debounced('not expected');
        const promise2 = debounced('not expected');
        const promise3 = debounced('expected');

        expect(func).not.toHaveBeenCalled();
        await new Promise(resolve => setTimeout(resolve, 110));
        const promise4 = debounced('not expected new');
        const promise5 = debounced('not expected new');
        const promise6 = debounced('expected new');

        await new Promise(resolve => setTimeout(resolve, 110));

        expect(func).toHaveBeenCalledTimes(2);
        expect(func).not.toHaveBeenCalledWith('not expected');
        expect(func).toHaveBeenCalledWith('expected');
        expect(promise1).resolves.toBe('expected');
        expect(promise2).resolves.toBe('expected');
        expect(promise3).resolves.toBe('expected');
        expect(promise4).resolves.toBe('expected new');
        expect(promise5).resolves.toBe('expected new');
        expect(promise6).resolves.toBe('expected new');
    });

    describe('with overlapping invocations', () => {
        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        it('should not resolve a call made while a previous invocation is pending with the previous result', async () => {
            const resolvers: Array<(value: string) => void> = [];
            const func = jest.fn(
                (_value: string) =>
                    new Promise<string>(resolve => {
                        resolvers.push(resolve);
                    })
            );
            const debounced = asyncDebounce(func, 50);

            const promise1 = debounced('first');
            await jest.advanceTimersByTimeAsync(60);
            expect(func).toHaveBeenCalledTimes(1);
            expect(func).toHaveBeenLastCalledWith('first');

            const promise2 = debounced('second');
            resolvers[0]('result-first');
            await expect(promise1).resolves.toBe('result-first');

            await jest.advanceTimersByTimeAsync(60);
            expect(func).toHaveBeenCalledTimes(2);
            expect(func).toHaveBeenLastCalledWith('second');

            resolvers[1]('result-second');
            await expect(promise2).resolves.toBe('result-second');
        });

        it('should not reject a call made while a previous invocation is pending with the previous error', async () => {
            const settled: Array<{
                resolve: (value: string) => void;
                reject: (reason?: any) => void;
            }> = [];
            const func = jest.fn(
                (_value: string) =>
                    new Promise<string>((resolve, reject) => {
                        settled.push({ resolve, reject });
                    })
            );
            const debounced = asyncDebounce(func, 50);

            const promise1 = debounced('first');
            await jest.advanceTimersByTimeAsync(60);
            expect(func).toHaveBeenCalledTimes(1);

            const promise2 = debounced('second');
            settled[0].reject(new Error('first failed'));
            await expect(promise1).rejects.toThrow('first failed');

            await jest.advanceTimersByTimeAsync(60);
            expect(func).toHaveBeenCalledTimes(2);

            settled[1].resolve('result-second');
            await expect(promise2).resolves.toBe('result-second');
        });
    });
});
