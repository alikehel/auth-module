import type { AnyFieldApi } from "@tanstack/react-form";
import type { ComponentProps, ReactNode } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "./password-input";

interface FormFieldProps extends Pick<
    ComponentProps<"input">,
    "type" | "autoComplete" | "autoFocus" | "inputMode"
> {
    field: AnyFieldApi;
    label: string;
    /** Errors the API answered with for this field. */
    serverErrors?: string[];
    onEdit?: () => void;
    /** Shown under the input, above any error: a hint or the password checklist. */
    children?: ReactNode;
}

/** A labelled input wired to a form field: its value, its errors, and what a screen reader needs to hear them. */
export function FormField({
    field,
    label,
    type = "text",
    serverErrors = [],
    onEdit,
    children,
    ...input
}: FormFieldProps) {
    const { errors: ruleErrors, isBlurred } = field.state.meta;
    // A rule is only called broken once the user has left the field or tried to submit, and one
    // message at a time is enough. What the API said about the field comes first.
    const isJudged = isBlurred || field.form.state.submissionAttempts > 0;
    const errors = [
        ...serverErrors.map((message) => ({ message })),
        ...(isJudged ? (ruleErrors as Array<{ message?: string } | undefined>) : []),
    ].slice(0, 1);
    const isInvalid = errors.length > 0;
    const errorId = `${field.name}-error`;
    const Control = type === "password" ? PasswordInput : Input;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
            <Control
                id={field.name}
                name={field.name}
                type={type}
                value={field.state.value as string}
                onBlur={field.handleBlur}
                onChange={(event) => {
                    field.handleChange(event.target.value);
                    onEdit?.();
                }}
                aria-invalid={isInvalid}
                aria-describedby={isInvalid ? errorId : undefined}
                required
                {...input}
            />
            {children}
            {isInvalid && <FieldError id={errorId} errors={errors} />}
        </Field>
    );
}
