import {
    errorCodes,
    type SignIn,
    signInSchema,
    type SignUp,
    signUpSchema,
    type User,
} from "@auth-module/shared";
import { Public, SignInService, Authenticate } from "@nestjs/authentication";
import { Body, Controller, HttpCode, Post, UnauthorizedException } from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import {
    ApiCookieAuth,
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from "@nestjs/swagger";
import { useLogger } from "evlog/nestjs";
import {
    ApiError,
    ApiWriteRefusals,
    SESSION_COOKIE_AUTH,
    userDoc,
} from "../common/openapi/openapi.decorators.js";
import { UsersService } from "../users/users.service.js";
import { SIGN_IN_LIMITS, SIGN_UP_LIMITS } from "../common/rate-limiting/rate-limits.config.js";

@ApiTags("auth")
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
    @ApiOperation({ summary: "Sign up and start a session" })
    @ApiCreatedResponse({
        description: "The new user. The session cookie is set.",
        schema: userDoc,
    })
    @ApiError(400, "`validation_failed`: a field breaks a rule. `issues` names each one.")
    @ApiError(409, "`email_taken`: the email already has an account.")
    @ApiWriteRefusals()
    @Post("sign-up")
    async signUp(@Body({ schema: signUpSchema }) body: SignUp): Promise<User> {
        recordAuth("sign_up", "failure");
        const user = await this.users.signUp(body);
        // Creates the session and sets the cookie on the response.
        await this.signInService.signIn(user.id, { method: "password" });
        recordAuth("sign_up", "success", user);
        return user;
    }

    @Throttle(SIGN_IN_LIMITS)
    @ApiOperation({ summary: "Sign in with email and password" })
    @ApiOkResponse({ description: "The user. The session cookie is set.", schema: userDoc })
    @ApiError(400, "`validation_failed`: a field breaks a rule. `issues` names each one.")
    @ApiError(
        401,
        "`invalid_credentials`: the same answer for an unknown email and a wrong password.",
    )
    @ApiWriteRefusals()
    @Post("sign-in")
    @HttpCode(200)
    async signIn(@Body({ schema: signInSchema }) body: SignIn): Promise<User> {
        recordAuth("sign_in", "failure");
        const user = await this.users.verifyCredentials(body);
        if (!user) {
            // One answer for an unknown email and for a wrong password, so neither says which emails have accounts.
            throw new UnauthorizedException("Invalid email or password", {
                errorCode: errorCodes.invalidCredentials,
            });
        }
        // Also deletes the session this browser had before, which defends against session fixation.
        await this.signInService.signIn(user.id, { method: "password" });
        recordAuth("sign_in", "success", user);
        return user;
    }

    /** The guard lets a request without a session through, and this handler answers for itself. */
    @Authenticate({ optional: true })
    @ApiOperation({ summary: "End the session" })
    @ApiCookieAuth(SESSION_COOKIE_AUTH)
    @ApiNoContentResponse({ description: "The session is deleted and the cookie cleared." })
    @ApiError(401, "`missing_credentials`: there was no session to end.")
    @ApiWriteRefusals()
    @Post("sign-out")
    @HttpCode(204)
    async signOut(): Promise<void> {
        // Deletes the session and clears the cookie. `false` means the request carried no live session.
        recordAuth("sign_out", "failure");
        if (!(await this.signInService.signOut())) {
            throw new UnauthorizedException("Unauthorized", {
                errorCode: errorCodes.missingCredentials,
            });
        }
        recordAuth("sign_out", "success");
    }
}

/**
 * Writes how an auth action went into the request's log event. Each handler records a failure
 * first and a success last, so an action that throws on the way is logged as failed.
 */
function recordAuth(
    action: "sign_up" | "sign_in" | "sign_out",
    outcome: "success" | "failure",
    user?: User,
): void {
    useLogger().set({ auth: { action, outcome }, ...(user && { user: { id: user.id } }) });
}
