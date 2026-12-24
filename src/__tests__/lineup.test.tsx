import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { STICKERS_BY_EDITION } from '../data/stickers';
import { collectionKey } from '../lib/collection';
import { emptyPicks, fillTeam, lineupPath, myTeam, parseLineup, positionOf, resolveTeam, setPick, teamSlots, teamStickers, LINE_POSITION } from '../lib/lineup';
import { fitName, fitText } from '../lib/lineupImage';
import { useLineupStore } from '../store/lineup';
import { useCollectionStore } from '../store';
import { useLangStore } from '../i18n';
import { LineupView } from '../views/LineupView';
import type { CollectionMap, Sticker } from '../types';

vi.mock('../lib/supabase', () => ({ supabase: { auth: { onAuthStateChange: vi.fn(), getSession: vi.fn() }, from: vi.fn(), rpc: vi.fn() } }));

const own = (stickers: Sticker[]): CollectionMap =>
  Object.fromEntries(stickers.map((s) => [collectionKey(s.editionId, s.number), { stickerEditionId: s.editionId, stickerNumber: s.number, owned: true, duplicates: 0 }]));
const find = (ed: string, key: string) => STICKERS_BY_EDITION[ed].find((s) => s.player?.playerKey === key)!;
const messi06 = find('06', 'messi');
const messi22 = find('22', 'messi');
const zidane = find('06', 'zidane');
const france98 = STICKERS_BY_EDITION['98'].filter((s) => s.teamName === 'France');

beforeEach(() => {
  localStorage.clear();
  useLangStore.setState({ lang: 'fr' });
  useLineupStore.setState({ formation: '4-3-3', picks: emptyPicks() });
  useCollectionStore.setState({ collection: {} });
});

afterEach(cleanup);

describe('composition', () => {
  it('ne garde que les stickers possédés', () => {
    const picks = setPick(emptyPicks(), 'M', 0, zidane.id);
    expect(teamStickers(myTeam('4-3-3', picks, {}))).toEqual([]);
    expect(teamStickers(myTeam('4-3-3', picks, own([zidane])))).toEqual([zidane]);
  });

  it('n’aligne un joueur qu’une fois, même avec deux années', () => {
    const picks = setPick(setPick(emptyPicks(), 'A', 0, messi06.id), 'A', 1, messi22.id);
    expect(teamStickers(resolveTeam('4-3-3', picks))).toEqual([messi06]);
  });

  it('retrouve les joueurs en revenant à la première formation', () => {
    const picks = setPick(emptyPicks(), 'A', 2, messi22.id);
    expect(teamStickers(resolveTeam('4-4-2', picks))).toEqual([]);
    expect(teamStickers(resolveTeam('4-3-3', picks))).toEqual([messi22]);
  });

  it('complète au hasard à chaque poste sans toucher aux joueurs choisis', () => {
    const collection = own([...france98, ...STICKERS_BY_EDITION['22'], zidane]);
    const picks = fillTeam('4-3-3', setPick(emptyPicks(), 'M', 1, zidane.id), collection, () => 0.5);
    const slots = teamSlots(myTeam('4-3-3', picks, collection));
    expect(slots.every((s) => s.sticker)).toBe(true);
    expect(slots.every((s) => positionOf(s.sticker!) === LINE_POSITION[s.line])).toBe(true);
    expect(picks.M[1]).toBe(zidane.id);
  });
});

describe('lien', () => {
  it('fait l’aller-retour, cases vides comprises', () => {
    const picks = setPick(setPick(emptyPicks(), 'M', 2, zidane.id), 'A', 0, messi22.id);
    const team = resolveTeam('3-5-2', picks);
    const back = parseLineup(new URLSearchParams(lineupPath('3-5-2', team, 'Zoé & Léo').split('?')[1]))!;
    expect(back).toEqual({ formation: '3-5-2', team, pseudo: 'Zoé & Léo' });
  });
  it('refuse une formation inconnue et ignore un sticker inconnu', () => {
    expect(parseLineup(new URLSearchParams('f=9-9-9&e=1'))).toBeNull();
    expect(parseLineup(new URLSearchParams('f=toString&e=1'))).toBeNull();
    expect(teamStickers(parseLineup(new URLSearchParams('f=4-3-3&e=xx,yy'))!.team)).toEqual([]);
  });
});

it('fitText raccourcit seulement les textes trop longs', () => {
  expect(fitText((s) => s.length, 'Zico', 10)).toBe('Zico');
  expect(fitText((s) => s.length, 'Cristiano Ronaldo', 10)).toBe('Cristiano…');
});

it('fitName garde le nom de famille', () => {
  expect(fitName((s) => s.length, 'Roland Hattenberger', 15)).toBe('R. Hattenberger');
  expect(fitName((s) => s.length, 'Zico', 15)).toBe('Zico');
});

describe('page', () => {
  const show = (url = '/onze') => render(<MemoryRouter initialEntries={[url]}><LineupView /></MemoryRouter>);

  it('invite à cocher des stickers quand la collection est vide', () => {
    show();
    expect(screen.getByText('Choisir un album')).toBeTruthy();
  });

  it('choisit un joueur possédé, sans modifier la collection', () => {
    const collection = own([zidane, messi22]);
    useCollectionStore.setState({ collection });
    show();
    fireEvent.click(screen.getAllByLabelText('Choisir : Milieu')[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByText('Lionel Messi')).toBeNull(); // attaquant
    fireEvent.click(within(dialog).getByText('Zinédine Zidane'));
    expect(screen.getByText('1/11')).toBeTruthy();
    expect(useLineupStore.getState().picks.M[0]).toBe(zidane.id);
    expect(useCollectionStore.getState().collection).toBe(collection);
  });

  it('montre un onze reçu en lecture seule', () => {
    show(lineupPath('4-3-3', resolveTeam('4-3-3', setPick(emptyPicks(), 'M', 0, zidane.id)), 'Zoé'));
    expect(screen.getByText(/Le onze de Zoé/)).toBeTruthy();
    expect(screen.getByText('Zinédine Zidane')).toBeTruthy();
    expect(screen.queryByLabelText('Choisir : Milieu')).toBeNull();
  });
});
