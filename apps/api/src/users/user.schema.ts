import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

/** A user as stored. Only the users module reads these documents, because they hold the password hash. */
@Schema({ collection: "users", timestamps: { createdAt: true, updatedAt: false } })
export class UserDocument {
    /** Stored trimmed and lowercased, so the unique index decides whether an email is taken. */
    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    name: string;

    @Prop({ required: true })
    passwordHash: string;

    createdAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(UserDocument);
