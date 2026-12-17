import { getFontFamily } from '../constants';
import type { DoorClaim, MessageNote } from '../types';

interface GiftTagsSectionProps {
  extra: DoorClaim[];
  notes: Record<string, MessageNote>;
  canTag: boolean;
  isReadable: (claim: DoorClaim | null | undefined) => boolean;
  onOpenTagModal: (id?: string) => void;
}

export function GiftTagsSection({
  extra,
  notes,
  canTag,
  isReadable,
  onOpenTagModal,
}: GiftTagsSectionProps) {
  if (extra.length === 0 && !canTag) {
    return null;
  }

  const shown = extra.filter(isReadable);
  const hiddenCount = extra.length - shown.length;
  const tagNote =
    hiddenCount > 0
      ? `다른 친구들이 남긴 꼬리표 ${hiddenCount}개가 달려 있어요. 내용은 글을 쓴 친구와 카드를 만든 친구만 볼 수 있어요.`
      : '칸이 모두 찬 뒤에 남긴 메시지예요.';

  return (
    <section className="tags" id="tags">
      <h2>선물 꼬리표</h2>
      <p className="tagnote" id="tag-note">
        {tagNote}
      </p>
      <ul id="tag-list">
        {shown.map((claim) => {
          const note = notes[claim.id];
          if (!note) return null;
          return (
            <li
              key={claim.id}
              style={{
                fontFamily: getFontFamily(note.font),
                color: note.ink,
              }}
            >
              {note.text}
              <span className="by">{note.name || '이름 없음'}</span>
              <button
                type="button"
                className="danger"
                onClick={() => onOpenTagModal(claim.id)}
              >
                {claim.mine ? '내 꼬리표 열기' : '꼬리표 열기'}
              </button>
            </li>
          );
        })}
      </ul>
      {canTag && (
        <button
          className="btn alt"
          id="b-tag"
          type="button"
          style={{ marginTop: 'var(--s-12)' }}
          onClick={() => onOpenTagModal()}
        >
          꼬리표에 메시지 남기기
        </button>
      )}
    </section>
  );
}
