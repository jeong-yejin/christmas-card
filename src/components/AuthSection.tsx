import { useRef, useState, type FormEvent, type RefObject } from 'react';

interface AuthSectionProps {
  sectionRef: RefObject<HTMLElement | null>;
  emailInputRef: RefObject<HTMLInputElement | null>;
  initialEmail: string;
  onSendOtp: (email: string) => Promise<{ ok: boolean; errorMessage?: string }>;
  onVerifyOtp: (
    email: string,
    token: string
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export function AuthSection({
  sectionRef,
  emailInputRef,
  initialEmail,
  onSendOtp,
  onVerifyOtp,
}: AuthSectionProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [emailInput, setEmailInput] = useState<string>(initialEmail);
  const [codeInput, setCodeInput] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed) return;

    setBusy(true);
    setMessage('');
    const res = await onSendOtp(trimmed);
    setBusy(false);

    if (!res.ok) {
      setMessage(
        res.errorMessage || '코드를 보내지 못했어요. 이메일 주소를 확인해 주세요.'
      );
      return;
    }

    setEmailInput(trimmed);
    setStep('code');
    setMessage(
      `${trimmed}로 6자리 코드를 보냈어요. 메일이 보이지 않으면 스팸함도 확인해 주세요.`
    );
    window.setTimeout(() => {
      codeInputRef.current?.focus();
    }, 0);
  };

  const handleCodeSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = codeInput.trim();
    if (token.length < 6) {
      setMessage('6자리 코드를 입력해 주세요.');
      return;
    }

    setBusy(true);
    const res = await onVerifyOtp(emailInput.trim(), token);
    setBusy(false);

    if (!res.ok) {
      setMessage(
        res.errorMessage ||
          '코드가 맞지 않거나 유효 시간이 지났어요. 코드를 다시 받아 주세요.'
      );
      return;
    }

    setCodeInput('');
    setMessage('');
  };

  const handleBackToEmail = () => {
    setStep('email');
    setMessage('');
    window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 0);
  };

  return (
    <section
      ref={sectionRef}
      className="owner"
      id="auth"
      aria-labelledby="a-title"
    >
      <h2 id="a-title">로그인하고 메시지 남기기</h2>
      <p>
        이메일로 받은 6자리 코드를 입력하면 로그인돼요. 같은 이메일로 로그인하면
        다른 기기에서도 내 메시지를 고칠 수 있어요.
      </p>
      {step === 'email' ? (
        <form id="a-form" onSubmit={handleEmailSubmit}>
          <label htmlFor="a-email">이메일</label>
          <input
            ref={emailInputRef}
            type="email"
            id="a-email"
            autoComplete="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
          />
          <div className="row">
            <button className="btn" id="a-send" type="submit" disabled={busy}>
              인증 코드 받기
            </button>
          </div>
        </form>
      ) : (
        <form id="a-code-form" onSubmit={handleCodeSubmit}>
          <label htmlFor="a-code">인증 코드</label>
          <input
            ref={codeInputRef}
            type="text"
            id="a-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
          />
          <div className="row">
            <button className="btn" id="a-verify" type="submit" disabled={busy}>
              로그인하기
            </button>
            <button
              className="danger"
              type="button"
              id="a-back"
              onClick={handleBackToEmail}
            >
              이메일 다시 입력하기
            </button>
          </div>
        </form>
      )}
      <p className="msg" id="a-msg" role="alert">
        {message}
      </p>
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
