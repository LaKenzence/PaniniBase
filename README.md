# ⚽ PaniniBase

Base de données complète des stickers Panini Coupe du Monde (1970–2026).
Gestion de collection, échanges, auth Supabase, PWA.

---

## Stack

| Couche    | Techno                          |
|-----------|---------------------------------|
| Framework | React 18 + TypeScript           |
| State     | Zustand + persist               |
| Style     | CSS variables inline (dark)     |
| Build     | Vite                            |
| Auth + DB | Supabase (PostgreSQL + Storage) |
| Deploy    | Vercel                          |

---

## Démarrage

```bash
npm install && npm run dev
# http://localhost:5173
```

| Commande            | Rôle                                   |
|---------------------|----------------------------------------|
| `npm run dev`       | Serveur de dev                          |
| `npm run build`     | Vérif TypeScript + build de production  |
| `npm run typecheck` | Vérif TypeScript seule                  |
| `npm run lint`      | ESLint                                  |
| `npm test`          | Tests Vitest                            |

Pour pointer vers un autre projet Supabase, copier `.env.example` en `.env.local`.
La CI GitHub (`.github/workflows/ci.yml`) lance typecheck, lint, tests et build sur chaque PR,
ainsi que `scripts/test-db.sh` : les migrations et les politiques RLS testées sur un Postgres 16 jetable.

---

## Structure

```
src/
├── types/index.ts             # Edition, Sticker (imageUrl?), Player, CollectionMap
├── data/stickers.ts           # 15 albums, 2026 complet (980 stickers codes officiels)
├── store/index.ts             # useAuthStore, useCollectionStore, useTradesStore, useUIStore
├── hooks/index.ts             # useGlobalStats, useEditionStats, useTeamStats, useFilteredStickers
├── lib/supabase.ts            # Client Supabase (env VITE_SUPABASE_*)
├── lib/collection.ts          # Clés de collection, validation import, conversion en ligne SQL
├── lib/stickerIndex.ts        # Index editionId-code → Sticker
├── __tests__/                 # Tests Vitest
├── components/
│   ├── AuthModal.tsx          # Login/signup dark theme toggle
│   ├── StickerCard.tsx        # Carte holo + imageUrl + fallback drapeau
│   ├── DetailPanel.tsx        # Détail sticker + image cliquable + voisins
│   └── GlobalSearch.tsx       # Recherche globale Ctrl+K dark theme
├── views/
│   ├── HomeView.tsx           # Grille albums + progress
│   ├── AlbumView.tsx          # Filtres + position + grille/liste + sélection multiple
│   ├── PlayerView.tsx         # Cross-éditions joueur
│   ├── StatsView.tsx          # Dashboard stats + charts recharts + export JSON/CSV
│   └── TradeView.tsx          # Échanges doublons + lien token partageable
├── App.tsx                    # Layout + auth + nav desktop/mobile
├── main.tsx
└── index.css                  # Dark theme vars + animations holo
scripts/
├── scrape-panini.mjs          # Génère les checklists depuis cardboardconnection.com
└── stickers_22.generated.ts   # Sortie brute pour 2022 (à intégrer à data/stickers.ts)
supabase/migrations/           # Schéma SQL
public/
├── logo.svg / logo-192.png / logo-512.png
└── manifest.json              # PWA
```

---

## Design system

- Palette : `#070C18` base · `#0D1526` card · `#1A2744` elevated
- Gold `#C9A227` · Green `#2ECC71` · Red `#E74C3C` · Font Inter
- Tout en inline style avec CSS variables — pas de classes Tailwind
- Animations : shimmer holo hover, rainbow shiny, slide-in, pulse-glow, toast notification
- Mobile : bottom nav fixe + bottom sheet user + topbar sans nav sur mobile

---

## Fonctionnalités ✅

- 15 albums (1970–2026) : 1970–2022 complets avec les checklists officielles Panini (sauf 1994), 2026 complet (980 stickers, codes officiels)
- Extra Stickers 2026 : 20 joueurs × 4 versions (Purple/Bronze/Silver/Gold)
- Auth Supabase email (pseudo + email + mdp, confirmation mail)
- Collection sync Supabase + localStorage fallback
- Filtres all/owned/missing/dupes + équipe + position
- **Sélection multiple** : mode ☑, checkbox, Ajouter/Retirer en masse
- **Raccourcis clavier** : Espace=✓/✕, S=sélection, Esc=fermer, Ctrl+K=recherche
- Vue grille + vue liste dans AlbumView
- Recherche globale dark theme (Ctrl+K), groupée par joueur
- Panneau détail + image cliquable plein écran + stickers voisins
- Page joueur cross-éditions
- **Export/Import JSON et CSV**
- Mode échange : doublons + recherches + lien token partageable
- Support images stickers (imageUrl Supabase Storage)
- **Quêtes à travers les albums** (`/quetes`) : carrière d'un joueur, équipes championnes du monde, écussons d'un pays
- **Onze de légende** (`/onze`) : équipe composée avec ses stickers possédés, partage par image ou par lien
- Dashboard stats : KPIs, bar chart, pie chart, top 5 albums
- PWA installable (manifest + meta tags)
- Responsive mobile : bottom nav + topbar sans nav sur petit écran
- **Français, anglais, espagnol** : langue du navigateur par défaut, choix dans le menu compte, l'accueil et la page Compte (`src/i18n`, le texte français sert de clé ; un test vérifie que chaque texte est traduit)

---

## Roadmap 🔲

- [x] Compléter albums 1970–2022 avec vrais codes Panini (checklists officielles, sauf 1994)
- [ ] Scraper images worldtradingcards.com → Supabase Storage
- [x] Page profil public `/u/pseudo` (opt-in)
- [x] Comparaison de collections entre users (sur la page profil)
- [x] Mode scan rapide mobile (swipe + saisie par code)
- [ ] Matching automatique échanges entre users
- [x] PWA service worker (offline) + file d’attente de synchronisation
- [ ] Positions joueurs 2026 (tous à 'Milieu' par défaut faute de données)

---

## Supabase

```
URL     : https://vaufybtidzejfoqgbpvo.supabase.co
Tables  : collection, trades, profiles (RLS activé)
Storage : bucket 'stickers' (public) — ex: mbappe.png
Auth    : email activée
```

Migrations SQL dans `supabase/migrations/`, à exécuter dans l'éditeur SQL Supabase, dans l'ordre.
`000_schema.sql` : schéma complet (tables, contraintes, RLS profils), sans effet sur une base existante.
`001_text_codes_trades_rpc.sql` : `sticker_number` en texte (codes 2026 type `FRA10`),
RLS propriétaire sur `collection` et `trades`, lecture d'une annonce via la fonction
`get_trade_by_token`, création automatique du profil à l'inscription.
`003_public_profiles.sql` : profil public opt-in (`profiles.is_public`), lecture d'une collection publique via
`get_public_collection`, vérification de pseudo libre (`username_available`).
`005_close_legacy_access.sql` : retire d'anciens accès qui contournaient le profil public.

---

## Ajouter des stickers

```typescript
mkPlayer(editionId, code, nom, equipe, flag, colKey, position, jersey, club, playerKey?, isShiny?, imageUrl?)
mkBadge(editionId, code, teamName, flag, colKey)

// Shiny sans playerKey :
mkPlayer('26', 'FRA10', 'Mbappé', 'France', '🇫🇷', 'fr', 'Attaquant', 10, 'Real Madrid', undefined, true)
// Avec image :
mkPlayer('26', 'FRA10', 'Mbappé', ..., 'mbappe', true, 'https://...supabase.co/storage/v1/object/public/stickers/mbappe.png')
```

---

## Déploiement Vercel

```bash
npm run build  # génère dist/
# Push GitHub → connecte dans Vercel → Vite détecté auto
```
