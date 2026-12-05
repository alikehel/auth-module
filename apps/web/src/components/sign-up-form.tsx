import { emailSchema, nameSchema, newPasswordSchema } from "@auth-module/shared";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { FieldGroup } from "@/components/ui/field";
import { signUp } from "@/lib/auth";
import { focusFirstInvalid } from "@/lib/dom";
import { type FormFailure, NO_FAILURE, toFormFailure } from "@/lib/form-errors";
import { FormAlert } from "./form-alert";
import { FormField } from "./form-field";
import { PasswordChecklist } from "./password-checklist";
import { SubmitButton } from "./submit-button";

export function SignUpForm({ onSignedUp }: { onSignedUp: () => void }) {
    const queryClient = useQueryClient();
    const formRef = useRef<HTMLFormElement>(null);
    const [failure, setFailure] = useState<FormFailure>(NO_FAILURE);

    const form = useForm({
        defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
        onSubmit: async ({ value }) => {
            setFailure(NO_FAILURE);
            try {
                // The second password only guards against a typo, so it stays in the browser.
                await signUp(queryClient, {
                    name: value.name,
                    email: value.email,
                    password: value.password,
                });
                onSignedUp();
            } catch (error) {
                setFailure(toFormFailure(error));
                focusFirstInvalid(formRef.current);
            }
        },
        onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    });

    const clearServerError = (name: string) => () => {
        if (failure.fields[name]) {
            setFailure(({ fields: { [name]: _cleared, ...fields }, ...rest }) => ({
                ...rest,
                fields,
            }));
        }
    };

    return (
        <form
            ref={formRef}
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                if (!form.state.isSubmitting) {
                    void form.handleSubmit();
                }
            }}
        >
            <FieldGroup className="gap-6">
                <FormAlert message={failure.message} />
                <form.Field name="name" validators={{ onChange: nameSchema }}>
                    {(field) => (
                        <FormField
                            field={field}
                            label="Name"
                            autoComplete="name"
                            autoFocus
                            serverErrors={failure.fields.name}
                            onEdit={clearServerError("name")}
                        />
                    )}
                </form.Field>
                <form.Field name="email" validators={{ onChange: emailSchema }}>
                    {(field) => (
                        <FormField
                            field={field}
                            label="Email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            serverErrors={failure.fields.email}
                            onEdit={clearServerError("email")}
                        />
                    )}
                </form.Field>
                <form.Field name="password" validators={{ onChange: newPasswordSchema }}>
                    {(field) => (
                        <FormField
                            field={field}
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            serverErrors={failure.fields.password}
                            onEdit={clearServerError("password")}
                        >
                            <PasswordChecklist password={field.state.value} />
                        </FormField>
                    )}
                </form.Field>
                <form.Field
                    name="confirmPassword"
                    validators={{
                        // Checked again whenever the first password changes.
                        onChangeListenTo: ["password"],
                        onChange: ({ value, fieldApi }) =>
                            value === fieldApi.form.getFieldValue("password")
                                ? undefined
                                : { message: "Enter the same password in both fields" },
                    }}
                >
                    {(field) => (
                        <FormField
                            field={field}
                            label="Confirm password"
                            type="password"
                            autoComplete="new-password"
                        />
                    )}
                </form.Field>
                <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                        <SubmitButton
                            isSubmitting={isSubmitting}
                            label="Sign up"
                            submittingLabel="Signing up…"
                        />
                    )}
                </form.Subscribe>
            </FieldGroup>
        </form>
    );
}
