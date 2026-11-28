import { userRepository } from '@/features/auth/repository/user.repository';
import { User } from '@/features/auth/types/auth.types';
import { ChangeRoleType, LoginType, SignUpType } from '@/features/auth/validations/auth.validation';
import { ServiceResult } from '@/shared/types/common';
import { hashPassword } from '@/shared/utils/password';
import { accountRoles, marketplaceRole, withMarketplaceRole } from '@/shared/utils/roles';

export async function registerService(
  input: SignUpType
): Promise<ServiceResult<{ message: string; id: string }>> {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) return { data: { error: 'EMAIL_TAKEN' }, status: 409 };

  const id = await userRepository.create({
    name: input.fullName,
    email: input.email,
    passwordHash: hashPassword(input.password),
    roles: [input.role],
    emailVerified: false,
  });

  return { data: { message: 'Account created', id }, status: 201 };
}

export async function loginService(input: LoginType): Promise<ServiceResult<User>> {
  const user = await userRepository.findByEmail(input.email);
  if (!user) return { data: { error: 'NOT_FOUND' }, status: 404 };

  const passwordHash = hashPassword(input.password);
  if (user.passwordHash !== passwordHash) {
    return { data: { error: 'INVALID_CREDENTIALS' }, status: 401 };
  }

  return {
    data: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: marketplaceRole(accountRoles(user)),
      avatar: user.avatar ?? undefined,
    },
    status: 200,
  };
}

export async function getUserByIdService(id: string): Promise<ServiceResult<User>> {
  const user = await userRepository.findById(id);
  if (!user) return { data: { error: 'NOT_FOUND' }, status: 404 };

  return {
    data: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: marketplaceRole(accountRoles(user)),
      avatar: user.avatar ?? undefined,
    },
    status: 200,
  };
}

export async function upsertOAuthUserService(data: {
  email: string;
  name: string;
  avatar: string | null;
}): Promise<{ isNew: boolean }> {
  const existing = await userRepository.findByEmail(data.email);
  // Google has already verified the address, so OAuth accounts never wait for a code.
  if (existing) {
    await userRepository.updateByEmail(data.email, {
      name: data.name,
      avatar: data.avatar ?? undefined,
      emailVerified: true,
    });
    return { isNew: false };
  }
  await userRepository.create({
    name: data.name,
    email: data.email,
    passwordHash: '',
    roles: ['student'],
    avatar: data.avatar ?? undefined,
    emailVerified: true,
  });
  return { isNew: true };
}

// Switches which side of the marketplace the account is on. Both profiles are kept, so switching back restores the old one.
export async function changeRoleService(
  userId: string,
  input: ChangeRoleType
): Promise<ServiceResult<ChangeRoleType>> {
  const user = await userRepository.findById(userId);
  if (!user) return { data: { error: 'NOT_FOUND' }, status: 404 };
  const roles = accountRoles(user);
  if (marketplaceRole(roles) === input.role) return { data: { role: input.role }, status: 200 };

  // Only the student/tutor side changes; extra roles such as admin stay.
  const updated = await userRepository.setRoles(userId, withMarketplaceRole(roles, input.role));
  if (!updated) return { data: { error: 'UPDATE_FAILED' }, status: 500 };

  return { data: { role: input.role }, status: 200 };
}
