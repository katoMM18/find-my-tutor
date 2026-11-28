import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';

import { userRepository } from '@/features/auth/repository/user.repository';
import { sendWelcomeEmail } from '@/features/auth/service/auth-email.service';
import { upsertOAuthUserService } from '@/features/auth/service/auth.service';
import { DEFAULT_LOCALE } from '@/shared/const/i18n.const';
import { type AccountRole, type MarketplaceRole } from '@/shared/const/roles.const';
import { hashPassword } from '@/shared/utils/password';
import { accountRoles, hasLegacyRole, isAdminRoles, marketplaceRole } from '@/shared/utils/roles';

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Auth.js v5 reads AUTH_SECRET; this project's env uses NEXTAUTH_SECRET. Name it so every deployment encrypts
  // and decrypts the OAuth state and PKCE cookies with the same key.
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  // Build callback URLs from the request's own host (Vercel, preview and custom domains) so the PKCE cookie
  // set when sign-in starts is the one read on the callback.
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await userRepository.findByEmail(credentials.email as string);
        if (!user) return null;

        const passwordHash = hashPassword(credentials.password as string);
        if (user.passwordHash !== passwordHash) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: marketplaceRole(accountRoles(user)),
          avatar: user.avatar,
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'google' || !user.email || !user.name) {
        return true;
      }

      const { isNew } = await upsertOAuthUserService({
        email: user.email,
        name: user.name,
        avatar: user.image ?? null,
      });
      if (isNew) await sendWelcomeEmail({ email: user.email, name: user.name }, 'student', DEFAULT_LOCALE);

      return true;
    },

    async jwt({ token, user }) {
      const authUser = user as ({ role?: MarketplaceRole; avatar?: string | null } & typeof user) | undefined;

      if (user) {
        token.id = authUser?.id ?? token.sub ?? '';
        token.email = user.email;
        token.name = user.name;
        token.avatar = authUser?.avatar ?? (token.avatar as string | null | undefined);
      }

      if (token.email) {
        const dbUser = await userRepository.findByEmail(token.email as string);
        if (dbUser) {
          token.id = dbUser._id.toString();
          token.name = dbUser.name;
          token.avatar = dbUser.avatar ?? (token.avatar as string | null | undefined);
          const roles = accountRoles(dbUser);
          // Documents from before the roles list get rewritten once, the first time they are read here.
          if (hasLegacyRole(dbUser)) await userRepository.setRoles(token.id as string, roles);
          token.roles = roles;
          token.role = marketplaceRole(roles);
          // Only new email sign-ups carry false until they enter their code.
          token.isVerified = dbUser.emailVerified !== false;
          token.isAdmin = isAdminRoles(roles);
        } else {
          token.roles = ['student'];
          token.role = 'student';
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token) {
        const user = session.user as typeof session.user & {
          id: string;
          role: MarketplaceRole;
          roles: AccountRole[];
          avatar?: string | null;
          isVerified: boolean;
          isAdmin: boolean;
        };
        user.id = token.id as string;
        user.email = token.email as string;
        user.name = token.name as string;
        user.avatar = (token.avatar as string | null | undefined) ?? null;
        user.role = (token.role as MarketplaceRole | undefined) ?? 'student';
        user.roles = (token.roles as AccountRole[] | undefined) ?? [user.role];
        user.isVerified = token.isVerified !== false;
        user.isAdmin = token.isAdmin === true;
      }
      return session;
    },
  },
  pages: {
    signIn: '/sign-in',
    // A failed Google round trip (expired or unreadable PKCE cookie) lands back on sign-in with a retry message.
    error: '/sign-in',
  },
});
