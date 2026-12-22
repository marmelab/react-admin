import * as React from 'react';
import { Avatar, Button, IconButton } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { type AuthProvider, useGetIdentity } from 'ra-core';
import { AdminContext } from '../AdminContext';
import { AppBar } from './AppBar';
import { UserMenu, type UserMenuButtonProps } from './UserMenu';

export default { title: 'ra-ui-materialui/layout/UserMenu' };

const authProvider: AuthProvider = {
    login: () => Promise.resolve(),
    logout: () => Promise.resolve(),
    checkAuth: () => Promise.resolve(),
    checkError: () => Promise.resolve(),
    getIdentity: () =>
        Promise.resolve({
            id: 1,
            fullName: 'Jane Doe',
            avatar: 'https://i.pravatar.cc/150?img=47',
        }),
};

const Wrapper = ({ children }: { children: React.ReactElement }) => (
    <AdminContext authProvider={authProvider}>
        <AppBar userMenu={children} />
    </AdminContext>
);

export const Basic = () => (
    <Wrapper>
        <UserMenu />
    </Wrapper>
);

export const Sx = () => (
    <Wrapper>
        <UserMenu sx={{ border: '2px solid', borderRadius: 2 }} />
    </Wrapper>
);

const AvatarButton = (props: UserMenuButtonProps) => {
    const { identity } = useGetIdentity();
    return (
        <IconButton aria-label="Profile" color="inherit" {...props}>
            <Avatar
                src={identity?.avatar}
                alt={identity?.fullName}
                sx={{ width: 24, height: 24 }}
            />
        </IconButton>
    );
};

export const IconOnly = () => (
    <Wrapper>
        <UserMenu button={AvatarButton} />
    </Wrapper>
);

const NameButton = (props: UserMenuButtonProps) => {
    const { identity } = useGetIdentity();
    return (
        <Button color="inherit" {...props}>
            {identity?.fullName}
        </Button>
    );
};

export const NameOnly = () => (
    <Wrapper>
        <UserMenu button={NameButton} />
    </Wrapper>
);

const SettingsButton = (props: UserMenuButtonProps) => (
    <Button color="inherit" startIcon={<SettingsIcon />} {...props}>
        Settings
    </Button>
);

export const CustomLabel = () => (
    <Wrapper>
        <UserMenu button={SettingsButton} />
    </Wrapper>
);
