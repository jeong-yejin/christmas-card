import type React from 'react';
import { DOOR_LAYOUTS, SHADES } from '../constants';
import type { DoorClaim, MessageNote } from '../types';
import { DoorIcon, SparkIcon } from './Icons';

interface AdventHouseProps {
  preview?: boolean;
  today: number;
  opened: Set<number>;
  byDoor: Record<number, DoorClaim>;
  notes: Record<string, MessageNote>;
  isReadable: (claim: DoorClaim | null | undefined) => boolean;
  isNewClaim: (claim: DoorClaim | null | undefined) => boolean;
  onSelectDoor: (day: number) => void;
  setDoorRef?: (day: number, element: HTMLButtonElement | null) => void;
}

export function AdventHouse({
  preview = false,
  today,
  opened,
  byDoor,
  notes,
  isReadable,
  isNewClaim,
  onSelectDoor,
  setDoorRef,
}: AdventHouseProps) {
  return (
    <section className="house" aria-label="어드벤트 캘린더">
      <div className="roof-area">
        <svg
          className="roof"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon
            points="300,4 597,200 3,200"
            fill="#e3303b"
            stroke="#3a1214"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </svg>
        <div className="plaque" aria-hidden="true">
          <span className="snow" />
          <small>DEC</small>
          <div className="big">25</div>
          <span className="th">TH</span>
          <span className="tag">CHRISTMAS GIFT</span>
        </div>
      </div>
      <div className="body" id="grid">
        {DOOR_LAYOUTS.map((layout, index) => {
          const { day, col, row, colSpan, rowSpan, icon } = layout;
          const claim = byDoor[day];
          const readable = isReadable(claim);
          const note = claim ? notes[claim.id] : undefined;
          const label = !claim
            ? '빈 칸'
            : readable
              ? note?.name || '이름 없음'
              : '메시지 있음';

          const isOpen = opened.has(day);
          const isMine = Boolean(claim?.mine);
          const isNew = isNewClaim(claim);

          const classNames = [
            'door',
            colSpan > 1 && rowSpan === 1 ? 'wide' : '',
            rowSpan > 1 && colSpan === 1 ? 'tall' : '',
            day === 24 ? 'big scene' : '',
            day === today ? 'today' : '',
            isOpen ? 'open' : '',
            isMine ? 'mine' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const statusDesc = claim
            ? claim.mine
              ? '내 메시지'
              : readable
                ? `${label}의 메시지`
                : '다른 친구의 메시지'
            : '빈 칸';
          const ariaLabel = preview
            ? `${day}일 문 ${isOpen ? '닫기' : '열기'}`
            : `${day}일 칸, ${statusDesc}${isOpen ? ', 열림' : ''}`;

          const flapStyle = {
            '--c': SHADES[index % SHADES.length],
          } as React.CSSProperties;

          return (
            <button
              key={day}
              ref={(el) => setDoorRef?.(day, el)}
              type="button"
              className={classNames}
              data-n={day}
              style={{
                gridArea: `${row}/${col}/span ${rowSpan}/span ${colSpan}`,
              }}
              aria-label={ariaLabel}
              aria-expanded={preview ? isOpen : undefined}
              onClick={() => onSelectDoor(day)}
            >
              <span
                className={`cell${!claim && !preview ? ' empty' : ''}`}
                data-cell
              >
                <DoorIcon kind={icon} />
                {!preview && <span className="nm">{label}</span>}
              </span>
              <span className="flap" style={flapStyle}>
                <span className="num">{day}</span>
                {index % 3 === 0 && <SparkIcon />}
                {claim && <span className="mark" />}
              </span>
              {isNew && <span className="new">새 메시지</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
