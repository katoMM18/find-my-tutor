import { userRepository } from '@/features/auth/repository/user.repository';
import { User } from '@/features/auth/types/auth.types';
import { ChangeRoleType, LoginType, SignUpType } from '@/features/auth/validations/auth.validation';
import { ServiceResult } from '@/shared/types/common';
import { hashPassword } from '@/shared/utils/password';

export async function registerService(
  input: SignUpType
): Promise<ServiceResult<{ message: string; id: string }>> {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) return { data: { error: 'EMAIL_TAKEN' }, status: 409 };

  const id = await userRepository.create({
    name: input.fullName,
    email: input.email,
    passwordHash: hashPassword(input.password),
    role: input.role,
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
      role: user.role as 'teacher' | 'student',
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
      role: user.role as 'teacher' | 'student',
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
    role: 'student',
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
  if (user.role === input.role) return { data: { role: input.role }, status: 200 };

  // An admin who becomes a student or tutor keeps the admin panel: admin moves to the extra 'roles' permission.
  const roles = user.role === 'admin' && !user.roles?.includes('admin') ? [...(user.roles ?? []), 'admin' as const] : undefined;
  const updated = await userRepository.updateById(userId, roles ? { role: input.role, roles } : { role: input.role });
  if (!updated) return { data: { error: 'UPDATE_FAILED' }, status: 500 };

  return { data: { role: input.role }, status: 200 };
}
