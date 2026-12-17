import { CONFIG } from '../config';
import { useEffect, useState, type FormEvent } from 'react';

const cooldownKey = 'advent-mail-retry-at';

function remainingSeconds() {
  try {
    const until = Number(sessionStorage.getItem(cooldownKey));
    return Math.max(0, Math.ceil((until - Date.now()) / 1000)) || 0;
  } catch {
    return 0;
  }
}

interface AuthSectionProps {
  onSendOtp: (
    email: string
  ) => Promise<{ ok: boolean; errorMessage?: string; retrySeconds?: number }>;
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
  const [remaining, setRemaining] = useState(remainingSeconds);
  const waiting = remaining > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  function pauseSending(seconds: number) {
    setRemaining(seconds);
    try {
      sessionStorage.setItem(cooldownKey, String(Date.now() + seconds * 1000));
    } catch {
      // The in-memory timer still works when storage is unavailable.
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (!enterCode && (sent || waiting))) return;
    setBusy(true);
    setMessage('');
    try {
      const result = enterCode
        ? await onVerifyOtp(email.trim(), code)
        : await onSendOtp(email.trim());
      if (!enterCode) {
        if (result.ok) pauseSending(60);
        else if (
          'retrySeconds' in result &&
          typeof result.retrySeconds === 'number'
        ) {
          pauseSending(result.retrySeconds);
        }
      }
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
                readOnly={busy}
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
              disabled={busy || (enterCode ? code.length !== 8 : waiting)}
            >
              {busy
                ? '처리 중…'
                : !enterCode && waiting
                  ? `재요청 대기 ${remaining}초`
                  : enterCode
                    ? '주인 인증하기'
                    : CONFIG.otpEnabled
                      ? '인증 코드 받기'
                      : '인증 메일 받기'}
            </button>
          )}
          {!sent && CONFIG.otpEnabled && (
            <button
              type="button"
              className="change-email"
              disabled={busy}
              onClick={(e) => {
                if (!e.currentTarget.form?.reportValidity()) return;
                setMessage('');
                setSent(true);
              }}
            >
              이미 받은 코드 입력하기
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
        {!sent && waiting && !message && (
          <p>최근 요청한 인증 메일을 먼저 확인해 주세요.</p>
        )}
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
