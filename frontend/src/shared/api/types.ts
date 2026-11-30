/** The signed-in user, as the API returns it. Never includes a password hash. */
/** Which event emails the person gets (PRD NOTIF-07). */
export interface EmailNotifications {
  requests: boolean;
  agreements: boolean;
  reminders: boolean;
  messages: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: 'renter' | 'owner' | 'admin';
  hasPassword: boolean;
  googleLinked: boolean;
  emailNotifications: EmailNotifications;
  createdAt: string;
}

/** The body of a successful sign-in, sign-up or refresh. */
export interface Session {
  accessToken: string;
  user: SessionUser;
}
