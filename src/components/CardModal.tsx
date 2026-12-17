import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import {
  DOOR_LAYOUTS,
  FONTS,
  getFontFamily,
  getFormFontSize,
  INK_COLORS,
  INKS,
  isGothicFont,
} from '../constants';
import type {
  DoorClaim,
  IconKind,
  MessageNote,
  ModalTarget,
  SaveMessageInput,
} from '../types';
import { DoorIcon } from './Icons';

interface CardModalProps {
  target: ModalTarget;
  tagId?: string;
  opened: Set<number>;
  byDoor: Record<number, DoorClaim>;
  claims: DoorClaim[];
  notes: Record<string, MessageNote>;
  mineClaim: DoorClaim | null;
  myNote: MessageNote | null;
  loaded: boolean;
  locked: boolean;
  isOwner: boolean;
  canWrite: boolean;
  isReadable: (claim: DoorClaim | null | undefined) => boolean;
  isNewClaim: (claim: DoorClaim | null | undefined) => boolean;
  onSave: (
    input: SaveMessageInput
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  onRemove: (id: string) => Promise<{ ok: boolean; errorMessage?: string }>;
  onClose: () => void;
  onShutDoor: (day: number) => void;
}

export function CardModal({
  target,
  tagId,
  opened,
  byDoor,
  claims,
  notes,
  mineClaim,
  myNote,
  loaded,
  locked,
  isOwner,
  canWrite,
  isReadable,
  isNewClaim,
  onSave,
  onRemove,
  onClose,
  onShutDoor,
}: CardModalProps) {
  const [editing, setEditing] = useState<boolean>(false);
  const [text, setText] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [selectedFont, setSelectedFont] = useState<string>(FONTS[0].family);
  const [selectedInk, setSelectedInk] = useState<string>(INK_COLORS[0]);
  const [formError, setFormError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copyButtonText, setCopyButtonText] =
    useState<string>('메시지 모두 복사하기');

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const myNoteRef = useRef<MessageNote | null>(myNote);
  const mineClaimRef = useRef<DoorClaim | null>(mineClaim);

  myNoteRef.current = myNote;
  mineClaimRef.current = mineClaim;

  const populateFormDefaults = (isEditingMode: boolean) => {
    const currentMyNote = myNoteRef.current;
    const currentMineClaim = mineClaimRef.current;
    if (
      (isEditingMode && currentMyNote) ||
      (currentMineClaim && currentMyNote)
    ) {
      setText(currentMyNote.text);
      setName(currentMyNote.name);
      setSelectedFont(currentMyNote.font);
      setSelectedInk(currentMyNote.ink);
    } else {
      setText('');
      setName('');
      setSelectedFont(FONTS[0].family);
      setSelectedInk(INK_COLORS[0]);
    }
    setFormError('');
    setDeleteId(null);
    setCopyButtonText('메시지 모두 복사하기');
  };

  useEffect(() => {
    if (target === null) {
      setText('');
      setName('');
      setEditing(false);
      return;
    }

    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setEditing(false);
    populateFormDefaults(false);

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [target]);

  useEffect(() => {
    if (target === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        const controls = document.querySelectorAll<HTMLElement>(
          '#modal :is(button, input, textarea):enabled'
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  });

  const allNotes = useMemo(() => {
    return [...claims]
      .sort((a, b) => (a.door || 99) - (b.door || 99) || a.at - b.at)
      .filter((claim) => Boolean(notes[claim.id]))
      .map((claim) => ({ claim, note: notes[claim.id] }));
  }, [claims, notes]);

  if (target === null) {
    return null;
  }

  const handleDismiss = () => {
    onClose();
    window.setTimeout(() => {
      lastFocusRef.current?.focus?.();
    }, 0);
  };

  const handleStartEdit = () => {
    setEditing(true);
    populateFormDefaults(true);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setFormError('');
    setDeleteId(null);
  };

  const tag = tagId
    ? claims.find((c) => c.id === tagId && c.door === 0)
    : mineClaim;
  const currentClaim =
    target > 0 ? byDoor[target] : target === 0 && tag?.door === 0 ? tag : null;
  const conflict = Boolean(
    target > 0 &&
    currentClaim &&
    !currentClaim.mine &&
    (text || name) &&
    !mineClaim
  );

  const delArm = currentClaim?.id === deleteId;
  const handleDelete = async () => {
    if (!currentClaim || saving) return;
    if (!delArm) {
      setDeleteId(currentClaim.id);
      return;
    }
    setSaving(true);
    const res = await onRemove(currentClaim.id);
    setSaving(false);
    setDeleteId(null);
    if (res.ok) {
      handleDismiss();
    } else if (res.errorMessage) {
      setFormError(res.errorMessage);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedText = text.trim();
    const trimmedName = name.trim();

    if (!trimmedText) {
      setFormError('메시지를 적어 주세요.');
      return;
    }
    if (!trimmedName) {
      setFormError('보내는 사람 이름을 적어 주세요.');
      return;
    }
    if (target > 0 && byDoor[target] && !byDoor[target].mine) {
      setFormError(
        '방금 다른 친구가 이 칸을 골랐어요. 다른 빈 칸을 골라 주세요.'
      );
      return;
    }

    const doorToSave = editing && mineClaim ? mineClaim.door : target;
    setSaving(true);
    setFormError('');
    const res = await onSave({
      door: doorToSave,
      text: trimmedText,
      name: trimmedName,
      ink: selectedInk,
      font: selectedFont,
    });
    setSaving(false);

    if (res.ok) {
      setText('');
      setEditing(false);
      setDeleteId(null);
    } else if (res.errorMessage) {
      setFormError(res.errorMessage);
    }
  };

  const handleCopyAll = async () => {
    const formatted = allNotes
      .map(
        ({ claim, note }) =>
          `[${claim.door ? `${claim.door}일 칸` : '선물 꼬리표'}] ${note.name || '이름 없음'}\n${note.text}`
      )
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopyButtonText('복사했어요');
    } catch {
      setCopyButtonText('복사하지 못했어요. 목록을 길게 눌러 복사해 주세요.');
    }
  };

  const layout =
    target > 0 ? DOOR_LAYOUTS.find((x) => x.day === target) : undefined;
  const headerIcon: IconKind =
    target <= 0 ||
    !layout ||
    layout.icon === 'scene' ||
    layout.icon === 'lights'
      ? 'gift'
      : layout.icon;
  const headerTitle =
    target > 0 ? `${target}일 칸` : target < 0 ? '모든 메시지' : '선물 꼬리표';

  const showCloser = target > 0 && opened.has(target);

  // Determine modal mode & subtitle
  const isAllMode = target < 0;
  const isOccupiedView =
    !isAllMode && !conflict && Boolean(currentClaim && !editing);
  const isOccupiedReadable = isOccupiedView && isReadable(currentClaim);
  const occupiedNote =
    isOccupiedReadable && currentClaim ? notes[currentClaim.id] : null;
  const missingTag = Boolean(tagId && !currentClaim);
  const isFormMode = !isAllMode && !isOccupiedView && !missingTag && canWrite;
  const isUnavailable = !isAllMode && !isOccupiedView && !isFormMode;

  let subtitle = '';
  if (isAllMode) {
    subtitle = allNotes.length
      ? `${allNotes.length}개의 메시지를 칸 순서대로 모았어요.`
      : '아직 도착한 메시지가 없어요.';
  } else if (isOccupiedView) {
    if (isOccupiedReadable && currentClaim && occupiedNote) {
      subtitle = currentClaim.mine
        ? '내가 남긴 메시지예요.'
        : `${occupiedNote.name || '이름 없는 친구'}님이 남긴 메시지예요.`;
    }
  } else if (isFormMode) {
    subtitle = editing
      ? '메시지를 고친 뒤 저장해 주세요.'
      : isOwner
        ? '내 카드에 직접 남긴 메시지는 나만 볼 수 있어요.'
        : '나와 카드를 만든 친구만 볼 수 있어요. 고치려면 이 브라우저에서 다시 열어 주세요.';
  }

  const emptyStatusText = !loaded
    ? '메시지를 불러오고 있어요.'
    : locked
      ? '이 카드는 메시지 작성이 마감됐어요.'
      : '아직 이 카드에 메시지를 남길 수 없어요.';

  const showMoveBanner = Boolean(!editing && mineClaim && myNote);
  const moveBannerText =
    mineClaim && mineClaim.door
      ? `${mineClaim.door}일 칸에 남긴 메시지가 있어요. 이 칸으로 옮기면 ${mineClaim.door}일 칸은 빈 칸이 돼요.`
      : '꼬리표에 남긴 메시지를 이 칸으로 옮길 수 있어요.';

  const saveButtonLabel =
    editing && myNote
      ? '고친 내용 저장하기'
      : mineClaim && myNote
        ? target
          ? '이 칸으로 옮기기'
          : '꼬리표로 옮기기'
        : target
          ? '이 칸에 메시지 남기기'
          : '꼬리표에 메시지 남기기';

  return (
    <div
      id="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="m-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleDismiss();
        }
      }}
    >
      <div className="sheet">
        <button
          ref={closeBtnRef}
          className="x"
          id="m-x"
          type="button"
          aria-label="닫기"
          onClick={handleDismiss}
        >
          ×
        </button>
        <h3 id="m-title">
          <DoorIcon kind={headerIcon} />
          <span>{headerTitle}</span>
        </h3>
        <p className="sub" id="m-sub">
          {subtitle}
        </p>

        {/* Occupied door view */}
        {isOccupiedView &&
          isOccupiedReadable &&
          currentClaim &&
          occupiedNote && (
            <div id="m-view">
              <div
                className="note"
                id="m-note"
                style={{
                  fontFamily: getFontFamily(occupiedNote.font),
                  fontSize: isGothicFont(occupiedNote.font)
                    ? '20px'
                    : undefined,
                  color: occupiedNote.ink,
                }}
              >
                <span id="m-text">{occupiedNote.text}</span>
                <span className="by" id="m-by">
                  {occupiedNote.name || '이름 없음'}
                </span>
              </div>
              {currentClaim.mine && canWrite && (
                <div className="row" id="m-own">
                  <button
                    className="btn"
                    id="m-edit"
                    type="button"
                    onClick={handleStartEdit}
                  >
                    메시지 고치기
                  </button>
                  <button
                    className="danger"
                    id="m-del"
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                  >
                    {delArm ? '한 번 더 누르면 지워져요' : '메시지 지우기'}
                  </button>
                </div>
              )}
              {isOwner && !currentClaim.mine && (
                <div className="row" id="m-mod">
                  <button
                    className="danger"
                    id="m-moddel"
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                  >
                    {delArm ? '한 번 더 누르면 지워져요' : '이 메시지 지우기'}
                  </button>
                </div>
              )}
              {formError && (
                <p className="msg" role="alert">
                  {formError}
                </p>
              )}
            </div>
          )}

        {/* Occupied by another friend (private) */}
        {isOccupiedView && !isOccupiedReadable && (
          <p id="m-empty">
            이미 다른 친구가 메시지를 남긴 칸이에요. 다른 빈 칸을 골라 주세요.
          </p>
        )}

        {isUnavailable && (
          <p id="m-empty">
            {missingTag
              ? '이미 삭제되거나 다른 칸으로 옮겨진 꼬리표예요.'
              : emptyStatusText}
          </p>
        )}

        {/* Create / Edit / Move message form */}
        {isFormMode && (
          <form id="m-form" onSubmit={handleSubmit}>
            {showMoveBanner && (
              <p className="info" id="m-info">
                {moveBannerText}
              </p>
            )}
            <label htmlFor="f-text">메시지</label>
            <textarea
              ref={textareaRef}
              id="f-text"
              maxLength={240}
              placeholder="올해 고마웠던 순간을 적어 보세요"
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{
                fontFamily: getFontFamily(selectedFont),
                fontSize: getFormFontSize(selectedFont),
                color: selectedInk,
              }}
            />
            <label htmlFor="f-name">보내는 사람</label>
            <input
              type="text"
              id="f-name"
              maxLength={24}
              placeholder="이름이나 별명"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label>글씨체</label>
            <div
              className="chips fonts"
              id="f-font"
              role="group"
              aria-label="글씨체"
            >
              {FONTS.map((font) => (
                <button
                  key={font.family}
                  aria-pressed={selectedFont === font.family}
                  type="button"
                  className={selectedFont === font.family ? 'on' : undefined}
                  style={{ fontFamily: getFontFamily(font.family) }}
                  onClick={() => setSelectedFont(font.family)}
                >
                  {font.label}
                </button>
              ))}
            </div>
            <label>펜 색</label>
            <div className="chips" id="f-ink" role="group" aria-label="펜 색">
              {INKS.map((ink) => (
                <button
                  key={ink.color}
                  aria-pressed={selectedInk === ink.color}
                  type="button"
                  className={`ink${selectedInk === ink.color ? ' on' : ''}`}
                  style={{ '--c': ink.color } as CSSProperties}
                  aria-label={ink.label}
                  onClick={() => setSelectedInk(ink.color)}
                />
              ))}
            </div>
            <p className="msg" id="f-msg" role="alert">
              {formError ||
                (conflict
                  ? '다른 친구가 이 칸을 골랐어요. 메시지를 복사한 뒤 다른 칸을 골라 주세요.'
                  : '')}
            </p>
            <div className="row">
              <button
                className="btn"
                type="submit"
                id="f-save"
                disabled={saving}
              >
                {saveButtonLabel}
              </button>
              {editing && (
                <button
                  className="danger"
                  type="button"
                  id="f-cancel"
                  onClick={handleCancelEdit}
                >
                  취소
                </button>
              )}
            </div>
          </form>
        )}

        {/* Owner: All messages list */}
        {isAllMode && (
          <div id="m-all">
            <ol className="all" id="m-list">
              {allNotes.map(({ claim, note }) => (
                <li
                  key={claim.id}
                  style={{
                    fontFamily: getFontFamily(note.font),
                    color: note.ink,
                    fontSize: isGothicFont(note.font) ? '16px' : undefined,
                  }}
                >
                  <small>
                    {claim.door ? `${claim.door}일 칸` : '선물 꼬리표'}{' '}
                    {note.name || '이름 없음'}
                    {isNewClaim(claim) ? ' (새 메시지)' : ''}
                  </small>
                  {note.text}
                </li>
              ))}
            </ol>
            {allNotes.length > 0 && (
              <div className="row">
                <button
                  className="btn"
                  id="m-copy"
                  type="button"
                  onClick={handleCopyAll}
                >
                  {copyButtonText}
                </button>
              </div>
            )}
          </div>
        )}

        {showCloser && (
          <div className="row closer" id="m-closer">
            <button
              className="btn alt"
              id="m-shut"
              type="button"
              onClick={() => onShutDoor(target)}
            >
              문 닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
