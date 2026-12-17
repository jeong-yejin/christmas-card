import { useState } from 'react';
import type { DoorClaim } from '../types';

interface OwnerMenuProps {
  claims: DoorClaim[];
  lastSeen: number;
  asFriend: boolean;
  locked: boolean;
  isNewClaim: (claim: DoorClaim | null | undefined) => boolean;
  onOpenAllMessages: () => void;
  onToggleAsFriend: () => void;
  onToggleLock: () => void;
}

export function OwnerMenu({
  claims,
  lastSeen,
  asFriend,
  locked,
  isNewClaim,
  onOpenAllMessages,
  onToggleAsFriend,
  onToggleLock,
}: OwnerMenuProps) {
  const newCount = claims.filter(isNewClaim).length;
  const summaryText = !lastSeen
    ? `지금까지 ${claims.length}명이 메시지를 남겼어요.`
    : newCount > 0
      ? `지난 방문 이후 새로 쓰거나 고친 메시지가 ${newCount}개 있어요.`
      : '지난 방문 이후 새 메시지가 없어요.';

  return (
    <section className="owner" id="owner" aria-label="내 카드 관리">
      <h2>내 카드 관리</h2>
      <p id="o-new">{summaryText}</p>
      <div className="acts">
        {!asFriend && (
          <button
            className="btn"
            id="b-list"
            type="button"
            onClick={onOpenAllMessages}
          >
            메시지 모아 보기
          </button>
        )}
        <button
          className="btn alt"
          id="b-as"
          type="button"
          aria-pressed={asFriend}
          onClick={onToggleAsFriend}
        >
          {asFriend ? '내 화면으로 돌아가기' : '친구 화면 미리 보기'}
        </button>
        <button
          className="btn alt"
          id="b-lock"
          type="button"
          onClick={onToggleLock}
        >
          {locked ? '메시지 다시 받기' : '메시지 받기 마감'}
        </button>
      </div>
      <p className="otip">
        {locked
          ? '다시 받기를 누르면 친구들이 메시지를 남기거나 고칠 수 있어요.'
          : '친구는 로그인 없이 메시지를 남길 수 있어요.'}
      </p>
    </section>
  );
}

export function ShareCard({ url }: { url: string }) {
  const [result, setResult] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult('초대 링크를 복사했어요. 친구에게 보내 보세요.');
    } catch {
      setResult('주소를 직접 복사해 주세요.');
    }
  }
  return (
    <section className="owner" aria-label="친구 초대">
      <div className="row">
        <button className="btn" type="button" onClick={copy}>
          친구 초대 링크 복사하기
        </button>
        <a className="card-link" href={url}>
          친구용 카드 열기
        </a>
      </div>
      {result && <p role="status">{result}</p>}
      {result.startsWith('주소') && (
        <input
          aria-label="공유 링크"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
      )}
    </section>
  );
}
