import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ActionBar } from './components/ActionBar';
import { AdventHouse } from './components/AdventHouse';
import { AccountFooter, AuthSection } from './components/AuthSection';
import { CardModal } from './components/CardModal';
import { GiftTagsSection } from './components/GiftTagsSection';
import { Header } from './components/Header';
import { OwnerMenu } from './components/OwnerMenu';
import { DOOR_LAYOUTS, getTodayAdventDay } from './constants';
import { useAdventCard } from './hooks/useAdventCard';
import type { ModalTarget } from './types';
import './styles.css';

function App() {
  const card = useAdventCard();
  const [target, setTarget] = useState<ModalTarget>(null);
  const doors = useRef<Record<number, HTMLButtonElement | null>>({});
  const auth = useRef<HTMLElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  function selectDoor(day: number) {
    window.clearTimeout(timer.current);
    if (card.opened.has(day)) {
      setTarget(day);
      return;
    }
    card.openDoor(day);
    timer.current = window.setTimeout(() => setTarget(day), 560);
  }

  return (
    <main>
      <Header />
      <AdventHouse
        {...card}
        today={getTodayAdventDay()}
        onSelectDoor={selectDoor}
        setDoorRef={(day, element) => { doors.current[day] = element; }}
      />
      <ActionBar
        totalCount={card.claims.length}
        hasMyDoor={Boolean(card.mineClaim?.door)}
        allOpen={card.opened.size >= DOOR_LAYOUTS.length}
        status={card.status}
        onOpenMyDoor={() => {
          const day = card.mineClaim?.door;
          if (!day) return;
          doors.current[day]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          selectDoor(day);
        }}
        onToggleAll={() => {
          window.clearTimeout(timer.current);
          card.toggleAllDoors();
        }}
      />
      {!card.uid && (
        <AuthSection
          sectionRef={auth}
          emailInputRef={email}
          initialEmail={card.email}
          onSendOtp={card.sendOtp}
          onVerifyOtp={card.verifyOtp}
        />
      )}
      <GiftTagsSection
        {...card}
        canTag={card.canWrite && card.freeDoorsCount === 0 && !card.mineClaim}
        onOpenTagModal={() => setTarget(0)}
      />
      {card.isOwner && (
        <OwnerMenu
          {...card}
          onOpenAllMessages={() => setTarget(-1)}
          onToggleAsFriend={card.toggleAsFriend}
          onToggleLock={card.toggleLock}
        />
      )}
      {card.uid && <AccountFooter email={card.email} onSignOut={card.signOut} />}
      <CardModal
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
        onGoLogin={() => {
          setTarget(null);
          auth.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          email.current?.focus({ preventScroll: true });
        }}
      />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
