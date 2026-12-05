import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface BusyButtonProps extends ComponentProps<typeof Button> {
    isBusy: boolean;
    /** What the button says while its request is in flight: "Signing out…". */
    busyLabel: string;
}

/** A button for an action that takes a moment. While it runs, the button says so and ignores clicks. */
export function BusyButton({ isBusy, busyLabel, children, ...button }: BusyButtonProps) {
    return (
        <Button {...button} disabled={isBusy} aria-busy={isBusy}>
            {isBusy && <Spinner aria-hidden="true" />}
            {isBusy ? busyLabel : children}
        </Button>
    );
}
