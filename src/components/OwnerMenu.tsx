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
      ? `지난번에 열어 본 뒤로 새 메시지가 ${newCount}개 들어왔어요. 초록색 표시가 붙은 칸을 확인해 보세요.`
      : '지난번에 열어 본 뒤로 새 메시지는 없어요.';

  return (
    <section className="owner" id="owner" aria-label="카드 주인 메뉴">
      <h2>카드 주인 메뉴</h2>
      <p id="o-new">{summaryText}</p>
      <div className="acts">
        {!asFriend && (
          <button
            className="btn"
            id="b-list"
            type="button"
            onClick={onOpenAllMessages}
          >
            모든 메시지 모아 보기
          </button>
        )}
        <button
          className="btn alt"
          id="b-as"
          type="button"
          aria-pressed={asFriend}
          onClick={onToggleAsFriend}
        >
          {asFriend ? '카드 주인 화면으로 돌아가기' : '친구 화면으로 보기'}
        </button>
        <button
          className="btn alt"
          id="b-lock"
          type="button"
          onClick={onToggleLock}
        >
          {locked ? '메시지 다시 받기' : '메시지 받기 마감하기'}
        </button>
      </div>
      <p className="otip">
        친구들에게 이 페이지 주소를 보내 주세요. 친구는 이메일 코드로 로그인한
        뒤 메시지를 남길 수 있어요. 이 메뉴는 카드 주인에게만 보여요.
      </p>
    </section>
  );
}
