import { passwordRules } from "@auth-module/shared";
import { CheckIcon, CircleIcon } from "lucide-react";
import { cn } from "cn";

/** The password rules, each ticked as soon as what was typed meets it. The rules come from the shared package. */
export function PasswordChecklist({ password }: { password: string }) {
    return (
        <ul className="flex flex-col gap-1 text-sm" aria-label="Password rules">
            {passwordRules.map((rule) => {
                const isMet = rule.isMet(password);
                return (
                    <li
                        key={rule.id}
                        data-met={isMet}
                        className={cn(
                            "flex items-center gap-2 text-muted-foreground",
                            isMet && "text-success",
                        )}
                    >
                        {isMet ? (
                            <CheckIcon className="size-3.5" aria-hidden="true" />
                        ) : (
                            <CircleIcon className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{rule.label}</span>
                        <span className="sr-only">{isMet ? "(met)" : "(not met yet)"}</span>
                    </li>
                );
            })}
        </ul>
    );
}
