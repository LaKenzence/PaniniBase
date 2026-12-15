import React, { useEffect, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

/** Nombre de colonnes qui tiennent dans `width` (au moins 1). */
export const columnCount = (width: number, minColumnWidth: number | undefined, gap: number) =>
  minColumnWidth && width > 0 ? Math.max(1, Math.floor((width + gap) / (minColumnWidth + gap))) : 1;

/** Découpe la liste en lignes de `columns` éléments. */
export function chunkRows<T>(items: T[], columns: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += columns) out.push(items.slice(i, i + columns));
  return out;
}

interface Props<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
  /** Conteneur qui défile (celui qui a overflow: auto) */
  scrollRef: React.RefObject<HTMLElement>;
  /** Largeur minimale d'une colonne ; omis = une seule colonne (liste) */
  minColumnWidth?: number;
  gap?: number;
  /** Hauteur estimée d'une ligne avant mesure */
  estimateRowHeight: (columnWidth: number) => number;
}

/**
 * Grille (ou liste) virtualisée : seules les lignes visibles, plus une marge, sont dans le DOM.
 * L'album 2026 (980 cartes) s'affiche ainsi sans monter 980 composants d'un coup,
 * et les filtres restent fluides sur mobile. Les lignes sont mesurées après rendu,
 * donc la hauteur réelle d'une carte n'a pas besoin d'être connue à l'avance.
 */
export function VirtualGrid<T>({ items, getKey, renderItem, scrollRef, minColumnWidth, gap = 8, estimateRowHeight }: Props<T>) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      setWidth(Math.max(0, el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollRef]);

  const columns = columnCount(width, minColumnWidth, gap);
  const columnWidth = width > 0 ? (width - gap * (columns - 1)) / columns : minColumnWidth ?? 0;
  const rows = useMemo(() => chunkRows(items, columns), [items, columns]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateRowHeight(columnWidth) + gap,
    overscan: 4,
    getItemKey: (i) => getKey(rows[i][0]),
  });

  return (
    <div style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
      {virtualizer.getVirtualItems().map((v) => (
        <div
          key={v.key}
          data-index={v.index}
          ref={virtualizer.measureElement}
          style={{
            position: 'absolute', top: 0, left: 0, width: '100%',
            transform: `translateY(${v.start}px)`,
            paddingBottom: gap,
            display: 'grid', gap, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          }}
        >
          {rows[v.index].map((item) => (
            <React.Fragment key={getKey(item)}>{renderItem(item)}</React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
