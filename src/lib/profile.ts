import { supabase } from './supabase';
import { collectionKey } from './collection';
import type { CollectionMap } from '../types';

export interface PublicProfile {
  username: string;
  memberSince: string | null;
  collection: CollectionMap;
}

/** Convertit les lignes [edition, code, doublons] de get_public_collection. */
export function parsePublicStickers(raw: unknown): CollectionMap {
  const out: CollectionMap = {};
  if (!Array.isArray(raw)) return out;
  for (const item of raw) {
    if (!Array.isArray(item) || item.length < 2) continue;
    const [editionId, code, dup] = item;
    if (typeof editionId !== 'string' || (typeof code !== 'string' && typeof code !== 'number')) continue;
    const duplicates = typeof dup === 'number' && dup > 0 ? Math.floor(dup) : 0;
    out[collectionKey(editionId, code)] = { stickerEditionId: editionId, stickerNumber: code, owned: true, duplicates };
  }
  return out;
}

/** Profil public par pseudo, ou null s'il n'existe pas ou n'est pas public. */
export async function fetchPublicProfile(username: string): Promise<PublicProfile | null> {
  const { data, error } = await supabase.rpc('get_public_collection', { uname: username });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return { username: row.username, memberSince: row.member_since ?? null, collection: parsePublicStickers(row.stickers) };
}

export async function isUsernameAvailable(username: string): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('username_available', { uname: username });
  if (error) return null; // fonction absente (migration 003 pas encore passée) : on ne bloque pas
  return data === true;
}

export interface MyProfile { username: string | null; isPublic: boolean }

export async function fetchMyProfile(userId: string): Promise<MyProfile | null> {
  const { data, error } = await supabase.from('profiles').select('username, is_public').eq('id', userId).maybeSingle();
  if (error || !data) return null;
  return { username: data.username ?? null, isPublic: !!data.is_public };
}

export async function setProfilePublic(userId: string, isPublic: boolean): Promise<string | null> {
  const { error } = await supabase.from('profiles').update({ is_public: isPublic }).eq('id', userId);
  return error?.message ?? null;
}

export const USERNAME_RE = /^[A-Za-z0-9_.-]{2,30}$/;
