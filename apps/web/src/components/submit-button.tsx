import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface SubmitButtonProps {
    isSubmitting: boolean;
    label: string;
    /** What the button says while the request is in flight: "Signing in…". */
    submittingLabel: string;
}

/** The form's one button. While a request is in flight it says so and ignores clicks. */
export function SubmitButton({ isSubmitting, label, submittingLabel }: SubmitButtonProps) {
    return (
        <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
        >
            {isSubmitting && <Spinner aria-hidden="true" />}
            {isSubmitting ? submittingLabel : label}
        </Button>
    );
}
