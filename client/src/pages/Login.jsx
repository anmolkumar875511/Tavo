import { Link } from 'react-router-dom';
import { AuthShell } from '../components/layout/AuthShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { useLogin } from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';

export default function Login() {
  const { mutate, isPending, error } = useLogin();
  const fields = getFieldErrors(error);

  const onSubmit = (e) => {
    e.preventDefault();
    mutate(Object.fromEntries(new FormData(e.currentTarget)));
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to pick up your trips."
      footer={
        <>
          New to tavo?{' '}
          <Link to="/register" className="font-medium text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={fields.email}
          required
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          error={fields.password}
          required
        />
        {error && !Object.keys(fields).length && (
          <p role="alert" className="text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        )}
        <Button type="submit" loading={isPending} className="w-full">
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}
