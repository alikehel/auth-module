import type { ReactNode } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

interface AuthPageProps {
    title: string;
    description: string;
    /** The link to the other form. */
    footer: ReactNode;
    children: ReactNode;
}

/** The frame the sign-in and sign-up pages share: one centred card. */
export function AuthPage({ title, description, footer, children }: AuthPageProps) {
    return (
        <main className="flex min-h-svh items-center justify-center p-6">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
                <CardFooter className="justify-center text-sm text-muted-foreground">
                    {footer}
                </CardFooter>
            </Card>
        </main>
    );
}
