# UI Component Reuse

How to reuse UI elements that behave the same across modules (e.g. a form in a modal) while changing only what they display, without duplicating code.

## Core idea

Separate **behavior** from **content**:

- **Behavior:** open/close, submit, loading state, error display, focus management, keyboard shortcuts, confirmation before discarding changes.
- **Content:** the specific fields, texts and action of each use.

Behavior is written once in a shared component or hook. Each module supplies only the content.

## Three levels

```text
src/shared/ui/
├── components/   # 1. Primitives (shadcn/ui): Button, Dialog, Input, Tabs...
├── patterns/     # 2. Reusable behaviors: FormDialog, ConfirmDialog, DataTable, EmptyState...
└── hooks/        #    Logic-only reuse: useDisclosure, useFormErrors...
src/modules/<module>/presentation/components/
                  # 3. Module content: BookFormFields, AddBookDialog, LogSessionDialog...
```

| Level | Knows about | Must not know about |
|---|---|---|
| 1. Primitives | Rendering and accessibility of one element | Any behavior beyond the element, any domain concept |
| 2. Patterns | A complete, generic interaction | Books, sessions, goals, or any module |
| 3. Module components | Domain fields, labels, use cases (via hooks) | How the generic interaction is implemented |

### Dependency rules

- `src/shared/` **never** imports from `src/modules/`.
- Modules **never** import from each other. If two modules need the same thing, move it up to `src/shared/`.
- Patterns use design tokens and `<AppIcon />` like any other component; no raw colors or direct icon-library imports.

## Example: form in a modal

The pattern owns the behavior; `children` is the only part that varies.

```tsx
// src/shared/ui/patterns/FormDialog.tsx
type FormDialogProps<T> = {
  title: string;
  description?: string;
  submitLabel?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: T) => Promise<void>;
  defaultValues: T;
  children: React.ReactNode; // the fields
};

export function FormDialog<T>(props: FormDialogProps<T>) {
  // Submit and close on success, disable submit while pending,
  // map domain ValidationError to field errors, show general errors in the footer,
  // Esc/Enter handling, focus first field, confirm before discarding changes.
}
```

The module provides only the content and the action:

```tsx
// src/modules/reading/presentation/components/AddBookDialog.tsx
export function AddBookDialog(props: DialogState) {
  const addBook = useAddBook(); // hook → use case
  return (
    <FormDialog
      {...props}
      title="Add book"
      submitLabel="Add"
      defaultValues={{ title: "", author: "", totalPages: undefined }}
      onSubmit={addBook.mutateAsync}
    >
      <TextField name="title" label="Title" required />
      <TextField name="author" label="Author" />
      <NumberField name="totalPages" label="Total pages" />
    </FormDialog>
  );
}
```

`LogSessionDialog`, `SetGoalDialog`, or a future `LogWorkoutDialog` follow the same shape. Improving the pattern improves every dialog at once.

## Choosing the reuse mechanism

| Situation | Mechanism | Example |
|---|---|---|
| Same behavior, one variable content area | Pattern component with `children` | `FormDialog`, `ConfirmDialog` |
| Same behavior, several variable areas | Pattern component with **slots** (props receiving nodes: `header`, `actions`, `footer`) | `WidgetFrame` |
| Same logic, different visuals | **Hook** in `shared/ui/hooks/` | `useDisclosure()`, `useFormErrors()` |
| Same visual, different data | Plain props | `EmptyState` (icon, title, description, action) |

Prefer composition (`children`, slots) over configuration flags. A pattern that grows many boolean props (`showX`, `hideY`, `variantZ`) is usually two patterns, or should expose a slot instead.

## When to extract (rule of three)

1. **First occurrence:** write it directly in the module.
2. **Second occurrence:** note the similarity and tolerate the duplication.
3. **Third occurrence:** extract to `shared/ui/patterns/` or `shared/ui/hooks/`.

Exception: extract earlier when the reuse is already concrete and known (e.g. several dialogs of the same kind are planned in the same module).

When extracting, add tests for the pattern itself (behavior), keep module tests focused on their content and wiring.
