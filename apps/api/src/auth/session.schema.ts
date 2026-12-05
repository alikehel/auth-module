import type { MfaState } from "@nestjs/authentication";
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

/** A session as stored. The fields are the authentication package's session record. */
@Schema({ collection: "sessions" })
export class SessionDocument {
    /** The SHA-256 of the cookie's token. The token itself is never stored. */
    @Prop({ type: String, required: true })
    _id: string;

    @Prop({ required: true, index: true })
    userId: string;

    @Prop({ required: true })
    createdAt: Date;

    /** A TTL index: MongoDB deletes the document once this time has passed. */
    @Prop({ required: true, expires: 0 })
    expiresAt: Date;

    @Prop({ required: true })
    lastActiveAt: Date;

    @Prop({ type: String })
    mfa?: MfaState;

    @Prop({ type: Object })
    metadata?: Record<string, unknown>;
}

export const SessionSchema = SchemaFactory.createForClass(SessionDocument);
