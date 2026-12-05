import { emailSchema, signInSchema } from "@auth-module/shared";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { FieldGroup } from "@/components/ui/field";
import { signIn } from "@/lib/auth";
import { focusFirstInvalid } from "@/lib/dom";
import { type FormFailure, NO_FAILURE, toFormFailure } from "@/lib/form-errors";
import { FormAlert } from "./form-alert";
import { FormField } from "./form-field";
import { SubmitButton } from "./submit-button";

export function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
    const queryClient = useQueryClient();
    const formRef = useRef<HTMLFormElement>(null);
    const [failure, setFailure] = useState<FormFailure>(NO_FAILURE);

    const form = useForm({
        defaultValues: { email: "", password: "" },
        onSubmit: async ({ value }) => {
            setFailure(NO_FAILURE);
            try {
                await signIn(queryClient, value);
                onSignedIn();
            } catch (error) {
                setFailure(toFormFailure(error));
                focusFirstInvalid(formRef.current);
            }
        },
        onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    });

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
                <form.Field name="email" validators={{ onChange: emailSchema }}>
                    {(field) => (
                        <FormField
                            field={field}
                            label="Email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            autoFocus
                            serverErrors={failure.fields.email}
                        />
                    )}
                </form.Field>
                {/* Only "not empty" is checked here: which passwords are valid is the API's call. */}
                <form.Field name="password" validators={{ onChange: signInSchema.shape.password }}>
                    {(field) => (
                        <FormField
                            field={field}
                            label="Password"
                            type="password"
                            autoComplete="current-password"
                            serverErrors={failure.fields.password}
                        />
                    )}
                </form.Field>
                <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                        <SubmitButton
                            isSubmitting={isSubmitting}
                            label="Sign in"
                            submittingLabel="Signing in…"
                        />
                    )}
                </form.Subscribe>
            </FieldGroup>
        </form>
    );
}
