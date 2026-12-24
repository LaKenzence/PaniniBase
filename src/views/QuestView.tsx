import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NotFound } from '../components/NotFound';
import { StickerCard } from '../components/StickerCard';
import { paths, useNav } from '../hooks/useNav';
import { useT } from '../i18n';
import { getQuest, questProgress, slotSticker } from '../lib/quests';
import { useCollectionStore } from '../store';
import { Button } from '../ui';
import { ProgressBar, questTitle } from './QuestsView';

export const QuestView: React.FC = () => {
  const t = useT();
  const navigate = useNavigate();
  const { goAlbum } = useNav();
  const { questId = '' } = useParams();
  const collection = useCollectionStore((s) => s.collection);
  const quest = getQuest(questId);
  if (!quest) return <NotFound />;

  const { owned, total, done } = questProgress(quest, collection);
  const title = questTitle(quest, t);

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '18px 16px 40px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Button variant="ghost" onClick={() => navigate(paths.quests())} style={{ alignSelf: 'flex-start', padding: '8px 12px', fontSize: '12px' }}>{t('← Toutes les quêtes')}</Button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span aria-hidden="true" style={{ fontSize: '40px' }}>{quest.flag}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 8px', lineHeight: 1.25 }}>{title}</h1>
            <ProgressBar owned={owned} total={total} label={title} />
          </div>
          <span style={{ fontSize: '18px', fontWeight: 800, color: done ? 'var(--gold)' : 'var(--text-primary)' }}>{owned}/{total}</span>
        </div>
        <p role="status" style={{ margin: 0, padding: done ? '12px 14px' : 0, borderRadius: '12px', fontSize: '13px', lineHeight: 1.6, color: done ? 'var(--gold-light)' : 'var(--text-secondary)', background: done ? 'rgba(201,162,39,0.1)' : 'none', border: done ? '1px solid var(--border-gold)' : 'none' }}>
          {done ? t('🏆 Quête terminée ! Tu as tout réuni.') : t("Touche un sticker pour l'ouvrir dans son album et le cocher.")}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '12px' }}>
          {quest.slots.map((slot) => {
            const s = slotSticker(slot, collection);
            return (
              <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {quest.kind !== 'champion' && <span style={{ fontSize: '13px', fontWeight: 800, textAlign: 'center' }}>{slot.year}</span>}
                <StickerCard sticker={s} onClick={() => goAlbum(s.editionId, s.number)} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
