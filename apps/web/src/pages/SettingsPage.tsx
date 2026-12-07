import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';

function apiErrorMessage(error: unknown, fallback: string) {
  return (
    (error as { response?: { data?: { error?: { message?: string }; message?: string | string[] } } })
      ?.response?.data?.error?.message ||
    (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message ||
    (error as Error)?.message ||
    fallback
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const clear = useAuthStore((s) => s.clear);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? '');
    setEmail(user.email ?? '');
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch('/users/me', {
        name: name.trim(),
        email: email.trim(),
      });
      return res.data.data as { id: string; name: string; email: string; role: string };
    },
    onSuccess: (profile) => {
      if (user && accessToken) {
        setSession(
          {
            ...user,
            name: profile.name,
            email: profile.email,
          },
          accessToken,
        );
      }
      toast.success('Account updated');
    },
    onError: (error) => {
      const message = apiErrorMessage(error, 'Failed to update account');
      toast.error(Array.isArray(message) ? message.join(', ') : String(message));
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      if (newPassword !== confirmPassword) {
        throw new Error('New passwords do not match');
      }
      await api.patch('/auth/change-password', {
        currentPassword,
        newPassword,
      });
    },
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed. Sign in again.');
      clear();
      navigate('/login', { replace: true });
    },
    onError: (error) => {
      const message = apiErrorMessage(error, 'Failed to change password');
      toast.error(Array.isArray(message) ? message.join(', ') : String(message));
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => api.post('/auth/logout-all'),
    onSuccess: () => {
      toast.success('Signed out of all devices');
      clear();
      navigate('/login', { replace: true });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not sign out all sessions'));
    },
  });

  if (!user) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        Sign in to manage your account.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update your personal details and password.
        </p>
      </div>

      <div className="max-w-lg space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold">Profile</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Role: {user.role}
            {user.createdAt
              ? ` · Joined ${new Date(user.createdAt).toLocaleDateString()}`
              : ''}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-name">Name</Label>
          <Input
            id="account-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-email">Email</Label>
          <Input
            id="account-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <Button
          onClick={() => profileMutation.mutate()}
          disabled={
            profileMutation.isPending ||
            !name.trim() ||
            !email.trim() ||
            (name.trim() === user.name && email.trim().toLowerCase() === user.email.toLowerCase())
          }
        >
          {profileMutation.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      </div>

      <div className="max-w-lg space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold">Change password</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            After changing password you will be signed out on all devices.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
          />
          <p className="text-xs text-muted-foreground">
            At least 8 characters, with at least one letter and one number.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        <Button
          onClick={() => passwordMutation.mutate()}
          disabled={
            passwordMutation.isPending ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
          }
        >
          {passwordMutation.isPending ? 'Updating…' : 'Update password'}
        </Button>
      </div>

      <div className="max-w-lg space-y-3 rounded-xl border border-border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold">Security</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign out every active session for this account.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => logoutAllMutation.mutate()}
          disabled={logoutAllMutation.isPending}
        >
          {logoutAllMutation.isPending ? 'Signing out…' : 'Sign out all devices'}
        </Button>
      </div>
    </div>
  );
}
