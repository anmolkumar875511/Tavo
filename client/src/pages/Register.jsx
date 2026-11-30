import { Link } from 'react-router-dom';
import { AuthShell } from '../components/layout/AuthShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { useRegister } from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';

export default function Register() {
  const { mutate, isPending, error } = useRegister();
  const fields = getFieldErrors(error);

  const onSubmit = (e) => {
    e.preventDefault();
    mutate(Object.fromEntries(new FormData(e.currentTarget)));
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start planning with the people you travel with."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Name" name="name" autoComplete="name" error={fields.name} required />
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
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={fields.password}
          required
        />
        {error && !Object.keys(fields).length && (
          <p role="alert" className="text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        )}
        <Button type="submit" loading={isPending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
