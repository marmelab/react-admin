import AccountCircle from '@mui/icons-material/AccountCircle';
import {
    Avatar,
    Button,
    IconButton,
    Menu,
    PopoverOrigin,
    SxProps,
    Theme,
    Tooltip,
    useMediaQuery,
} from '@mui/material';
import {
    type ComponentsOverrides,
    styled,
    useThemeProps,
} from '@mui/material/styles';
import {
    useAuthProvider,
    useGetIdentity,
    UserMenuContextProvider,
    useTranslate,
} from 'ra-core';
import * as React from 'react';
import {
    type ComponentType,
    type ReactNode,
    useCallback,
    useMemo,
    useState,
} from 'react';
import { Logout } from '../auth/Logout';

/**
 * The UserMenu component renders a Mui Button that shows a Menu.
 * It accepts children that must be Mui MenuItem components.
 *
 * @example
 * import { Logout, UserMenu, useUserMenu } from 'react-admin';
 * import MenuItem from '@mui/material/MenuItem';
 * import ListItemIcon from '@mui/material/ListItemIcon';
 * import ListItemText from '@mui/material/ListItemText';
 * import SettingsIcon from '@mui/icons-material/Settings';

 * const ConfigurationMenu = React.forwardRef((props, ref) => {
 *     const { onClose } = useUserMenu();
 *     return (
 *         <MenuItem
 *             ref={ref}
 *             {...props}
 *             to="/configuration"
 *             onClick={onClose}
 *         >
 *             <ListItemIcon>
 *                 <SettingsIcon />
 *             </ListItemIcon>
 *             <ListItemText>Configuration</ListItemText>
 *         </MenuItem>
 *     );
 * });
 *
 * export const MyUserMenu = () => (
 *     <UserMenu>
 *         <ConfigurationMenu />
 *         <Logout />
 *     </UserMenu>
 * );
 * @param props
 * @param {ComponentType} props.button A custom button component opening the menu. Receives onClick and aria props.
 * @param {ReactNode} props.children React node/s to be rendered as children of the UserMenu. Must be Mui MenuItem components
 * @param {string} props.className CSS class applied to the MuiAppBar component
 * @param {string} props.label The label of the UserMenu button. Accepts translation keys
 * @param {Element} props.icon The icon of the UserMenu button.
 * @param {SxProps} props.sx Custom styles applied to the root element.
 *
 */
export const UserMenu = (inProps: UserMenuProps) => {
    const props = useThemeProps({
        props: inProps,
        name: PREFIX,
    });
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const authProvider = useAuthProvider();

    const {
        button: ButtonComponent,
        children = authProvider ? <Logout /> : null,
        className,
        label,
        icon,
        sx,
    } = props;

    const handleMenu = (event: React.MouseEvent<HTMLElement>) =>
        setAnchorEl(event.currentTarget);
    const handleClose = useCallback(() => setAnchorEl(null), []);
    const context = useMemo(() => ({ onClose: handleClose }), [handleClose]);
    if (!children) return null;
    const open = Boolean(anchorEl);
    const buttonProps: UserMenuButtonProps = {
        onClick: handleMenu,
        'aria-controls': open ? 'menu-appbar' : undefined,
        'aria-expanded': open ? true : undefined,
        'aria-haspopup': true,
    };

    return (
        <Root className={className} sx={sx}>
            {ButtonComponent ? (
                <ButtonComponent {...buttonProps} />
            ) : (
                <UserMenuButton {...buttonProps} label={label} icon={icon} />
            )}
            <UserMenuContextProvider value={context}>
                <Menu
                    id="menu-appbar"
                    disableScrollLock
                    anchorEl={anchorEl}
                    anchorOrigin={AnchorOrigin}
                    transformOrigin={TransformOrigin}
                    open={open}
                    onClose={handleClose}
                >
                    {children}
                </Menu>
            </UserMenuContextProvider>
        </Root>
    );
};

/**
 * The default button of the UserMenu: the user avatar and full name on large
 * screens, an icon button otherwise.
 */
const UserMenuButton = ({
    label = 'ra.auth.user_menu',
    icon = defaultIcon,
    ...props
}: UserMenuButtonProps & { label?: string; icon?: ReactNode }) => {
    const translate = useTranslate();
    const { isPending, identity } = useGetIdentity();
    const isLargeEnough = useMediaQuery<Theme>(theme =>
        theme.breakpoints.up('sm')
    );

    if (isLargeEnough && !isPending && identity?.fullName) {
        return (
            <Button
                aria-label={label && translate(label, { _: label })}
                className={UserMenuClasses.userButton}
                color="inherit"
                startIcon={
                    identity.avatar ? (
                        <Avatar
                            className={UserMenuClasses.avatar}
                            src={identity.avatar}
                            alt={identity.fullName}
                        />
                    ) : (
                        icon
                    )
                }
                variant="text"
                {...props}
            >
                {identity.fullName}
            </Button>
        );
    }
    return (
        <Tooltip title={label && translate(label, { _: 'Profile' })}>
            <IconButton
                aria-label={label && translate(label, { _: 'Profile' })}
                color="inherit"
                {...props}
            >
                {!isPending && identity?.avatar ? (
                    <Avatar
                        className={UserMenuClasses.avatar}
                        src={identity.avatar}
                        alt={identity.fullName}
                    />
                ) : (
                    icon
                )}
            </IconButton>
        </Tooltip>
    );
};

export interface UserMenuProps {
    button?: ComponentType<UserMenuButtonProps>;
    children?: ReactNode;
    className?: string;
    label?: string;
    icon?: ReactNode;
    sx?: SxProps<Theme>;
}

export interface UserMenuButtonProps {
    onClick: (event: React.MouseEvent<HTMLElement>) => void;
    'aria-controls'?: string;
    'aria-expanded'?: boolean;
    'aria-haspopup': true;
}

const PREFIX = 'RaUserMenu';

export const UserMenuClasses = {
    userButton: `${PREFIX}-userButton`,
    avatar: `${PREFIX}-avatar`,
};

const Root = styled('div', {
    name: PREFIX,
    overridesResolver: (props, styles) => styles.root,
})(({ theme }) => ({
    [`& .${UserMenuClasses.userButton}`]: {
        textTransform: 'none',
        marginInlineStart: theme.spacing(0.5),
    },

    [`& .${UserMenuClasses.avatar}`]: {
        width: theme.spacing(3),
        height: theme.spacing(3),
    },
}));

const defaultIcon = <AccountCircle />;

const AnchorOrigin: PopoverOrigin = {
    vertical: 'bottom',
    horizontal: 'right',
};

const TransformOrigin: PopoverOrigin = {
    vertical: 'top',
    horizontal: 'right',
};

declare module '@mui/material/styles' {
    interface ComponentNameToClassKey {
        RaUserMenu: 'root' | 'userButton' | 'avatar';
    }

    interface ComponentsPropsList {
        RaUserMenu: Partial<UserMenuProps>;
    }

    interface Components {
        RaUserMenu?: {
            defaultProps?: ComponentsPropsList['RaUserMenu'];
            styleOverrides?: ComponentsOverrides<
                Omit<Theme, 'components'>
            >['RaUserMenu'];
        };
    }
}
