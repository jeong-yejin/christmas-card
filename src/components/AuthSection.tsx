import { useEffect, useState } from 'react';

interface AuthSectionProps {
  onSignIn: () => Promise<void>;
  status: string;
}

export function AuthSection({ onSignIn, status }: AuthSectionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  async function signIn() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onSignIn();
    } catch {
      setBusy(false);
      setError(
        'Google 로그인에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'
      );
    }
  }

  return (
    <section id="auth" aria-label="내 카드 로그인">
      <button
        type="button"
        className="google-sign-in"
        disabled={busy}
        onClick={signIn}
      >
        <img src="/google.svg" width="20" height="20" alt="" />
        {busy ? 'Google로 이동 중…' : 'Google로 로그인'}
      </button>
      <p className="auth-hint">
        처음 로그인하면 내 카드가 생겨요. 같은 계정으로 다시 로그인하면 쓰던 카드가 열려요.
      </p>
      {(error || status) && (
        <p className="msg" role="alert">
          {error || status}
        </p>
      )}
    </section>
  );
}

interface AccountFooterProps {
  email: string;
  onSignOut: () => void;
}

export function AccountFooter({ email, onSignOut }: AccountFooterProps) {
  return (
    <p className="acct" id="acct">
      <span id="acct-email">{email ? `${email}로 로그인했어요.` : ''}</span>
      <button className="danger" id="b-out" type="button" onClick={onSignOut}>
        로그아웃
      </button>
    </p>
  );
}
