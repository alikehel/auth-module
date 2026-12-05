import { emailSchema, nameSchema, newPasswordSchema } from "@auth-module/shared";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { FormField } from "@/components/form/form-field";
import { FormShell } from "@/components/form/form-shell";
import { useFormFailure } from "@/hooks/use-form-failure";
import { signUp } from "@/features/auth/api/sign-up";
import { PasswordChecklist } from "./password-checklist";

export function SignUpForm({ onSignedUp }: { onSignedUp: () => void }) {
    const queryClient = useQueryClient();
    const { formRef, failure, attempt, focusFirstInvalid, clearField } = useFormFailure();

    const form = useForm({
        defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
        onSubmit: async ({ value: { name, email, password } }) => {
            // The second password only guards against a typo, so it stays in the browser.
            if (await attempt(() => signUp(queryClient, { name, email, password }))) {
                onSignedUp();
            }
        },
        onSubmitInvalid: focusFirstInvalid,
    });
    const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

    return (
        <FormShell
            formRef={formRef}
            message={failure.message}
            isSubmitting={isSubmitting}
            onSubmit={() => {
                // A second Enter while the first request is in flight sends nothing.
                if (!form.state.isSubmitting) {
                    void form.handleSubmit();
                }
            }}
            submitLabel="Sign up"
            submittingLabel="Signing up…"
        >
            <form.Field name="name" validators={{ onChange: nameSchema }}>
                {(field) => (
                    <FormField
                        field={field}
                        label="Name"
                        autoComplete="name"
                        autoFocus
                        serverErrors={failure.fields.name}
                        onEdit={clearField("name")}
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
                        onEdit={clearField("email")}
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
                        onEdit={clearField("password")}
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
        </FormShell>
    );
}
