import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { getSupabaseClient, ownerPage, sharedCardId } from '../config';
import { cleanNote, DOOR_LAYOUTS, type RawMessageRow } from '../constants';
import type { DoorClaim, MessageNote, SaveMessageInput } from '../types';

const CONFIG_ERROR =
  'Supabase 설정이 필요해요. 환경 변수에 프로젝트 주소와 공개 키를 넣어 주세요.';
interface CardDoorRpcRow {
  id: string;
  door: number | string | null;
  created_at: string | null;
  updated_at: string | null;
  mine: boolean | null;
}

const readInitialOpened = (id: string): Set<number> => {
  try {
    const raw = localStorage.getItem(`advent-open-${id}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed
          .map((item) => Number(item))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 24)
      );
    }
  } catch {
    // Ignore storage access errors
  }
  return new Set();
};

const persistOpened = (id: string, opened: Set<number>): void => {
  try {
    localStorage.setItem(`advent-open-${id}`, JSON.stringify([...opened]));
  } catch {
    // Ignore storage access errors
  }
};

export function useAdventCard() {
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const cardId = useRef('');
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

    const requestCard = cardId.current;
    const activeUid = overrideUid !== undefined ? overrideUid : uidRef.current;

    const [doorsRes, messagesRes] = await Promise.all([
      sb.rpc('card_doors', { c: cardId.current }),
      activeUid
        ? sb
            .from('messages')
            .select('id,door,text,name,ink,font')
            .eq('card_id', cardId.current)
        : Promise.resolve({ data: [] as RawMessageRow[], error: null }),
    ]);

    if (activeUid !== uidRef.current || requestCard !== cardId.current) return;
    if (doorsRes.error || messagesRes.error) {
      setLoaded(true);
      setStatus('메시지를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.');
      return;
    }

    const nextClaims: DoorClaim[] = (
      (doorsRes.data as CardDoorRpcRow[] | null) || []
    ).map((row) => ({
      id: row.id,
      door: Number(row.door) || 0,
      at: row.created_at ? Date.parse(row.created_at) || 0 : 0,
      edited: row.updated_at ? Date.parse(row.updated_at) || 0 : 0,
      mine: Boolean(row.mine),
    }));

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
      setIsOwner(false);
      setNotes({});
      setClaims([]);
      setCardOk(false);
      cardOkRef.current = false;
      setLoaded(false);
      setStatus('카드를 불러오고 있어요.');
      setEmail(session?.user.email || '');
      cardId.current = '';
      if (channelRef.current) {
        void sb.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      if (ownerPage && !nextUid) {
        setLoaded(true);
        setStatus('');
        return;
      }
      const cardRes = ownerPage
        ? await sb.rpc('my_advent_card').single()
        : await sb
            .rpc('shared_advent_card', { card: sharedCardId })
            .maybeSingle();
      if (uidRef.current !== nextUid) return;
      const current = cardRes.data as { id: string; locked: boolean } | null;
      if (cardRes.error || !current) {
        setLoaded(true);
        setStatus(
          cardRes.error
            ? '카드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
            : '카드를 찾을 수 없어요. 공유 링크를 확인해 주세요.'
        );
        return;
      }
      cardId.current = current.id;
      setOpened(readInitialOpened(current.id));
      const ownerFlag = ownerPage && Boolean(nextUid);
      const lockedFlag = current.locked;

      cardOkRef.current = true;
      setCardOk(true);
      setIsOwner(ownerFlag);
      setLocked(lockedFlag);
      setAsFriend(false);

      let seenTimestamp = 0;
      try {
        seenTimestamp =
          Number(localStorage.getItem(`advent-seen-${cardId.current}`)) || 0;
      } catch {
        // Ignore storage errors
      }

      if (ownerFlag && nextUid) {
        const seenRes = await sb
          .from('card_seen')
          .select('seen_at')
          .eq('card_id', cardId.current)
          .maybeSingle();
        if (seenRes.data?.seen_at) {
          seenTimestamp = Math.max(
            seenTimestamp,
            Date.parse(seenRes.data.seen_at) || 0
          );
        }
      }
      setLastSeen(seenTimestamp);

      if (uidRef.current !== nextUid) return;
      await load(nextUid);
      if (uidRef.current !== nextUid) return;

      try {
        localStorage.setItem(
          `advent-seen-${cardId.current}`,
          String(Date.now())
        );
      } catch {
        // Ignore storage errors
      }

      if (ownerFlag && nextUid) {
        void sb
          .from('card_seen')
          .upsert({
            card_id: cardId.current,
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
            : ''
      );

      channelRef.current = sb
        .channel(`msgs-${cardId.current}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `card_id=eq.${cardId.current}`,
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
      if (_event !== 'INITIAL_SESSION' && nextUid !== uidRef.current) {
        window.setTimeout(() => {
          if (!cancelled && nextUid !== uidRef.current) {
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
  const canWrite = loaded && cardOk && !locked;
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
      persistOpened(cardId.current, next);
      return next;
    });
  }, []);

  const closeDoor = useCallback((day: number) => {
    setOpened((prev) => {
      if (!prev.has(day)) return prev;
      const next = new Set(prev);
      next.delete(day);
      persistOpened(cardId.current, next);
      return next;
    });
  }, []);

  const toggleAllDoors = useCallback(() => {
    setOpened((prev) => {
      const next =
        prev.size >= 24
          ? new Set<number>()
          : new Set<number>(DOOR_LAYOUTS.map((item) => item.day));
      persistOpened(cardId.current, next);
      return next;
    });
  }, []);

  const saveMessage = useCallback(
    async (
      input: SaveMessageInput
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const sb = getSupabaseClient();
      if (!sb || !canWrite) {
        return {
          ok: false,
          errorMessage:
            '메시지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
        };
      }

      let author = uid;
      if (!author && !ownerPage) {
        const { data, error } = await sb.auth.signInAnonymously();
        if (error || !data.session) {
          return {
            ok: false,
            errorMessage:
              '메시지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
          };
        }
        author = data.session.user.id;
        uidRef.current = author;
        setUid(author);
      }
      if (!author) return { ok: false, errorMessage: '주인 인증이 필요해요.' };

      const { error } = await sb.from('messages').upsert(
        {
          card_id: cardId.current,
          user_id: author,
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
    [canWrite, load, openDoor, uid]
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
      .eq('id', cardId.current);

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

  const sendOtp = useCallback(async (targetEmail: string) => {
    const sb = getSupabaseClient();
    if (!sb) {
      return {
        ok: false,
        errorMessage: CONFIG_ERROR,
      };
    }
    const { error } = await sb.auth.signInWithOtp({
      email: targetEmail,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: new URL('?owner=1', window.location.href).href,
      },
    });
    if (error?.status === 429) {
      const wait = error.message.match(/(\d+)\s+seconds?\b/i);
      const retrySeconds = Number(wait?.[1]) || undefined;
      const errorMessage = wait
        ? '방금 인증 메일을 요청했어요. 받은편지함과 스팸함을 확인해 주세요.'
        : error.code === 'over_email_send_rate_limit' ||
            /email rate limit/i.test(error.message)
          ? '인증 메일 발송 한도에 도달했어요. 최근 메일을 확인하고, 없다면 한 시간 뒤 다시 시도해 주세요.'
          : '인증 요청이 너무 많아요. 최근 메일을 확인하고 몇 분 뒤 다시 시도해 주세요.';
      return { ok: false, errorMessage, retrySeconds };
    }
    if (error) {
      return {
        ok: false,
        errorMessage:
          error.code === 'email_address_not_authorized' ||
          /email address.*not authorized/i.test(error.message)
            ? '현재 테스트용 이메일만 인증할 수 있어요. 일반 가입은 아직 준비 중이에요.'
            : '인증 메일을 보내지 못했어요. 이메일 주소를 확인해 주세요.',
      };
    }
    return { ok: true };
  }, []);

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
      if (error?.status === 429) {
        return {
          ok: false,
          errorMessage:
            '인증 시도가 너무 많아요. 몇 분 뒤 코드를 다시 입력해 주세요.',
        };
      }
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
    shareUrl: isOwner
      ? new URL(
          '?card=' + encodeURIComponent(cardId.current),
          window.location.href
        ).href
      : '',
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
