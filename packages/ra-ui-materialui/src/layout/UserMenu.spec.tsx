import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Basic, CustomLabel, IconOnly, NameOnly } from './UserMenu.stories';

describe('<UserMenu />', () => {
    it('should open the menu when clicking the button', async () => {
        render(<Basic />);
        fireEvent.click(await screen.findByLabelText('ra.auth.user_menu'));
        await screen.findByText('ra.auth.logout');
    });

    it.each([
        ['IconOnly', IconOnly, 'Profile'],
        ['NameOnly', NameOnly, 'Jane Doe'],
        ['CustomLabel', CustomLabel, 'Settings'],
    ])(
        'should open the menu with a custom button (%s)',
        async (_, Story, buttonName) => {
            render(<Story />);
            fireEvent.click(
                await screen.findByRole('button', { name: buttonName })
            );
            await screen.findByText('ra.auth.logout');
        }
    );
});
