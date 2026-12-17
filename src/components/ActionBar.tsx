interface ActionBarProps {
  totalCount: number;
  hasMyDoor: boolean;
  allOpen: boolean;
  status: string;
  onOpenMyDoor: () => void;
  onToggleAll: () => void;
}

export function ActionBar({
  totalCount,
  hasMyDoor,
  allOpen,
  status,
  onOpenMyDoor,
  onToggleAll,
}: ActionBarProps) {
  return (
    <>
      <div className="bar">
        <div className="count" id="count" aria-live="polite">
          <b>{totalCount}</b>명이 메시지를 남겼어요
        </div>
        <div className="acts">
          {hasMyDoor && (
            <button
              className="btn alt"
              id="b-mine"
              type="button"
              onClick={onOpenMyDoor}
            >
              내 메시지 보기
            </button>
          )}
          <button
            className="btn"
            id="b-all"
            type="button"
            onClick={onToggleAll}
          >
            {allOpen ? '모든 문 닫기' : '모든 문 열기'}
          </button>
        </div>
      </div>
      <p className="status" id="status" role="status">
        {status}
      </p>
    </>
  );
}
