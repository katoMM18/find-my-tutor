import mongoose, { Schema, InferSchemaType } from 'mongoose';

import { ACCOUNT_ROLES } from '@/shared/const/roles.const';

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: false, default: '' },
    avatar: { type: String, required: false },
    // One marketplace role (student or teacher) plus optional extras such as 'admin'. See roles.const.ts.
    roles: { type: [{ type: String, enum: ACCOUNT_ROLES }], default: ['student'] },
    // Old single-role field. Read through accountRoles() and removed from the document on the next sign-in.
    role: { type: String, required: false },
    // false only for new email sign-ups until they enter their code; accounts from before verification existed have no value.
    emailVerified: { type: Boolean, required: false },
  },
  { timestamps: true }
);

export type UserDocument = InferSchemaType<typeof UserSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const UserModel =
  mongoose.models.User || mongoose.model('User', UserSchema);
