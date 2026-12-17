import * as React from 'react';
import {
    Chip,
    type ComponentsOverrides,
    Stack,
    type StackProps,
    styled,
    useThemeProps,
} from '@mui/material';
import {
    sanitizeListRestProps,
    useListContextWithProps,
    useResourceContext,
    type RaRecord,
    RecordRepresentation,
    useCreatePath,
    RecordContextProvider,
    useCanAccess,
} from 'ra-core';

import { LinearProgress } from '../layout/LinearProgress';
import { Link } from '../Link';

/**
 * Iterator component to be used to display a list of entities, using a single field
 *
 * @example Display all the orders by the current customer as a list of chips
 * <ReferenceManyField reference="orders" target="customer_id">
 *     <SingleFieldList />
 * </ReferenceManyField>

 * @example Choose the field to be used as text label
 * <ReferenceManyField reference="orders" target="customer_id">
 *     <SingleFieldList>
 *         <ChipField source="reference" />
 *     </SingleFieldList>
 * </ReferenceManyField>
 *
 * @example Customize the link type
 * // By default, it includes a link to the <Edit> page of the related record
 * // (`/orders/:id` in the previous example).
 * // Set the linkType prop to "show" to link to the <Show> page instead.
 * <ReferenceManyField reference="books" target="author_id">
 *     <SingleFieldList linkType="show">
 *         <ChipField source="title" />
 *     </SingleFieldList>
 * </ReferenceManyField>
 *
 * @example Disable the link
 * // You can also prevent `<SingleFieldList>` from adding link to children by
 * // setting `linkType` to false.
 * <ReferenceManyField reference="books" target="author_id">
 *     <SingleFieldList linkType={false}>
 *         <ChipField source="title" />
 *     </SingleFieldList>
 * </ReferenceManyField>
 */
export const SingleFieldList = <RecordType extends RaRecord = any>(
    inProps: SingleFieldListProps<RecordType>
) => {
    const props = useThemeProps({
        props: inProps,
        name: PREFIX,
    });
    const {
        className,
        children,
        empty,
        linkType,
        gap = 1,
        direction = 'row',
        ...rest
    } = props;
    const { data, total, isPending } = useListContextWithProps(props);
    const resource = useResourceContext(props);
    const createPath = useCreatePath();

    if (isPending === true) {
        return <LinearProgress />;
    }

    if (data == null || data.length === 0 || total === 0) {
        return empty ?? null;
    }

    return (
        <Root
            gap={gap}
            direction={direction}
            className={className}
            {...sanitizeListRestProps(rest)}
        >
            {data.map((record, rowIndex) => (
                <RecordContextProvider
                    value={record}
                    key={record.id ?? `row${rowIndex}`}
                >
                    {linkType == null ? (
                        <SingleFieldListEditItem
                            record={record}
                            resource={resource}
                        >
                            {children}
                        </SingleFieldListEditItem>
                    ) : (
                        <SingleFieldListItem
                            path={
                                linkType &&
                                createPath({
                                    resource,
                                    type: linkType,
                                    id: record.id,
                                })
                            }
                        >
                            {children}
                        </SingleFieldListItem>
                    )}
                </RecordContextProvider>
            ))}
        </Root>
    );
};

const SingleFieldListEditItem = ({
    children,
    record,
    resource,
}: {
    children?: React.ReactNode;
    record: RaRecord;
    resource?: string;
}) => {
    const createPath = useCreatePath();
    const { canAccess } = useCanAccess({ action: 'edit', resource, record });
    return (
        <SingleFieldListItem
            path={
                canAccess &&
                createPath({ resource, type: 'edit', id: record.id })
            }
        >
            {children}
        </SingleFieldListItem>
    );
};

const SingleFieldListItem = ({
    children,
    path,
}: {
    children?: React.ReactNode;
    path?: string | false;
}) =>
    path ? (
        <Link
            className={SingleFieldListClasses.link}
            to={path}
            onClick={stopPropagation}
        >
            {children || <DefaultChildComponent clickable />}
        </Link>
    ) : (
        <>{children || <DefaultChildComponent />}</>
    );

export interface SingleFieldListProps<RecordType extends RaRecord = any>
    extends StackProps {
    className?: string;
    empty?: React.ReactNode;
    linkType?: string | false;
    children?: React.ReactNode;
    // can be injected when using the component without context
    data?: RecordType[];
    total?: number;
    loaded?: boolean;
}

const PREFIX = 'RaSingleFieldList';

export const SingleFieldListClasses = {
    link: `${PREFIX}-link`,
};

const Root = styled(Stack, {
    name: PREFIX,
    overridesResolver: (props, styles) => styles.root,
})(({ theme }) => ({
    flexWrap: 'wrap',
    [`& .${SingleFieldListClasses.link}`]: {
        textDecoration: 'none',
        '& > *': {
            color: (theme.vars || theme).palette.primary.main,
        },
    },
}));

// useful to prevent click bubbling in a datagrid with rowClick
const stopPropagation = e => e.stopPropagation();

const DefaultChildComponent = ({ clickable }: { clickable?: boolean }) => (
    <Chip
        sx={{ cursor: 'inherit' }}
        size="small"
        label={<RecordRepresentation />}
        clickable={clickable}
    />
);

declare module '@mui/material/styles' {
    interface ComponentNameToClassKey {
        RaSingleFieldList: 'root' | 'link';
    }

    interface ComponentsPropsList {
        RaSingleFieldList: Partial<SingleFieldListProps>;
    }

    interface Components {
        RaSingleFieldList?: {
            defaultProps?: ComponentsPropsList['RaSingleFieldList'];
            styleOverrides?: ComponentsOverrides<
                Omit<Theme, 'components'>
            >['RaSingleFieldList'];
        };
    }
}
