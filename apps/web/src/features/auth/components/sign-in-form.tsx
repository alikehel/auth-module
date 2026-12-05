import { emailSchema, signInSchema } from "@auth-module/shared";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { FormField } from "@/components/form/form-field";
import { FormShell } from "@/components/form/form-shell";
import { useFormFailure } from "@/hooks/use-form-failure";
import { signIn } from "@/features/auth/api/sign-in";

export function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
    const queryClient = useQueryClient();
    const { formRef, failure, attempt, focusFirstInvalid, clearField } = useFormFailure();

    const form = useForm({
        defaultValues: { email: "", password: "" },
        onSubmit: async ({ value }) => {
            if (await attempt(() => signIn(queryClient, value))) {
                onSignedIn();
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
            submitLabel="Sign in"
            submittingLabel="Signing in…"
        >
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
                        onEdit={clearField("email")}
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
                        onEdit={clearField("password")}
                    />
                )}
            </form.Field>
        </FormShell>
    );
}
