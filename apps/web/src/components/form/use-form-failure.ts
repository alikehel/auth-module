import { useCallback, useRef, useState } from "react";
import { focusFirstInvalid } from "@/lib/focus";
import { type FormFailure, NO_FAILURE, toFormFailure, withoutField } from "@/lib/form-errors";

/**
 * What every form that talks to the API does with a refusal: keep it, show it, and move focus to
 * the first field it marks.
 */
export function useFormFailure() {
    const formRef = useRef<HTMLFormElement>(null);
    const [failure, setFailure] = useState<FormFailure>(NO_FAILURE);

    /** Sends the request. Answers whether it went through; a refusal becomes the form's failure. */
    const attempt = useCallback(async (request: () => Promise<unknown>): Promise<boolean> => {
        setFailure(NO_FAILURE);
        try {
            await request();
            return true;
        } catch (error) {
            setFailure(toFormFailure(error));
            focusFirstInvalid(formRef.current);
            return false;
        }
    }, []);

    return {
        formRef,
        failure,
        attempt,
        focusFirstInvalid: useCallback(() => focusFirstInvalid(formRef.current), []),
        /** For a field's `onEdit`: what the API said about a value goes when the value changes. */
        clearField: useCallback(
            (name: string) => () => setFailure((current) => withoutField(current, name)),
            [],
        ),
    };
}
