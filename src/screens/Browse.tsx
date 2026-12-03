import { t } from "@/lib/i18n";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, SlidersHorizontal, X, Check } from "lucide-react";
import {
  activeFilterCount, allDecades, allEngines, allEvidence, allFileNeeds, allGenres, allKinds,
  allPlatforms, applyFilters, collections, emptyFilters, evidenceLabels, fileLabels, games,
  kindLabels, type Filters, type Game, type SortMode,
} from "@/data/ports";
import { useApp } from "@/state";
import { GameArt } from "@/components/Artwork";
import { TapSurface } from "@/components/TapSurface";
import { Chip, EmptyState } from "@/components/ui";
import { cn } from "@/utils/cn";

// Smaller batches keep image decoding and scrolling responsive; all results remain available.
const PAGE = 24;

const sortLabels: Record<SortMode, string> = {
  relevance: t("Relevance"), name: t("Title A–Z"), newest: t("Newest"), oldest: t("Oldest"),
  popular: t("Most viewed by you"), ports: t("Most ports"), rating: t("Highest Metascore"),
};

function Group({ title, options, selected, onToggle, label }: {
  title: string; options: string[]; selected: string[]; onToggle: (v: string) => void; label?: (v: string) => string;
}) {
  return <div className="mb-4">
    <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{title}</div>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o} onClick={() => onToggle(o)} className={cn("press relative flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold", selected.includes(o) ? "glass-lime sheen text-white" : "glass text-ink-soft")}>
        <span className="relative z-[2]">{t(label ? label(o) : o)}</span>{selected.includes(o) && <Check size={12} className="relative z-[2]" />}
      </button>)}
    </div>
  </div>;
}

function FilterSheet({ filters, setFilters, onClose }: { filters: Filters; setFilters: (f: Filters) => void; onClose: () => void }) {
  const { saved, localViews } = useApp();
  const count = applyFilters(filters, saved, localViews).length;
  const toggle = (key: keyof Filters, v: string) => {
    const list = filters[key] as string[];
    setFilters({ ...filters, [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
  };
  return <div className="absolute inset-0 z-[80] flex flex-col justify-end">
    <button className="anim-fade-in absolute inset-0 bg-black/40" onClick={onClose} aria-label={t("Dismiss filters")} />
    <div role="dialog" aria-modal="true" aria-labelledby="filter-title" className="anim-sheet-in glass relative z-[2] flex max-h-[88%] min-h-0 flex-col rounded-t-[26px] px-4 pt-4 pb-[calc(var(--sab)+16px)]">
      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15" />
      <div className="mb-3 flex items-center justify-between">
        <div><div id="filter-title" className="text-[18px] font-bold text-ink">{t("Filters")}</div><div className="text-[11.5px] text-ink-soft tabular-nums">{t("{c} of {t} ports match", { c: count, t: games.length })}</div></div>
        <button onClick={onClose} aria-label={t("Close filters")} className="press grid h-10 w-10 place-items-center rounded-full bg-black/[0.06]"><X size={18} /></button>
      </div>
      <div className="v-scroll -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        <Group title={t("Collections")} options={collections.map((c) => c.id)} selected={filters.collections} onToggle={(v) => toggle("collections", v)} label={(v) => collections.find((c) => c.id === v)?.name ?? v} />
        <Group title={t("Genre")} options={allGenres} selected={filters.genres} onToggle={(v) => toggle("genres", v)} />
        <Group title={t("Original platform")} options={allPlatforms} selected={filters.platforms} onToggle={(v) => toggle("platforms", v)} />
        <Group title={t("Download source")} options={allKinds} selected={filters.kinds} onToggle={(v) => toggle("kinds", v)} label={(v) => t(kindLabels[v] ?? v)} />
        <Group title={t("Engine")} options={allEngines} selected={filters.engines} onToggle={(v) => toggle("engines", v)} />
        <Group title={t("Game files")} options={allFileNeeds} selected={filters.fileNeeds} onToggle={(v) => toggle("fileNeeds", v)} label={(v) => t(fileLabels[v] ?? v)} />
        <Group title={t("Android evidence")} options={allEvidence} selected={filters.evidence} onToggle={(v) => toggle("evidence", v)} label={(v) => t(evidenceLabels[v] ?? v)} />
        <Group title={t("Release decade")} options={allDecades.map(String)} selected={filters.decades.map(String)} onToggle={(v) => {
          const d = Number(v);
          setFilters({ ...filters, decades: filters.decades.includes(d) ? filters.decades.filter((x) => x !== d) : [...filters.decades, d] });
        }} label={(v) => `${v}s`} />
        <div className="mb-3">
          <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{t("Show only")}</div>
          <div className="flex flex-wrap gap-2">
            <Chip active={filters.onlySaved} onClick={() => setFilters({ ...filters, onlySaved: !filters.onlySaved })}>{t("Saved")}</Chip>
            <Chip active={filters.onlyApk} onClick={() => setFilters({ ...filters, onlyApk: !filters.onlyApk })}>{t("Has APK release")}</Chip>
            <Chip active={filters.onlyRated} onClick={() => setFilters({ ...filters, onlyRated: !filters.onlyRated })}>{t("Critically rated")}</Chip>
            <Chip active={filters.onlyViewed} onClick={() => setFilters({ ...filters, onlyViewed: !filters.onlyViewed })}>{t("Viewed on this device")}</Chip>
          </div>
        </div>
      </div>
      <div className="mt-2 flex gap-2 border-t border-black/[0.06] pt-3">
        <button onClick={() => setFilters({ ...emptyFilters, query: filters.query })} className="press h-11 flex-1 rounded-full bg-black/[0.06] text-[13px] font-semibold text-ink-soft">{t("Clear")}</button>
        <button onClick={onClose} className="glass-lime sheen press h-11 flex-[2] rounded-full text-[13px] font-semibold text-white">Show {count} ports</button>
      </div>
    </div>
  </div>;
}

/** Memoised so a tab change, toast or other app-wide update does not re-render every card.
 *  Handlers are stable (ids in, parent callbacks out) so the memo holds. */
/** Browse cards only open the game. Saving is offered on the game page (heart button there). */
export const GameCard = memo(function GameCard({ game, onOpen }: { game: Game; onOpen: (id: string) => void }) {
  return <div className="masonry-item glass relative mb-3 p-2">
    <TapSurface onTap={() => onOpen(game.id)} ariaLabel={`Open ${game.title}`} className="relative w-full">
      <GameArt game={game} radius={12} className="w-full" />
      {game.metacritic != null && <span className="absolute right-2 bottom-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">{game.metacritic}</span>}
    </TapSurface>
    <TapSurface onTap={() => onOpen(game.id)} className="px-1 pb-1 pt-2 text-left">
      <div className="line-clamp-2 text-[13.5px] font-semibold leading-tight text-ink">{game.title}</div>
      <div className="mt-0.5 truncate text-[11px] text-ink-soft">{game.steamDeveloper || game.ports[0]?.developer || game.ports[0]?.name}</div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-ink-soft tabular-nums">
        <span className="truncate">{game.platform} · {game.year || "—"}</span>

      </div>
    </TapSurface>
  </div>;
});

export function Browse() {
  const { push, saved, browsePreset, localViews } = useApp();
  const openGame = useCallback((id: string) => push({ type: "game", id }), [push]);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sheet, setSheet] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  // Issue #9: hide the search bar while scrolling down to maximize the list,
  // and snap it back the moment the user scrolls up. Only flips state on a real
  // direction change, so ordinary scrolling never re-renders the cards.
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);
  const hiddenRef = useRef(false);
  const [barHidden, setBarHidden] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const y = el.scrollTop;
      const dy = y - lastY.current;
      lastY.current = y;
      const want = y < 12 ? false : dy > 6 ? true : dy < -6 ? false : hiddenRef.current;
      if (want !== hiddenRef.current) { hiddenRef.current = want; setBarHidden(want); }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); setSheet(false); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [sheet]);
  useEffect(() => {
    if (!browsePreset) return;
    setFilters((f) => ({ ...emptyFilters, query: f.query, fileNeeds: browsePreset.fileNeeds ?? [], onlyApk: browsePreset.onlyApk ?? false }));
    setLimit(PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [browsePreset]);
  // A new seed on every visit: default ordering keeps the APK tier first, then shuffles within it.
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const results = useMemo(() => {
    const r = applyFilters(filters, saved, localViews);
    if (filters.sort !== "relevance") return r;
    const key = (id: string) => { let h = seed ^ 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
    const tier = (g: Game) => (g.ports.some((p) => p.apk) ? 0 : 1);
    return [...r].sort((a, b) => tier(a) - tier(b) || key(a.id) - key(b.id));
  }, [filters, saved, localViews, seed]);
  const visible = results.slice(0, limit);
  const count = activeFilterCount(filters);
  const activeChips: { label: string; clear: () => void }[] = [
    ...filters.collections.map((v) => ({ label: collections.find((c) => c.id === v)?.name ?? v, clear: () => setFilters({ ...filters, collections: filters.collections.filter((x) => x !== v) }) })),
    ...filters.genres.map((v) => ({ label: t(v), clear: () => setFilters({ ...filters, genres: filters.genres.filter((x) => x !== v) }) })),
    ...filters.platforms.map((v) => ({ label: v, clear: () => setFilters({ ...filters, platforms: filters.platforms.filter((x) => x !== v) }) })),
    ...filters.kinds.map((v) => ({ label: t(kindLabels[v] ?? v), clear: () => setFilters({ ...filters, kinds: filters.kinds.filter((x) => x !== v) }) })),
    ...filters.engines.map((v) => ({ label: v, clear: () => setFilters({ ...filters, engines: filters.engines.filter((x) => x !== v) }) })),
    ...filters.fileNeeds.map((v) => ({ label: t(fileLabels[v] ?? v), clear: () => setFilters({ ...filters, fileNeeds: filters.fileNeeds.filter((x) => x !== v) }) })),
    ...filters.decades.map((d) => ({ label: `${d}s`, clear: () => setFilters({ ...filters, decades: filters.decades.filter((x) => x !== d) }) })),
    ...(filters.onlySaved ? [{ label: t("Saved"), clear: () => setFilters({ ...filters, onlySaved: false }) }] : []),
    ...(filters.onlyApk ? [{ label: t("Has APK"), clear: () => setFilters({ ...filters, onlyApk: false }) }] : []),
    ...(filters.onlyRated ? [{ label: t("Rated"), clear: () => setFilters({ ...filters, onlyRated: false }) }] : []),
    ...(filters.onlyViewed ? [{ label: t("Viewed on this device"), clear: () => setFilters({ ...filters, onlyViewed: false }) }] : []),
  ];

  return (
    <div ref={scrollRef} className="v-scroll relative h-full overflow-y-auto pb-[116px]">
      <header className="px-5 pt-[calc(var(--sat)+16px)]">
        <h1 className="t-light t-white-shadow text-[34px] leading-none text-ink">{t("Browse")}</h1>
        <div className="mt-1.5 text-[12.5px] text-ink-soft tabular-nums">{games.length} unofficial Android ports · {collections.length} collections</div>
      </header>

      <div className={cn("browse-bar sticky top-[var(--sat)] z-[40] px-4 pb-2 pt-2 transition-transform duration-200 ease-out", barHidden && "-translate-y-full")}>
        <div className="flex items-center gap-2">
        <label className="glass flex h-12 flex-1 items-center gap-2 rounded-full px-4">
          <Search size={18} className="relative z-[2] text-ink-soft" />
          <input value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} placeholder={t("Games, port projects, engines, repos…")} className="relative z-[2] w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-soft/70" />
          {filters.query && <button onClick={() => setFilters({ ...filters, query: "" })} className="relative z-[2] grid h-8 w-8 place-items-center rounded-full bg-black/10"><X size={13} /></button>}
        </label>
        <button aria-label={t("Open filters")} onClick={() => setSheet(true)} className={cn("sheen press relative grid h-12 w-12 place-items-center rounded-full", count ? "glass-lime text-white" : "glass text-ink")}>
          <SlidersHorizontal size={19} className="relative z-[2]" />
          {count > 0 && <span className="absolute -right-1 -top-1 z-[3] grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#e0452f] px-1 text-[10px] font-bold text-white tabular-nums">{count}</span>}
        </button>
        </div>
      </div>

      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
        <Chip active={!filters.collections.length} onClick={() => setFilters({ ...filters, collections: [] })}>{t("All")}</Chip>
        {collections.map((c) => <Chip key={c.id} active={filters.collections.includes(c.id)} onClick={() => setFilters({ ...filters, collections: filters.collections.includes(c.id) ? filters.collections.filter((x) => x !== c.id) : [...filters.collections, c.id] })}>{c.name}</Chip>)}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 px-4">
        <span className="text-[12px] font-semibold text-ink-soft tabular-nums">{results.length} results</span>
        <select aria-label={t("Sort games")} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortMode })} className="glass h-9 rounded-full px-3 text-[12px] font-semibold text-ink outline-none">
          {(Object.keys(sortLabels) as SortMode[]).map((k) => <option key={k} value={k}>{t(sortLabels[k])}</option>)}
        </select>
      </div>

      {activeChips.length > 0 && (
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto px-4">
          {activeChips.map((c) => <button key={c.label} onClick={c.clear} className="press flex h-7 shrink-0 items-center gap-1 rounded-full bg-lime-deep px-2.5 text-[11px] font-semibold text-white">{c.label}<X size={11} strokeWidth={3} /></button>)}
          <button onClick={() => setFilters({ ...emptyFilters, query: filters.query })} className="press h-7 shrink-0 rounded-full bg-black/10 px-2.5 text-[11px] font-semibold text-ink-soft">{t("Clear all")}</button>
        </div>
      )}

      {results.length === 0 ? (
        <EmptyState icon={Search} title={t("No ports match")} subtitle={t("Try a different search or remove a filter.")}>
          <button onClick={() => setFilters(emptyFilters)} className="glass-lime sheen press h-10 rounded-full px-5 text-[13px] font-semibold text-white">{t("Reset filters")}</button>
        </EmptyState>
      ) : (
        <>
          <div className="masonry mt-4 px-4">{visible.map((g) => <GameCard key={g.id} game={g} onOpen={openGame} />)}</div>
          <div className="h-10" />
          {limit < results.length && (
            <div className="px-4 pb-4 text-center">
              <button onClick={() => setLimit((n) => n + PAGE)} className="press h-10 rounded-full bg-white/80 px-5 text-[12.5px] font-semibold text-ink shadow">
                Load more · {results.length - limit} remaining
              </button>
            </div>
          )}
        </>
      )}
      {sheet && document.querySelector(".device") && createPortal(
        <FilterSheet filters={filters} setFilters={setFilters} onClose={() => setSheet(false)} />,
        document.querySelector(".device")!,
      )}
    </div>
  );
}
