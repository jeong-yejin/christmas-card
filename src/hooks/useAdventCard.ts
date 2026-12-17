import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { CONFIG, getSupabaseClient } from '../config';
import { cleanNote, DOOR_LAYOUTS, type RawMessageRow } from '../constants';
import type { DoorClaim, MessageNote, SaveMessageInput } from '../types';

const CONFIG_ERROR = 'Supabase 설정이 필요해요. 환경 변수에 프로젝트 주소와 공개 키를 넣어 주세요.';
const OPENED_STORAGE_KEY = `advent-open-${CONFIG.card}`;
const SEEN_STORAGE_KEY = `advent-seen-${CONFIG.card}`;

interface CardDoorRpcRow {
  id: string;
  door: number | string | null;
  created_at: string | null;
  updated_at: string | null;
  mine: boolean | null;
}

const readInitialOpened = (): Set<number> => {
  try {
    const raw = localStorage.getItem(OPENED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.map((item) => Number(item)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 24)
      );
    }
  } catch {
    // Ignore storage access errors
  }
  return new Set();
};

const persistOpened = (opened: Set<number>): void => {
  try {
    localStorage.setItem(OPENED_STORAGE_KEY, JSON.stringify([...opened]));
  } catch {
    // Ignore storage access errors
  }
};

export function useAdventCard() {
  const [opened, setOpened] = useState<Set<number>>(readInitialOpened);
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState<string>('');
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [asFriend, setAsFriend] = useState<boolean>(false);
  const [locked, setLocked] = useState<boolean>(false);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [cardOk, setCardOk] = useState<boolean>(false);
  const [claims, setClaims] = useState<DoorClaim[]>([]);
  const [notes, setNotes] = useState<Record<string, MessageNote>>({});
  const [lastSeen, setLastSeen] = useState<number>(0);
  const [status, setStatus] = useState<string>('메시지를 불러오고 있어요.');

  const uidRef = useRef<string | null>(null);
  const cardOkRef = useRef<boolean>(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const load = useCallback(async (overrideUid?: string | null) => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const activeUid = overrideUid !== undefined ? overrideUid : uidRef.current;

    const [doorsRes, messagesRes] = await Promise.all([
      sb.rpc('card_doors', { c: CONFIG.card }),
      activeUid
        ? sb
            .from('messages')
            .select('id,door,text,name,ink,font')
            .eq('card_id', CONFIG.card)
        : Promise.resolve({ data: [] as RawMessageRow[], error: null }),
    ]);

    if (doorsRes.error) {
      setStatus('메시지를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.');
      return;
    }

    const nextClaims: DoorClaim[] = ((doorsRes.data as CardDoorRpcRow[] | null) || []).map(
      (row) => ({
        id: row.id,
        door: Number(row.door) || 0,
        at: row.created_at ? Date.parse(row.created_at) || 0 : 0,
        edited: row.updated_at ? Date.parse(row.updated_at) || 0 : 0,
        mine: Boolean(row.mine),
      })
    );

    const nextNotes: Record<string, MessageNote> = {};
    ((messagesRes.data as RawMessageRow[] | null) || []).forEach((row) => {
      nextNotes[row.id] = cleanNote(row);
    });

    setClaims(nextClaims);
    setNotes(nextNotes);
    setLoaded(true);
  }, []);

  const onAuth = useCallback(
    async (session: Session | null) => {
      const sb = getSupabaseClient();
      if (!sb) return;

      const nextUid = session?.user?.id || null;
      uidRef.current = nextUid;
      setUid(nextUid);
      if (session?.user?.email) {
        setEmail(session.user.email);
      }

      const cardRes = await sb
        .from('cards')
        .select('owner_id,locked')
        .eq('id', CONFIG.card)
        .maybeSingle();

      if (cardRes.error || !cardRes.data) {
        cardOkRef.current = false;
        setCardOk(false);
        setIsOwner(false);
        setStatus('카드를 찾지 못했어요. 받은 주소가 맞는지 확인해 주세요.');
        return;
      }

      const ownerFlag = Boolean(nextUid && cardRes.data.owner_id === nextUid);
      const lockedFlag = Boolean(cardRes.data.locked);

      cardOkRef.current = true;
      setCardOk(true);
      setIsOwner(ownerFlag);
      setLocked(lockedFlag);
      setAsFriend(false);

      let seenTimestamp = 0;
      try {
        seenTimestamp = Number(localStorage.getItem(SEEN_STORAGE_KEY)) || 0;
      } catch {
        // Ignore storage errors
      }

      if (nextUid) {
        const seenRes = await sb
          .from('card_seen')
          .select('seen_at')
          .eq('card_id', CONFIG.card)
          .maybeSingle();
        if (seenRes.data?.seen_at) {
          seenTimestamp = Math.max(
            seenTimestamp,
            Date.parse(seenRes.data.seen_at) || 0
          );
        }
      }
      setLastSeen(seenTimestamp);

      await load(nextUid);

      try {
        localStorage.setItem(SEEN_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      if (nextUid) {
        void sb
          .from('card_seen')
          .upsert({
            card_id: CONFIG.card,
            user_id: nextUid,
            seen_at: new Date().toISOString(),
          })
          .then(() => {});
      }

      setStatus(
        ownerFlag
          ? '카드 주인이라 모든 메시지를 볼 수 있어요.'
          : lockedFlag
            ? '메시지 받기가 마감된 카드예요.'
            : nextUid
              ? ''
              : '로그인하면 메시지를 남길 수 있어요.'
      );

      if (channelRef.current) {
        void sb.removeChannel(channelRef.current);
      }
      channelRef.current = sb
        .channel(`msgs-${CONFIG.card}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `card_id=eq.${CONFIG.card}`,
          },
          () => {
            void load();
          }
        )
        .subscribe();
    },
    [load]
  );

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      setLoaded(true);
      setStatus(CONFIG_ERROR);
      return;
    }

    let cancelled = false;

    void sb.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled) {
        void onAuth(session);
      }
    });

    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, session) => {
      const nextUid = session?.user?.id || null;
      if (nextUid !== uidRef.current) {
        window.setTimeout(() => {
          if (!cancelled) {
            void onAuth(session);
          }
        }, 0);
      }
    });

    const intervalId = window.setInterval(() => {
      if (!document.hidden && cardOkRef.current) {
        void load();
      }
    }, 20000);

    const handleVisibilityChange = () => {
      if (!document.hidden && cardOkRef.current) {
        void load();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      subscription.unsubscribe();
      if (channelRef.current) {
        void sb.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [load, onAuth]);

  const { byDoor, extra } = useMemo(() => {
    const map: Record<number, DoorClaim> = {};
    const overflow: DoorClaim[] = [];
    claims.forEach((claim) => {
      if (claim.door >= 1 && !map[claim.door]) {
        map[claim.door] = claim;
      } else {
        overflow.push(claim);
      }
    });
    return { byDoor: map, extra: overflow };
  }, [claims]);

  const freeDoorsCount = 24 - Object.keys(byDoor).length;
  const canWrite = Boolean(uid && cardOk && !locked);
  const mineClaim = useMemo(
    () => claims.find((claim) => claim.mine) ?? null,
    [claims]
  );
  const myNote = mineClaim ? (notes[mineClaim.id] ?? null) : null;

  const isReadable = useCallback(
    (claim: DoorClaim | null | undefined): boolean =>
      Boolean(
        claim && notes[claim.id] && (claim.mine || (isOwner && !asFriend))
      ),
    [notes, isOwner, asFriend]
  );

  const isNewClaim = useCallback(
    (claim: DoorClaim | null | undefined): boolean =>
      Boolean(
        claim &&
          lastSeen > 0 &&
          !claim.mine &&
          Math.max(claim.at, claim.edited) > lastSeen
      ),
    [lastSeen]
  );

  const openDoor = useCallback((day: number) => {
    setOpened((prev) => {
      if (prev.has(day)) return prev;
      const next = new Set(prev);
      next.add(day);
      persistOpened(next);
      return next;
    });
  }, []);

  const closeDoor = useCallback((day: number) => {
    setOpened((prev) => {
      if (!prev.has(day)) return prev;
      const next = new Set(prev);
      next.delete(day);
      persistOpened(next);
      return next;
    });
  }, []);

  const toggleAllDoors = useCallback(() => {
    setOpened((prev) => {
      const next =
        prev.size >= 24
          ? new Set<number>()
          : new Set<number>(DOOR_LAYOUTS.map((item) => item.day));
      persistOpened(next);
      return next;
    });
  }, []);

  const saveMessage = useCallback(
    async (
      input: SaveMessageInput
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const sb = getSupabaseClient();
      if (!sb || !uid) {
        return {
          ok: false,
          errorMessage: '메시지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
        };
      }

      const { error } = await sb.from('messages').upsert(
        {
          card_id: CONFIG.card,
          user_id: uid,
          ...input,
        },
        { onConflict: 'card_id,user_id' }
      );

      if (error) {
        const errorMessage =
          error.code === '23505'
            ? '방금 다른 친구가 이 칸을 골랐어요. 다른 빈 칸을 골라 주세요.'
            : error.code === '42501'
              ? '카드 주인이 메시지 받기를 마감해서 저장하지 못했어요.'
              : '메시지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        await load();
        return { ok: false, errorMessage };
      }

      if (input.door > 0) {
        openDoor(input.door);
      }
      await load();
      return { ok: true };
    },
    [load, openDoor, uid]
  );

  const removeMessage = useCallback(
    async (id: string): Promise<{ ok: boolean; errorMessage?: string }> => {
      const sb = getSupabaseClient();
      if (!sb) {
        return {
          ok: false,
          errorMessage: '메시지를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.',
        };
      }

      const { error } = await sb.from('messages').delete().eq('id', id);
      if (error) {
        return {
          ok: false,
          errorMessage: '메시지를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.',
        };
      }

      await load();
      return { ok: true };
    },
    [load]
  );

  const toggleAsFriend = useCallback(() => {
    setAsFriend((prev) => {
      const next = !prev;
      setStatus(
        next
          ? '친구에게 보이는 화면이에요. 다른 친구의 메시지 내용이 가려져요.'
          : '카드 주인이라 모든 메시지를 볼 수 있어요.'
      );
      return next;
    });
  }, []);

  const toggleLock = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const nextLocked = !locked;
    const { error } = await sb
      .from('cards')
      .update({ locked: nextLocked })
      .eq('id', CONFIG.card);

    if (error) {
      setStatus('설정을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      return;
    }

    setLocked(nextLocked);
    setStatus(
      nextLocked
        ? '메시지 받기를 마감했어요. 친구들은 메시지를 볼 수만 있어요.'
        : '다시 메시지를 받을 수 있어요.'
    );
  }, [locked]);

  const sendOtp = useCallback(
    async (
      targetEmail: string
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const sb = getSupabaseClient();
      if (!sb) {
        return {
          ok: false,
          errorMessage: CONFIG_ERROR,
        };
      }
      setEmail(targetEmail);
      const { error } = await sb.auth.signInWithOtp({
        email: targetEmail,
        options: { shouldCreateUser: true },
      });
      if (error) {
        return {
          ok: false,
          errorMessage:
            error.status === 429
              ? '코드를 너무 자주 요청했어요. 1분 뒤 다시 시도해 주세요.'
              : '코드를 보내지 못했어요. 이메일 주소를 확인해 주세요.',
        };
      }
      return { ok: true };
    },
    []
  );

  const verifyOtp = useCallback(
    async (
      targetEmail: string,
      token: string
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const sb = getSupabaseClient();
      if (!sb) {
        return {
          ok: false,
          errorMessage: CONFIG_ERROR,
        };
      }
      const { error } = await sb.auth.verifyOtp({
        email: targetEmail,
        token,
        type: 'email',
      });
      if (error) {
        return {
          ok: false,
          errorMessage:
            '코드가 맞지 않거나 유효 시간이 지났어요. 코드를 다시 받아 주세요.',
        };
      }
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.auth.signOut();
  }, []);

  return {
    opened,
    uid,
    email,
    isOwner,
    asFriend,
    locked,
    loaded,
    claims,
    notes,
    byDoor,
    extra,
    freeDoorsCount,
    canWrite,
    mineClaim,
    myNote,
    lastSeen,
    status,
    isReadable,
    isNewClaim,
    openDoor,
    closeDoor,
    toggleAllDoors,
    saveMessage,
    removeMessage,
    toggleAsFriend,
    toggleLock,
    sendOtp,
    verifyOtp,
    signOut,
  };
}
