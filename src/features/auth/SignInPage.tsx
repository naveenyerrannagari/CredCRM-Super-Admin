import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { consumeSessionExpired, hasSessionExpired } from './session';
import { useSignIn } from './useSignIn';
import './sign-in.css';

function Brand() {
  return (
    <div className="login-brand">
      <svg width="46" height="52" viewBox="0 0 54 60" aria-hidden="true">
        <defs>
          <linearGradient id="cube" x2=".3" y2="1">
            <stop stopColor="#46a3ff" />
            <stop offset="1" stopColor="#1453d9" />
          </linearGradient>
        </defs>
        <path
          fill="url(#cube)"
          d="M24 2Q27 0 30 2L50 14Q53 16 53 19V41Q53 45 50 46L30 58Q27 60 24 58L4 46Q1 45 1 41V19Q1 16 4 14Z"
        />
        <path fill="#1742cd" opacity=".55" d="M2 16L27 30V59L4 46Q1 45 1 41Z" />
        <path fill="#69b7ff" opacity=".46" d="M52 16L27 30V59L50 46Q53 45 53 41Z" />
        <path fill="#fff" d="M13 22L27 14L41 22L27 31Z" />
        <path fill="#dceaff" d="M13 22L27 30V47L13 38Z" />
        <path fill="#b7d6ff" d="M41 22L27 30V47L41 38Z" />
      </svg>
      <strong>CRED CRM</strong>
      <span>ADMIN PORTAL</span>
    </div>
  );
}

function Icon({
  name,
}: {
  name: 'mail' | 'lock' | 'hide' | 'show' | 'enter' | 'arrow' | 'shield';
}) {
  const paths = {
    mail: 'M3 5h18v14H3z M3 6l9 6 9-6',
    lock: 'M5 10h14v11H5z M7 10V7a5 5 0 0 1 10 0v3 M12 15v1',
    hide: 'M3 3l18 18M10 5q7-1 12 7l-3 4M6 6l-4 6q6 10 15 6M9 9a4 4 0 0 0 6 6',
    show: 'M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    enter: 'M14 3h7v18h-7M2 12h13M10 7l5 5-5 5',
    arrow: 'M4 12h16M13 5l7 7-7 7',
    shield: 'M12 2l9 4v6q0 5-9 10-9-5-9-10V6z M8 12l3 3 5-6',
  };
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.9"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default function SignInPage() {
  const { form, submit, pending } = useSignIn();
  const {
    register,
    formState: { errors },
  } = form;
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [help, setHelp] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(
    () =>
      Boolean((location.state as { sessionExpired?: boolean } | null)?.sessionExpired) ||
      hasSessionExpired(),
  );
  useEffect(() => {
    consumeSessionExpired();
  }, []);

  return (
    <main className="login">
      <section className="login-card" aria-labelledby="login-title">
        <Brand />
        <h1 id="login-title">Sign In to Admin Portal</h1>
        <p className="login-intro">Enter your credentials to continue</p>

        {sessionExpired && (
          <p className="login-error" role="alert">
            Your session has timed out. Please sign in again.
          </p>
        )}

        <form
          noValidate
          onSubmit={submit}
          aria-busy={pending}
          onChange={() => {
            form.clearErrors('root');
            setSessionExpired(false);
          }}
        >
          <label className="sr-only" htmlFor="email">
            Work Email or Username
          </label>
          <div className="login-field">
            <Icon name="mail" />
            <input
              id="email"
              autoComplete="username"
              type="email"
              placeholder="Work Email or Username"
              readOnly={pending}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="login-error" role="alert" id="email-error">
              {errors.email.message}
            </p>
          )}

          <label className="sr-only" htmlFor="password">
            Password
          </label>
          <div className="login-field">
            <Icon name="lock" />
            <input
              id="password"
              autoComplete="current-password"
              type={visible ? 'text' : 'password'}
              placeholder="Password"
              readOnly={pending}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            <button
              type="button"
              className="login-eye"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              <Icon name={visible ? 'show' : 'hide'} />
            </button>
          </div>
          {errors.password && (
            <p className="login-error" role="alert" id="password-error">
              {errors.password.message}
            </p>
          )}

          <div className="login-options">
            <label className="login-remember" title="Remember the email in this tab only">
              <input type="checkbox" disabled={pending} {...register('remember')} />
              Remember this device
            </label>
            <button
              type="button"
              className="login-forgot"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              Forgot Password?
            </button>
          </div>
          {help && (
            <p className="login-help" role="status">
              Password recovery is unavailable in mock mode.
            </p>
          )}

          {errors.root && (
            <p className="login-error" role="alert">
              {errors.root.message}
            </p>
          )}

          <button className="login-submit" disabled={pending} type="submit">
            {pending ? (
              'Signing in…'
            ) : (
              <>
                <Icon name="enter" />
                Sign In to Portal
                <Icon name="arrow" />
              </>
            )}
          </button>
        </form>

        <footer>
          <div className="login-secure">
            <Icon name="shield" />
            Your data is secure with CRED CRM
          </div>
        </footer>
      </section>
    </main>
  );
}
