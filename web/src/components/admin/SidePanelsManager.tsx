"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { css } from "@/lib/css";
import { useAdminAction } from "@/lib/admin/useAdminAction";
import SaveButton from "@/components/admin/SaveButton";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { saveSiteSettings } from "@/lib/admin/site-settings-actions";
import { RAIL_WIDGETS, PROMO_KINDS, type PromoCard, type PromoKind, type RailWidget, type RailsSettings } from "@/lib/site-settings-validate";

const RAIL_NAMES: Record<RailWidget["type"], string> = {
  promo: "Your cards (affiliate, adverts, offers, books you choose)",
  books: "Featured book (from Admin, Books; set Featured on the book)",
  newsletter: "Newsletter signup (desktop only; phones already have one under the post)",
  follow: "Follow and join (Discord, GitHub, WhatsApp, Telegram and other channels)",
  ad: "Advert slot (from Admin, Advertising)",
  latest: "Latest posts",
  trending: "Trending (most read)",
  archive: "Archive by month (blog only)",
  categories: "Categories (blog only)",
};
const KIND_NAMES: Record<PromoKind, string> = { book: "A book", affiliate: "Affiliate item", advert: "Advert (sponsored)", offer: "My own offer or service" };
const COUNTED: RailWidget["type"][] = ["promo", "books", "latest", "trending", "archive", "categories"];

// Every panel type is always listed, so a missing one can be switched on without being lost.
const withAll = (list: RailWidget[]): RailWidget[] => [...list, ...RAIL_WIDGETS.filter((t) => !list.some((w) => w.type === t)).map((type) => ({ type, enabled: false, count: type === "promo" ? 3 : 5 }))];

const tick = { position: "static", width: "auto", height: "auto", opacity: 1 } as const;

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="card" style={css("gap:var(--space-3);margin-bottom:var(--space-4);")}>
      <div>
        <div style={css("font-family:var(--font-heading);font-size:18px;")}>{title}</div>
        {hint && <div style={css("font-size:12px;opacity:0.7;margin-top:2px;")}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function RailList({ title, items, onChange }: { title: string; items: RailWidget[]; onChange: (next: RailWidget[]) => void }) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const set = (i: number, patch: Partial<RailWidget>) => onChange(items.map((w, k) => (k === i ? { ...w, ...patch } : w)));
  return (
    <div>
      <div style={css("font-size:13px;font-weight:600;margin-bottom:var(--space-2);")}>{title}</div>
      <ul style={css("list-style:none;margin:0;padding:0;display:grid;gap:var(--space-2);")}>
        {items.map((w, i) => (
          <li key={w.type} style={css("display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;")}>
            <label className="radio" style={css("flex:1 1 240px;")}>
              <input type="checkbox" checked={w.enabled} onChange={(e) => set(i, { enabled: e.target.checked })} style={tick} />
              {RAIL_NAMES[w.type]}
            </label>
            {COUNTED.includes(w.type) && (
              <input className="input" type="number" min={1} max={10} aria-label={`How many: ${RAIL_NAMES[w.type]}`} value={w.count} onChange={(e) => set(i, { count: Number(e.target.value) })} style={{ width: 70 }} />
            )}
            <button type="button" className="btn btn-secondary" aria-label={`Move up: ${RAIL_NAMES[w.type]}`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="btn btn-secondary" aria-label={`Move down: ${RAIL_NAMES[w.type]}`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const blank = (): PromoCard => ({ id: "", kind: "affiliate", title: "", text: "", imageUrl: "", url: "", cta: "", side: "both", enabled: true, startsOn: "", endsOn: "" });

function PromoEditor({ c, onChange, onRemove, onMove, first, last }: { c: PromoCard; onChange: (p: Partial<PromoCard>) => void; onRemove: () => void; onMove: (d: number) => void; first: boolean; last: boolean }) {
  return (
    <div style={css("border:1px solid var(--color-divider);border-radius:var(--radius-md);padding:var(--space-3);display:grid;gap:var(--space-3);")}>
      <div style={css("display:flex;gap:var(--space-2);flex-wrap:wrap;align-items:center;")}>
        <label className="radio"><input type="checkbox" checked={c.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} style={tick} /> Show</label>
        <select className="input" aria-label="Type of card" value={c.kind} onChange={(e) => onChange({ kind: e.target.value as PromoKind })} style={{ width: "auto" }}>
          {PROMO_KINDS.map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}
        </select>
        <select className="input" aria-label="Which side" value={c.side} onChange={(e) => onChange({ side: e.target.value as PromoCard["side"] })} style={{ width: "auto" }}>
          <option value="both">Either side</option>
          <option value="left">Left side only</option>
          <option value="right">Right side only</option>
        </select>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-secondary" aria-label="Move card up" disabled={first} onClick={() => onMove(-1)}>↑</button>
        <button type="button" className="btn btn-secondary" aria-label="Move card down" disabled={last} onClick={() => onMove(1)}>↓</button>
        <button type="button" className="btn btn-secondary" onClick={onRemove}>Remove</button>
      </div>
      <div className="field"><label>Title</label><input className="input" value={c.title} maxLength={80} onChange={(e) => onChange({ title: e.target.value })} /></div>
      <div className="field"><label>Short text (optional)</label><textarea className="input" rows={2} maxLength={220} value={c.text} onChange={(e) => onChange({ text: e.target.value })} /></div>
      <div className="field">
        <label>Link</label>
        <input className="input" value={c.url} placeholder={c.kind === "book" || c.kind === "offer" ? "/books/your-book or https://…" : "https://…"} onChange={(e) => onChange({ url: e.target.value })} />
        {(c.kind === "affiliate" || c.kind === "advert") && <div style={css("font-size:12px;opacity:0.7;margin-top:4px;")}>Shown to readers as &ldquo;{c.kind === "affiliate" ? "Affiliate link" : "Sponsored"}&rdquo; and marked sponsored for search engines, as disclosure rules and Google expect.</div>}
      </div>
      <div className="field"><label>Button text (optional)</label><input className="input" value={c.cta} maxLength={30} placeholder="Learn more" onChange={(e) => onChange({ cta: e.target.value })} /></div>
      <ImageUploadField label="Picture (optional)" value={c.imageUrl} onChange={(url) => onChange({ imageUrl: url })} />
      <div style={css("display:flex;gap:var(--space-3);flex-wrap:wrap;")}>
        <div className="field"><label>Start showing on (optional)</label><input className="input" type="date" value={c.startsOn} onChange={(e) => onChange({ startsOn: e.target.value })} /></div>
        <div className="field"><label>Stop showing after (optional)</label><input className="input" type="date" value={c.endsOn} onChange={(e) => onChange({ endsOn: e.target.value })} /></div>
      </div>
    </div>
  );
}

export default function SidePanelsManager({ initial, channelsOn }: { initial: RailsSettings; channelsOn: number }) {
  const [rails, setRails] = useState<RailsSettings>(() => ({ ...initial, left: withAll(initial.left), right: withAll(initial.right) }));
  const { busy, saved, error, run } = useAdminAction();
  const setCard = (i: number, patch: Partial<PromoCard>) => setRails({ ...rails, promos: rails.promos.map((c, k) => (k === i ? { ...c, ...patch } : c)) });
  const moveCard = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rails.promos.length) return;
    const next = [...rails.promos];
    [next[i], next[j]] = [next[j], next[i]];
    setRails({ ...rails, promos: next });
  };

  return (
    <div style={css("max-width:760px;")}>
      <Card title="Where panels show" hint="Panels appear only on desktop screens wide enough to have empty space. Nothing changes on phones and tablets.">
        <label className="radio"><input type="checkbox" checked={rails.enabled} onChange={(e) => setRails({ ...rails, enabled: e.target.checked })} style={tick} /> Show side panels</label>
        <div style={css("display:flex;gap:var(--space-5);flex-wrap:wrap;")}>
          <label className="radio"><input type="checkbox" checked={rails.onBlog} onChange={(e) => setRails({ ...rails, onBlog: e.target.checked })} style={tick} /> On blog posts</label>
          <label className="radio"><input type="checkbox" checked={rails.onArticles} onChange={(e) => setRails({ ...rails, onArticles: e.target.checked })} style={tick} /> On articles</label>
        </div>
      </Card>

      <Card title="What goes on each side" hint="Tick what to show, set how many, and use the arrows to reorder. A panel with nothing to show stays hidden.">
        <RailList title="Left side" items={rails.left} onChange={(left) => setRails({ ...rails, left })} />
        <RailList title="Right side" items={rails.right} onChange={(right) => setRails({ ...rails, right })} />
        <p style={css("font-size:12px;opacity:0.7;margin:0;")}>
          Adverts from ad networks are switched on in <Link href="/admin/advertising">Admin &rarr; Advertising</Link> (positions rail_left and rail_right).
          {" "}Follow and join shows the channels you have switched on in <Link href="/admin/settings">Site settings &rarr; Social links</Link> ({channelsOn} on now).
        </p>
      </Card>

      <Card title="Your cards" hint="Books you want to push, affiliate items, sponsored adverts and your own offers. Needs the “Your cards” panel above to be ticked. Optional start and end dates switch a card on and off for you.">
        {rails.promos.length === 0 && <p style={css("font-size:13px;opacity:0.7;margin:0;")}>No cards yet.</p>}
        {rails.promos.map((c, i) => (
          <PromoEditor key={c.id || i} c={c} first={i === 0} last={i === rails.promos.length - 1} onChange={(p) => setCard(i, p)} onMove={(d) => moveCard(i, d)} onRemove={() => setRails({ ...rails, promos: rails.promos.filter((_, k) => k !== i) })} />
        ))}
        <div>
          <button type="button" className="btn btn-secondary" disabled={rails.promos.length >= 24} onClick={() => setRails({ ...rails, promos: [...rails.promos, blank()] })}>+ Add a card</button>
        </div>
      </Card>

      {error && <p role="alert" style={css("font-size:13px;color:var(--om-coral);margin:0 0 var(--space-3);")}>{error}</p>}
      <SaveButton busy={busy} saved={saved} idleLabel="Save side panels" onClick={() => void run(() => saveSiteSettings("rails", rails))} />
    </div>
  );
}
