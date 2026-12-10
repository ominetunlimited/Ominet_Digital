"use client";

import { useState } from "react";
import { css } from "@/lib/css";
import { saveEcosystemProduct, setProductEnabled, listEcosystemProducts, type ProductInput } from "@/lib/admin/ecosystem-products-actions";
import type { EcosystemProduct } from "@/lib/ecosystem-products";

const BLANK: ProductInput = { id: undefined, name: "", tagline: "", description: "", url: "", logoUrl: "", services: "", tutorials: "", enabled: true };

export default function EcosystemProductsManager({ initial }: { initial: EcosystemProduct[] }) {
  const [items, setItems] = useState(initial);
  const [form, setForm] = useState<ProductInput>(BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    setBusy(true);
    const res = await saveEcosystemProduct(form);
    if (!res.ok) {
      setBusy(false);
      return setError(res.error);
    }
    setForm(BLANK);
    setItems(await listEcosystemProducts());
    setBusy(false);
  }

  async function toggle(p: EcosystemProduct) {
    setError("");
    const res = await setProductEnabled(p.id, !p.enabled);
    if (!res.ok) return setError(res.error);
    setItems((list) => list.map((x) => (x.id === p.id ? { ...x, enabled: !p.enabled } : x)));
  }

  function edit(p: EcosystemProduct) {
    setForm({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      url: p.url,
      logoUrl: p.logoUrl,
      services: p.services.join("\n"),
      tutorials: p.tutorials.map((t) => `${t.title} | ${t.url}`).join("\n"),
      enabled: p.enabled,
    });
  }

  const field = css("margin-bottom:var(--space-4);");
  return (
    <div style={css("max-width:640px;")}>
      <div style={css("display:grid;gap:var(--space-3);margin-bottom:var(--space-6);")}>
        {items.length === 0 && <p style={css("font-size:13px;opacity:0.7;")}>No products yet. Apply the 0055 database migration to create the starting set.</p>}
        {items.map((p) => (
          <div key={p.id} className="card" style={css("gap:var(--space-2);")}>
            <div style={css("display:flex;gap:var(--space-3);align-items:flex-start;")}>
              {p.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.logoUrl} alt="" style={css("width:40px;height:40px;object-fit:contain;flex:none;")} />
              )}
              <div style={css("flex:1;min-width:0;")}>
                <div style={css("display:flex;justify-content:space-between;gap:var(--space-2);flex-wrap:wrap;align-items:center;")}>
                  <strong>{p.name}</strong>
                  <span className={p.enabled ? "tag tag-accent" : "tag tag-outline"}>{p.enabled ? "ON" : "OFF"}</span>
                </div>
                {p.tagline && <p style={css("font-size:13px;opacity:0.7;margin:0;")}>{p.tagline}</p>}
                {p.url && <span style={css("font-size:13px;opacity:0.7;")}>{p.url}</span>}
              </div>
            </div>
            <div style={css("display:flex;gap:var(--space-2);flex-wrap:wrap;")}>
              <button type="button" className="btn btn-secondary" onClick={() => edit(p)}>Edit</button>
              <button type="button" className="btn btn-ghost" onClick={() => toggle(p)}>{p.enabled ? "Switch off" : "Switch on"}</button>
            </div>
          </div>
        ))}
      </div>

      <div style={css("font-size:11px;letter-spacing:0.1em;opacity:0.68;margin-bottom:var(--space-3);")}>{form.id ? "EDIT PRODUCT" : "ADD A PARTNER APP"}</div>
      <div className="field" style={field}>
        <label>Name</label>
        <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="field" style={field}>
        <label>Tagline</label>
        <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
      </div>
      <div className="field" style={field}>
        <label>Description</label>
        <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="field" style={field}>
        <label>Link</label>
        <input className="input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://… or /profile" />
      </div>
      <div className="field" style={field}>
        <label>Logo URL (optional)</label>
        <input className="input" type="url" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://…" />
      </div>
      <div className="field" style={field}>
        <label>Services (one per line)</label>
        <textarea className="input" rows={3} value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} />
      </div>
      <div className="field" style={field}>
        <label>Tutorials (one per line, as Title | https://address)</label>
        <textarea className="input" rows={3} value={form.tutorials} onChange={(e) => setForm({ ...form, tutorials: e.target.value })} />
      </div>
      <label className="radio" style={field}>
        <input
          type="checkbox"
          checked={form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          style={{ position: "static", width: "auto", height: "auto", opacity: 1 }}
        />
        On (visible across the site)
      </label>

      {error && <p style={css("font-size:13px;color:var(--om-coral);margin-bottom:var(--space-3);")}>{error}</p>}

      <div style={css("display:flex;gap:var(--space-2);")}>
        <button type="button" className="btn btn-primary" disabled={busy || !form.name} onClick={submit}>
          {busy ? "Saving…" : form.id ? "Save changes" : "Add product"}
        </button>
        {form.id && <button type="button" className="btn btn-ghost" onClick={() => setForm(BLANK)}>Cancel</button>}
      </div>
    </div>
  );
}
