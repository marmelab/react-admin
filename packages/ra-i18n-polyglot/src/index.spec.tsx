import * as React from 'react';
import { render, waitFor } from '@testing-library/react';
import { TranslateComponent, TranslateWithReactElement } from './index.stories';
import polyglotI18nProvider from '.';

describe('polyglot i18nProvider', () => {
    test('should be compatible with the <Translate> component', async () => {
        const { container } = render(<TranslateComponent />);
        await waitFor(() => {
            expect(container.innerHTML).toEqual(
                'My Translated Key<br>Dashboard<br>Hello, world!<br>2 beers'
            );
        });
    });

    test('should support React elements in <Translate> options', async () => {
        const { container } = render(<TranslateWithReactElement />);
        await waitFor(() => {
            expect(container.innerHTML).toEqual(
                'Hello, <strong>John</strong>! Welcome to <em>react-admin</em>.'
            );
        });
    });

    test('should keep the polyglot options passed as third argument after a locale change', async () => {
        const messages: any = {
            en: { hello: 'Hello, {{name}}' },
            fr: { hello: 'Bonjour, {{name}}' },
        };
        const i18nProvider = polyglotI18nProvider(
            locale => messages[locale],
            'en',
            { interpolation: { prefix: '{{', suffix: '}}' } }
        );
        expect(i18nProvider.translate('hello', { name: 'John' })).toEqual(
            'Hello, John'
        );
        await i18nProvider.changeLocale('fr');
        expect(i18nProvider.translate('hello', { name: 'John' })).toEqual(
            'Bonjour, John'
        );
    });
});
