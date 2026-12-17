import { CONFIG } from '../config';
import { useState, type FormEvent } from 'react';

interface AuthSectionProps {
  onSendOtp: (email: string) => Promise<{ ok: boolean; errorMessage?: string }>;
  onVerifyOtp: (
    email: string,
    token: string
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export function AuthSection({ onSendOtp, onVerifyOtp }: AuthSectionProps) {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const enterCode = sent && CONFIG.otpEnabled;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = enterCode
        ? await onVerifyOtp(email.trim(), code)
        : await onSendOtp(email.trim());
      if (!result.ok) {
        setMessage(result.errorMessage || '잠시 뒤 다시 시도해 주세요.');
      } else {
        setSent(true);
      }
    } catch {
      setMessage('연결을 확인하고 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="owner" id="auth" aria-labelledby="a-title">
      <h2 id="a-title">카드 주인 로그인</h2>
      <p role="status">
        {sent
          ? enterCode
            ? email.trim() + '로 보낸 8자리 인증 코드를 입력해 주세요.'
            : email.trim() + '로 보낸 메일에서 확인 링크를 열어 주세요.'
          : '이메일을 인증하면 내 카드가 만들어져요. 같은 이메일로 다시 열 수 있어요.'}
      </p>
      <form onSubmit={submit}>
        {enterCode ? (
          <>
            <label htmlFor="a-code">인증 코드</label>
            <input
              key="code"
              id="a-code"
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              required
              placeholder="8자리 숫자"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))
              }
            />
          </>
        ) : (
          !sent && (
            <>
              <label htmlFor="a-email">이메일</label>
              <input
                key="email"
                id="a-email"
                autoFocus
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </>
          )
        )}
        <div className="row">
          {(!sent || enterCode) && (
            <button
              className="btn"
              type="submit"
              disabled={busy || (sent && code.length !== 8)}
            >
              {busy
                ? '처리 중…'
                : enterCode
                  ? '주인 인증하기'
                  : CONFIG.otpEnabled
                    ? '인증 코드 받기'
                    : '인증 메일 받기'}
            </button>
          )}
          {sent && (
            <button
              className="change-email"
              type="button"
              disabled={busy}
              onClick={() => {
                setSent(false);
                setCode('');
                setMessage('');
              }}
            >
              이메일 다시 입력하기
            </button>
          )}
        </div>
        {message && (
          <p className="msg" role="alert">
            {message}
          </p>
        )}
      </form>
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
