import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChallengeTabs } from '../components/ChallengeTabs';
import { paths } from '../hooks/useNav';
import { N_, useT, type Vars } from '../i18n';
import { rankQuests, slotSticker, type Quest, type QuestKind, type QuestWithProgress } from '../lib/quests';
import { fold } from '../lib/text';
import { useCollectionStore } from '../store';
import { Button } from '../ui';

const PAGE = 24;

const KINDS: Array<{ key: QuestKind | 'all'; label: string }> = [
  { key: 'all', label: N_('Toutes') },
  { key: 'career', label: N_('Joueurs') },
  { key: 'champion', label: N_('Champions du monde') },
  { key: 'crest', label: N_('Écussons') },
];

export const questTitle = (q: Quest, t: (fr: string, vars?: Vars) => string) =>
  q.kind === 'career' ? t('Tous les {name}', { name: q.subject })
  : q.kind === 'champion' ? t('Champions du monde {year} : {team}', { team: t(q.subject), year: q.year! })
  : t('Tous les écussons : {team}', { team: t(q.subject) });

export const ProgressBar: React.FC<{ owned: number; total: number; label: string }> = ({ owned, total, label }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={owned} aria-valuemin={0} aria-valuemax={total} style={{ height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
    <div style={{ width: `${(owned / total) * 100}%`, height: '100%', borderRadius: '3px', background: owned === total ? 'var(--gold)' : 'var(--green)', transition: 'width 0.4s ease' }} />
  </div>
);

const QuestCard: React.FC<{ item: QuestWithProgress }> = ({ item }) => {
  const t = useT();
  const collection = useCollectionStore((s) => s.collection);
  const { quest, owned, total, done } = item;
  const title = questTitle(quest, t);
  return (
    <Link
      to={paths.quest(quest.id)}
      className="quest-card"
      style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', borderRadius: '14px', textDecoration: 'none', background: 'var(--bg-card)', border: `1px solid ${done ? 'var(--border-gold)' : 'var(--border-default)'}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span aria-hidden="true" style={{ fontSize: '24px' }}>{quest.flag}</span>
        <span style={{ flex: 1, minWidth: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>{title}</span>
        <span style={{ fontSize: '13px', fontWeight: 800, color: done ? 'var(--gold)' : owned ? 'var(--green)' : 'var(--text-secondary)' }}>{done ? '🏆 ' : ''}{owned}/{total}</span>
      </div>
      <ProgressBar owned={owned} total={total} label={title} />
      {quest.kind !== 'champion' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {quest.slots.map((slot) => {
            const s = slotSticker(slot, collection);
            const has = collection[`${s.editionId}-${s.number}`]?.owned;
            return (
              <span key={slot.year} style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '6px', color: has ? 'var(--green)' : 'var(--text-secondary)', background: has ? 'rgba(46,204,113,0.12)' : 'rgba(255,255,255,0.04)' }}>
                {has ? '✓ ' : ''}{slot.year}
              </span>
            );
          })}
        </div>
      )}
    </Link>
  );
};

export const QuestsView: React.FC = () => {
  const t = useT();
  const collection = useCollectionStore((s) => s.collection);
  const [kind, setKind] = useState<QuestKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const ranked = useMemo(() => rankQuests(collection), [collection]);
  const doneCount = ranked.filter((q) => q.done).length;
  const started = ranked.filter((q) => !q.done && q.owned > 0).length;
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return ranked.filter(({ quest }) => (kind === 'all' || quest.kind === kind) && (!q || fold(questTitle(quest, t)).includes(q)));
  }, [ranked, kind, query, t]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, overflow: 'hidden' }}>
      <ChallengeTabs />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '18px 16px 40px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            {t("Réunis un joueur, une équipe ou un écusson d'une Coupe du Monde à l'autre. Tes quêtes avancent toutes seules quand tu coches tes stickers.")}
          </p>
          <p style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {t('{n} quête terminée|{n} quêtes terminées', { n: doneCount })} · {t('{n} en cours', { n: started })}
          </p>
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
            placeholder={t('Chercher un joueur ou une équipe')}
            aria-label={t('Chercher un joueur ou une équipe')}
            style={{ padding: '11px 14px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '16px', fontFamily: 'inherit' }}
          />
          <div role="group" aria-label={t('Type de quête')} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {KINDS.map(({ key, label }) => (
              <button
                key={key}
                aria-pressed={kind === key}
                onClick={() => { setKind(key); setLimit(PAGE); }}
                style={{ padding: '8px 13px', borderRadius: '999px', fontSize: '12px', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', color: kind === key ? 'var(--gold)' : 'var(--text-secondary)', background: kind === key ? 'rgba(201,162,39,0.1)' : 'transparent', border: `1px solid ${kind === key ? 'var(--gold)' : 'var(--border-default)'}` }}
              >
                {t(label)}
              </button>
            ))}
          </div>
          {shown.length === 0 && <p style={{ textAlign: 'center', padding: '32px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>{t('Aucune quête ne correspond à ta recherche.')}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '10px' }}>
            {shown.slice(0, limit).map((item) => <QuestCard key={item.quest.id} item={item} />)}
          </div>
          {shown.length > limit && (
            <Button variant="ghost" onClick={() => setLimit(limit + PAGE)} style={{ alignSelf: 'center' }}>{t('Voir plus de quêtes')}</Button>
          )}
        </div>
      </div>
    </div>
  );
};
