import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ActionBar } from './components/ActionBar';
import { AdventHouse } from './components/AdventHouse';
import { AccountFooter, AuthSection } from './components/AuthSection';
import { CardModal } from './components/CardModal';
import { GiftTagsSection } from './components/GiftTagsSection';
import { Header } from './components/Header';
import { OwnerMenu, ShareCard } from './components/OwnerMenu';
import { DOOR_LAYOUTS, getTodayAdventDay } from './constants';
import { useAdventCard } from './hooks/useAdventCard';
import type { ModalTarget } from './types';
import { ownerPage } from './config';
import './styles.css';

function CalendarPreview() {
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  return (
    <AdventHouse
      preview
      today={getTodayAdventDay()}
      opened={opened}
      byDoor={{}}
      notes={{}}
      isReadable={() => false}
      isNewClaim={() => false}
      onSelectDoor={(day) => {
        setOpened((prev) => {
          const next = new Set(prev);
          if (next.has(day)) next.delete(day);
          else next.add(day);
          return next;
        });
      }}
    />
  );
}

function App() {
  const card = useAdventCard();
  const [target, setTarget] = useState<ModalTarget>(null);
  const [tagId, setTagId] = useState<string>();
  const doors = useRef<Record<number, HTMLButtonElement | null>>({});
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setTarget(null);
    return () => window.clearTimeout(timer.current);
  }, [ownerPage ? card.uid : null]);

  function selectDoor(day: number) {
    window.clearTimeout(timer.current);
    if (card.opened.has(day)) {
      setTarget(day);
      return;
    }
    card.openDoor(day);
    timer.current = window.setTimeout(() => setTarget(day), 560);
  }

  if (ownerPage && !card.isOwner) {
    return (
      <main className="welcome">
        <div className="welcome-intro">
          <Header owner preview />
          {!card.loaded ? (
            <p role="status">{card.status}</p>
          ) : card.uid ? (
            <>
              <p role="status">{card.status}</p>
              <AccountFooter email={card.email} onSignOut={card.signOut} />
            </>
          ) : (
            <AuthSection
              onSignIn={card.signInWithGoogle}
              status={card.status}
            />
          )}
        </div>
        <CalendarPreview />
      </main>
    );
  }

  if (!ownerPage && card.loaded && !card.hasCard) {
    return (
      <main>
        <p role="status">{card.status}</p>
        <a className="card-link" href="?owner=1">
          내 카드로 가기
        </a>
      </main>
    );
  }

  return (
    <main>
      <Header owner={card.isOwner} locked={card.locked} />
      {card.isOwner && <ShareCard url={card.shareUrl} />}
      <AdventHouse
        {...card}
        today={getTodayAdventDay()}
        onSelectDoor={selectDoor}
        setDoorRef={(day, element) => {
          doors.current[day] = element;
        }}
      />
      <ActionBar
        totalCount={card.claims.length}
        hasMyDoor={Boolean(card.mineClaim?.door)}
        allOpen={card.opened.size >= DOOR_LAYOUTS.length}
        status={card.status}
        onOpenMyDoor={() => {
          const day = card.mineClaim?.door;
          if (!day) return;
          doors.current[day]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          selectDoor(day);
        }}
        onToggleAll={() => {
          window.clearTimeout(timer.current);
          card.toggleAllDoors();
        }}
      />
      <GiftTagsSection
        {...card}
        canTag={card.canWrite && card.freeDoorsCount === 0 && !card.mineClaim}
        onOpenTagModal={(id) => {
          window.clearTimeout(timer.current);
          setTagId(id);
          setTarget(0);
        }}
      />
      {card.isOwner && (
        <OwnerMenu
          {...card}
          onOpenAllMessages={() => {
            window.clearTimeout(timer.current);
            setTarget(-1);
          }}
          onToggleAsFriend={card.toggleAsFriend}
          onToggleLock={card.toggleLock}
        />
      )}
      {card.isOwner && (
        <AccountFooter email={card.email} onSignOut={card.signOut} />
      )}
      {!ownerPage && (
        <a className="card-link" href="?owner=1">
          내 카드로 가기
        </a>
      )}
      <CardModal
        key={ownerPage ? card.uid : null}
        tagId={target === 0 ? tagId : undefined}
        {...card}
        target={target}
        onSave={card.saveMessage}
        onRemove={card.removeMessage}
        onClose={() => setTarget(null)}
        onShutDoor={(day) => {
          card.closeDoor(day);
          setTarget(null);
          doors.current[day]?.focus();
        }}
      />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
