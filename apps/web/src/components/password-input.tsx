import { EyeIcon, EyeOffIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** A password input with a button that shows or hides what was typed. */
export function PasswordInput(props: ComponentProps<"input">) {
    const [isShown, setIsShown] = useState(false);

    return (
        <div className="relative">
            <Input {...props} type={isShown ? "text" : "password"} className="pr-10" />
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                aria-label={isShown ? "Hide password" : "Show password"}
                aria-pressed={isShown}
                onClick={() => setIsShown((shown) => !shown)}
            >
                {isShown ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
            </Button>
        </div>
    );
}
