import { BusyButton } from "./busy-button";

interface SubmitButtonProps {
    isSubmitting: boolean;
    label: string;
    submittingLabel: string;
}

/** A form's one button. */
export function SubmitButton({ isSubmitting, label, submittingLabel }: SubmitButtonProps) {
    return (
        <BusyButton
            type="submit"
            size="lg"
            className="w-full"
            isBusy={isSubmitting}
            busyLabel={submittingLabel}
        >
            {label}
        </BusyButton>
    );
}
