import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** A failure that belongs to no field, shown above the form and announced when it appears. */
export function FormAlert({ message }: { message?: string }) {
    if (!message) {
        return null;
    }
    return (
        <Alert variant="destructive" role="alert">
            <CircleAlertIcon aria-hidden="true" />
            <AlertDescription>{message}</AlertDescription>
        </Alert>
    );
}
