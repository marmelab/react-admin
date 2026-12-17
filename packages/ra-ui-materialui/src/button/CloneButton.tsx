import * as React from 'react';
import { memo, ReactNode } from 'react';
import Queue from '@mui/icons-material/Queue';
import { stringify } from '@marmelab/query-string';
import {
    useResourceContext,
    useRecordContext,
    useCreatePath,
    LinkBase,
} from 'ra-core';
import {
    ComponentsOverrides,
    styled,
    useThemeProps,
} from '@mui/material/styles';

import { Button, ButtonProps } from './Button';

export const CloneButton = React.forwardRef(function CloneButton(
    inProps: CloneButtonProps,
    ref: React.ForwardedRef<HTMLAnchorElement>
) {
    const props = useThemeProps({
        props: inProps,
        name: PREFIX,
    });

    const {
        label = 'ra.action.clone',
        scrollToTop = true,
        icon = defaultIcon,
        ...rest
    } = props;
    const resource = useResourceContext(props);
    const record = useRecordContext(props);
    const createPath = useCreatePath();
    const pathname = createPath({ resource, type: 'create' });
    return (
        <StyledButton
            component={LinkBase}
            ref={ref}
            to={
                record
                    ? {
                          pathname,
                          search: stringify({
                              source: JSON.stringify(omitId(record)),
                          }),
                      }
                    : pathname
            }
            state={{
                _scrollToTop: scrollToTop,
                // values from the location search are only submitted for the fields that have an input
                record: record ? omitId(record) : undefined,
            }}
            label={label}
            onClick={stopPropagation}
            {...sanitizeRestProps(rest)}
        >
            {icon}
        </StyledButton>
    );
});

const defaultIcon = <Queue />;

// useful to prevent click bubbling in a datagrid with rowClick
const stopPropagation = e => e.stopPropagation();

const omitId = ({ id, ...rest }: any) => rest;

const sanitizeRestProps = ({
    resource,
    record,
    ...rest
}: Omit<CloneButtonProps, 'label' | 'scrollToTop' | 'icon'>) => rest;

interface Props {
    resource?: string;
    record?: any;
    icon?: ReactNode;
    scrollToTop?: boolean;
}

export type CloneButtonProps = Props & Omit<ButtonProps<typeof LinkBase>, 'to'>;

export default memo(CloneButton);

const PREFIX = 'RaCloneButton';

const StyledButton = styled(Button, {
    name: PREFIX,
    overridesResolver: (props, styles) => styles.root,
})({});

declare module '@mui/material/styles' {
    interface ComponentNameToClassKey {
        [PREFIX]: 'root';
    }

    interface ComponentsPropsList {
        [PREFIX]: Partial<CloneButtonProps>;
    }

    interface Components {
        [PREFIX]?: {
            defaultProps?: ComponentsPropsList[typeof PREFIX];
            styleOverrides?: ComponentsOverrides<
                Omit<Theme, 'components'>
            >[typeof PREFIX];
        };
    }
}
