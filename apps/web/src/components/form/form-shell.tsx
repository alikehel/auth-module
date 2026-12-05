import type { ReactNode, RefObject } from "react";
import { FieldGroup } from "@/components/ui/field";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";

interface FormShellProps {
    formRef: RefObject<HTMLFormElement | null>;
    /** A failure that belongs to no field. */
    message?: string;
    isSubmitting: boolean;
    onSubmit: () => void;
    submitLabel: string;
    /** What the button says while the request is in flight: "Signing in…". */
    submittingLabel: string;
    /** The fields. */
    children: ReactNode;
}

/** The frame of a form: the alert on top, the fields, then the one button. */
export function FormShell({
    formRef,
    message,
    isSubmitting,
    onSubmit,
    submitLabel,
    submittingLabel,
    children,
}: FormShellProps) {
    return (
        <form
            ref={formRef}
            // The browser's own bubbles are off: the form shows its errors itself, next to each field.
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
            }}
        >
            <FieldGroup className="gap-6">
                <FormAlert message={message} />
                {children}
                <SubmitButton
                    isSubmitting={isSubmitting}
                    label={submitLabel}
                    submittingLabel={submittingLabel}
                />
            </FieldGroup>
        </form>
    );
}
