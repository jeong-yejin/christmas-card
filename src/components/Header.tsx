export function Header({
  owner = false,
  preview = false,
  locked = false,
}: {
  owner?: boolean;
  preview?: boolean;
  locked?: boolean;
}) {
  return (
    <header>
      <svg
        className="deco"
        style={
          preview
            ? { right: 0, top: '40%', width: '9%' }
            : { right: 0, top: 0, width: '8%' }
        }
        viewBox="0 0 60 60"
        aria-hidden="true"
      >
        <g stroke="#11743f" strokeWidth="4" strokeLinecap="round">
          <path d="M30 4v52M4 30h52M11.6 11.6l36.8 36.8M48.4 11.6L11.6 48.4M18 6l24 48M42 6L18 54M6 18l48 24M6 42l48-24" />
        </g>
      </svg>
      <svg
        className="deco"
        style={
          preview
            ? { right: '1%', top: 0, width: '6%' }
            : { right: '8%', top: '35%', width: '5%' }
        }
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          d="M10 0Q11 9 20 10 11 11 10 20 9 11 0 10 9 9 10 0Z"
          fill="#e3303b"
        />
      </svg>
      <svg
        className="deco"
        style={{
          left: 'calc(-1 * var(--s-6))',
          top: 'var(--s-6)',
          width: preview ? '7%' : 30,
        }}
        viewBox="0 0 30 40"
        aria-hidden="true"
      >
        <path
          d="M24 4C10 8 6 20 10 30c2 5 8 6 12 4"
          fill="none"
          stroke="#11743f"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      <h1>
        <span className="a">크리스마스</span>
        <span className="b">선물 배달</span>
      </h1>
      <div className="yr">
        <span>2026</span>
        <i />
        <span>친구들과 함께 쓰는 카드</span>
      </div>
      <p className="lead">
        {preview
          ? '문을 눌러 안에 숨은 선물을 찾아보세요.'
          : locked
            ? owner
              ? '메시지 받기를 마감했어요. 내 카드 관리에서 다시 받을 수 있어요.'
              : '메시지 작성이 마감됐어요. 남긴 메시지는 작성한 브라우저에서 확인할 수 있어요.'
            : owner
              ? '초대 링크를 보내면 친구들이 이 카드에 메시지를 남길 수 있어요.'
              : '빈 칸을 골라 메시지를 남겨 보세요. 나와 카드를 만든 친구만 볼 수 있어요.'}
      </p>
    </header>
  );
}
