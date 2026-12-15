import {
    ArgumentNode,
    DirectiveNode,
    DocumentNode,
    FieldNode,
    InlineFragmentNode,
    Kind,
    ListTypeNode,
    NamedTypeNode,
    NameNode,
    NonNullTypeNode,
    OperationDefinitionNode,
    OperationTypeNode,
    SelectionNode,
    SelectionSetNode,
    TypeNode,
    ValueNode,
    VariableDefinitionNode,
    VariableNode,
} from 'graphql';

export const name = (value: string): NameNode => ({
    kind: Kind.NAME,
    value,
});

export const document = (
    definitions: OperationDefinitionNode[]
): DocumentNode => ({
    kind: Kind.DOCUMENT,
    definitions,
});

export const operationDefinition = (
    operation: OperationTypeNode,
    selectionSet: SelectionSetNode,
    name?: NameNode,
    variableDefinitions?: VariableDefinitionNode[]
): OperationDefinitionNode => ({
    kind: Kind.OPERATION_DEFINITION,
    operation,
    selectionSet,
    name,
    variableDefinitions,
});

export const selectionSet = (
    selections: SelectionNode[]
): SelectionSetNode => ({
    kind: Kind.SELECTION_SET,
    selections,
});

export const field = (
    name: NameNode,
    alias?: NameNode,
    args?: ArgumentNode[],
    directives?: DirectiveNode[],
    selectionSet?: SelectionSetNode
): FieldNode => ({
    kind: Kind.FIELD,
    name,
    alias,
    arguments: args,
    directives,
    selectionSet,
});

export const inlineFragment = (
    selectionSet: SelectionSetNode,
    typeCondition?: NamedTypeNode
): InlineFragmentNode => ({
    kind: Kind.INLINE_FRAGMENT,
    selectionSet,
    typeCondition,
});

export const argument = (name: NameNode, value: ValueNode): ArgumentNode => ({
    kind: Kind.ARGUMENT,
    name,
    value,
});

export const variable = (name: NameNode): VariableNode => ({
    kind: Kind.VARIABLE,
    name,
});

export const variableDefinition = (
    variable: VariableNode,
    type: TypeNode
): VariableDefinitionNode => ({
    kind: Kind.VARIABLE_DEFINITION,
    variable,
    type,
});

export const namedType = (name: NameNode): NamedTypeNode => ({
    kind: Kind.NAMED_TYPE,
    name,
});

export const listType = (type: TypeNode): ListTypeNode => ({
    kind: Kind.LIST_TYPE,
    type,
});

// GraphQL introspection never nests NON_NULL in NON_NULL, so type is never a NonNullTypeNode
export const nonNullType = (type: TypeNode): NonNullTypeNode =>
    ({
        kind: Kind.NON_NULL_TYPE,
        type,
    }) as NonNullTypeNode;
