import {
    type SignIn,
    signInSchema,
    type SignUp,
    signUpSchema,
    type User,
} from "@auth-module/shared";
import { Public, SignInService } from "@nestjs/authentication";
import { Body, Controller, HttpCode, Post, UnauthorizedException } from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import { UsersService } from "../users/users.service.js";
import { SIGN_IN_LIMITS, SIGN_UP_LIMITS } from "./rate-limits.js";

@Public()
@Controller("auth")
export class AuthController {
    constructor(
        private readonly users: UsersService,
        private readonly signInService: SignInService,
    ) {}

    // Every sign up names a new email, so only the limit per IP address applies.
    @SkipThrottle({ account: true })
    @Throttle(SIGN_UP_LIMITS)
    @Post("sign-up")
    async signUp(@Body({ schema: signUpSchema }) body: SignUp): Promise<User> {
        const user = await this.users.register(body);
        // Creates the session and sets the cookie on the response.
        await this.signInService.signIn(user.id, { method: "password" });
        return user;
    }

    @Throttle(SIGN_IN_LIMITS)
    @Post("sign-in")
    @HttpCode(200)
    async signIn(@Body({ schema: signInSchema }) body: SignIn): Promise<User> {
        const user = await this.users.verifyCredentials(body.email, body.password);
        if (!user) {
            // One answer for an unknown email and for a wrong password, so neither says which emails have accounts.
            throw new UnauthorizedException("Invalid email or password", {
                errorCode: "invalid_credentials",
            });
        }
        // Also deletes the session this browser had before, which defends against session fixation.
        await this.signInService.signIn(user.id, { method: "password" });
        return user;
    }

    /** Public, so the guard lets a request without a session through and this handler answers for itself. */
    @Post("sign-out")
    @HttpCode(204)
    async signOut(): Promise<void> {
        // Deletes the session and clears the cookie. `false` means the request carried no live session.
        if (!(await this.signInService.signOut())) {
            throw new UnauthorizedException("Unauthorized", { errorCode: "missing_credentials" });
        }
    }
}
