import { useEffect } from "react";

/** Moves focus to the first field marked invalid, once React has drawn the errors. */
export function focusFirstInvalid(form: HTMLFormElement | null): void {
    requestAnimationFrame(() => {
        form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
}

export function usePageTitle(title: string): void {
    useEffect(() => {
        document.title = `${title} · Auth Module`;
    }, [title]);
}
