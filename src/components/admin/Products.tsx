"use client";
import { useState } from "react";
import { allCategories } from "@/lib/categories";
import { inr, site } from "@/lib/config";
import type { Product } from "@/lib/types";
import type { AdminApi } from "./api";
import { Feedback, useLoad } from "./useLoad";

type Draft = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  description: string;
  price: string;
  mrp: string;
  stock: string;
  weight_grams: string;
  gst_rate: string;
  hsn: string;
  active: boolean;
  images: string[];
  sort_order: string;
  variants: Array<{ key: string; label: string; stock: string; price: string }>;
};
const blank: Draft = {
  name: "", slug: "", sku: "", category: "", description: "", price: "", mrp: "",
  stock: "0", weight_grams: "250", gst_rate: "18", hsn: "", active: true, images: [],
  sort_order: "100", variants: [],
};

const variantKey = (label: string) =>
  label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

/** Shrinks a photo in the browser and converts it to WebP before upload. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read that photo"))), "image/webp", 0.82),
  );
}

export default function Products({ api, canUpload }: { api: AdminApi; canUpload: boolean }) {
  const { data: products, setData, error, message, busy, run } = useLoad<Product[]>(() => api.products(), [api]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("");

  const edit = (p: Product) =>
    setDraft({
      id: p.id, name: p.name, slug: p.slug, sku: p.sku, category: p.category, description: p.description,
      price: String(p.price), mrp: p.mrp === null ? "" : String(p.mrp), stock: String(p.stock),
      weight_grams: String(p.weight_grams), gst_rate: String(p.gst_rate ?? 18), hsn: p.hsn ?? "",
      active: p.active, images: p.images, sort_order: String(p.sort_order ?? 100),
      variants: (p.variants ?? []).map((v) => ({
        key: v.key, label: v.label, stock: String(v.stock), price: v.price === null ? "" : String(v.price),
      })),
    });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    void run(async () => {
      const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
      const variants = draft.variants
        .filter((v) => v.label.trim())
        .map((v) => ({
          key: v.key || variantKey(v.label),
          label: v.label.trim(),
          stock: num(v.stock),
          price: v.price.trim() === "" ? null : num(v.price),
        }));
      const product = await api.saveProduct({
        ...draft,
        price: num(draft.price),
        mrp: draft.mrp.trim() === "" ? null : num(draft.mrp),
        stock: variants.length ? variants.reduce((s, v) => s + (v.stock || 0), 0) : num(draft.stock),
        weight_grams: num(draft.weight_grams),
        gst_rate: Number(draft.gst_rate),
        sort_order: num(draft.sort_order),
        variants,
      });
      setData((list) => [product, ...(list ?? []).filter((p) => p.id !== product.id)]);
      setDraft(null);
    }, "Product saved.");
  };

  const upload = (files: FileList | null) => {
    if (!files || !draft) return;
    void run(async () => {
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, 8)) added.push(await api.upload(await compress(file), draft.sku));
      setDraft((d) => (d ? { ...d, images: [...d.images, ...added].slice(0, 8) } : d));
    }, "Photos added. Save the product to keep them.");
  };

  const setVariant = (i: number, key: "label" | "stock" | "price", value: string) =>
    setDraft((d) => (d ? { ...d, variants: d.variants.map((v, n) => (n === i ? { ...v, [key]: value } : v)) } : d));

  const field = (key: keyof Omit<Draft, "id" | "active" | "images" | "variants">) => ({
    value: draft?.[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setDraft((d) => (d ? { ...d, [key]: e.target.value } : d)),
  });

  if (draft) {
    return (
      <form onSubmit={save} style={{ display: "grid", gap: 16 }}>
        <h2>{draft.id ? "Edit product" : "New product"}</h2>
        <Feedback error={error} message={message} />
        <div className="fields">
          <label className="field wide">Name<input required {...field("name")} /></label>
          <label className="field">Product code (SKU), e.g. HOS-JWL-0003<input required {...field("sku")} /></label>
          <label className="field">Category (pick one, or type a new one)<input required list="categories" {...field("category")} /></label>
          <label className="field">Price in rupees (GST included)<input required inputMode="numeric" {...field("price")} /></label>
          <label className="field">MRP in rupees (optional, shown struck through)<input inputMode="numeric" {...field("mrp")} /></label>
          {draft.variants.length === 0 ? (
            <label className="field">Stock<input required inputMode="numeric" {...field("stock")} /></label>
          ) : null}
          <label className="field">Packed weight in grams<input required inputMode="numeric" {...field("weight_grams")} /></label>
          <label className="field">
            GST rate (ask your CA)
            <select {...field("gst_rate")}>
              {[0, 3, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
            </select>
          </label>
          <label className="field">HSN code (for invoices)<input inputMode="numeric" {...field("hsn")} /></label>
          <label className="field">Featured order (lower shows first; default 100)<input inputMode="numeric" {...field("sort_order")} /></label>
          <label className="field wide">Web address (slug). Leave empty to make it from the name<input {...field("slug")} /></label>
          <label className="field wide">Description<textarea rows={5} {...field("description")} /></label>
        </div>
        <datalist id="categories">
          {allCategories((products ?? []).map((p) => p.category)).map((c) => <option key={c.slug} value={c.name} />)}
        </datalist>

        <div style={{ display: "grid", gap: 10 }}>
          <b>Options (colour, size…)</b>
          <p className="muted" style={{ margin: 0 }}>
            Leave empty for a product with no choices. Each option has its own stock. Leave its price empty to use the
            product price.
          </p>
          {draft.variants.map((v, i) => (
            <div key={i} className="admin-filter">
              <label className="field" style={{ flex: "2 1 160px" }}>Option name<input value={v.label} placeholder="e.g. Gold" onChange={(e) => setVariant(i, "label", e.target.value)} /></label>
              <label className="field" style={{ flex: "1 1 80px" }}>Stock<input inputMode="numeric" value={v.stock} onChange={(e) => setVariant(i, "stock", e.target.value)} /></label>
              <label className="field" style={{ flex: "1 1 100px" }}>Price (optional)<input inputMode="numeric" value={v.price} onChange={(e) => setVariant(i, "price", e.target.value)} /></label>
              <button type="button" className="link" onClick={() => setDraft((d) => (d ? { ...d, variants: d.variants.filter((_, n) => n !== i) } : d))}>Remove</button>
            </div>
          ))}
          <div>
            <button type="button" className="btn light small" onClick={() => setDraft((d) => (d ? { ...d, variants: [...d.variants, { key: "", label: "", stock: "0", price: "" }] } : d))}>
              Add an option
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <b>Photos</b>
          <p className="muted" style={{ margin: 0 }}>The first photo is the main one.</p>
          <div className="thumbs">
            {draft.images.map((src) => (
              <span key={src} style={{ display: "grid", gap: 4, justifyItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" />
                {draft.images[0] !== src ? (
                  <button type="button" className="link" onClick={() => setDraft((d) => (d ? { ...d, images: [src, ...d.images.filter((u) => u !== src)] } : d))}>Make main</button>
                ) : (
                  <span className="muted">Main</span>
                )}
                <button type="button" className="link" onClick={() => setDraft((d) => (d ? { ...d, images: d.images.filter((u) => u !== src) } : d))}>Remove</button>
              </span>
            ))}
          </div>
          {canUpload ? (
            <label className="field">
              Add photos (shrunk and converted to WebP automatically). Enter the SKU first.
              <input type="file" accept="image/*" multiple disabled={busy || !draft.sku} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
            </label>
          ) : (
            <p className="muted" style={{ margin: 0 }}>Photo upload needs Cloudflare R2. Add its details to .env.local.</p>
          )}
        </div>

        <label className="check">
          <input type="checkbox" checked={draft.active} onChange={(e) => setDraft((d) => (d ? { ...d, active: e.target.checked } : d))} />
          Show this product in the shop
        </label>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
          <button className="btn light" type="button" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </form>
    );
  }

  const t = filter.trim().toLowerCase();
  const shown = (products ?? []).filter((p) => !t || [p.name, p.sku, p.category].some((v) => v.toLowerCase().includes(t)));

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="admin-filter">
        <button type="button" className="btn small" onClick={() => setDraft({ ...blank })}>Add a product</button>
        <label className="field" style={{ flex: "1 1 220px" }}>
          Filter
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Name, code or category" />
        </label>
      </div>
      <Feedback error={error} message={message} />
      {!products ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>GST</th><th>Shown</th><th></th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.name}</b><br /><span className="muted">{p.sku}{p.variants?.length ? ` · ${p.variants.length} options` : ""}</span></td>
                  <td>{p.category}</td>
                  <td>{inr(p.price)}</td>
                  <td>{p.stock <= site.lowStockLevel ? <b className="low">{p.stock} · low</b> : p.stock}</td>
                  <td>{p.gst_rate ?? 18}%</td>
                  <td>{p.active ? "Yes" : "Hidden"}</td>
                  <td><button type="button" className="link" onClick={() => edit(p)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
