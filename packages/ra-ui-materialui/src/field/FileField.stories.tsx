import * as React from 'react';
import { Resource, TestMemoryRouter } from 'ra-core';
import fakeRestDataProvider from 'ra-data-fakerest';
import polyglotI18nProvider from 'ra-i18n-polyglot';
import englishMessages from 'ra-language-english';

import { FileField } from './FileField';
import { AdminContext } from '../AdminContext';
import { AdminUI } from '../AdminUI';
import { EditGuesser } from '../detail';
import { DataTable, DataTableProps, List } from '../list';

export default { title: 'ra-ui-materialui/fields/FileField' };

const dataProvider = fakeRestDataProvider({
    contracts: [
        {
            id: 1,
            customer: 'Acme Corporation',
            contract: {
                url: 'https://example.com/acme-contract.pdf',
                title: 'acme-contract.pdf',
            },
            appendices: [
                {
                    url: 'https://example.com/acme-pricing.pdf',
                    title: 'acme-pricing.pdf',
                },
                {
                    url: 'https://example.com/acme-terms.pdf',
                    title: 'acme-terms.pdf',
                },
            ],
        },
    ],
});

const i18nProvider = polyglotI18nProvider(() => englishMessages, 'en');

export const InDataTable = ({
    rowClick = 'edit',
}: Pick<DataTableProps, 'rowClick'>) => (
    <TestMemoryRouter>
        <AdminContext dataProvider={dataProvider} i18nProvider={i18nProvider}>
            <AdminUI>
                <Resource
                    name="contracts"
                    list={
                        <List>
                            <DataTable rowClick={rowClick}>
                                <DataTable.Col source="customer" />
                                <DataTable.Col source="contract">
                                    <FileField
                                        source="contract.url"
                                        title="contract.title"
                                        target="_blank"
                                    />
                                </DataTable.Col>
                                <DataTable.Col source="appendices">
                                    <FileField
                                        source="appendices"
                                        src="url"
                                        title="title"
                                        target="_blank"
                                    />
                                </DataTable.Col>
                            </DataTable>
                        </List>
                    }
                    edit={EditGuesser}
                />
            </AdminUI>
        </AdminContext>
    </TestMemoryRouter>
);
