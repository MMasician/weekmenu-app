// Gegenereerd uit de tab-renderfuncties; plain-functie-aanroepen (geen <Component/>),
// zodat de test-harness de boom kan uitvouwen. Alle hooks zitten in state/store.js.
import React from "react";
import { createSharedViews, TitleBar } from "./components.jsx";
import { matchProducts } from "../domain/catalog.js";
import { highlightMatch } from "./components.jsx";
import { t } from "../i18n/index.js";

// ADR-042: long-press (450 ms, <10 px) op een productregel in edit-modus start de drag;
// insertielijn vóór de doelregel (of onder een sublocatie-kop), auto-scroll bij de schermrand.
let prodPressTimer = null;
let prodPressStart = null;
const clearProdPress = () => { if (prodPressTimer) { clearTimeout(prodPressTimer); prodPressTimer = null; } prodPressStart = null; };
const stockTargetAt = (x, y, e) => {
  let el = null;
  if (typeof document !== "undefined" && document.elementFromPoint) el = document.elementFromPoint(x, y);
  if (!el && e && e.target) el = e.target;
  const sub = el && el.closest ? el.closest("[data-subid]") : null;
  if (sub && sub.dataset) return { subId: sub.dataset.subid, i: null };
  const row = el && el.closest ? el.closest("[data-stocki]") : null;
  if (row && row.dataset) return { subId: null, i: Number(row.dataset.stocki) };
  return null;
};

export function createStockTab(ctx) {
  const { renderProductCard } = createSharedViews(ctx);
  const { addLocOpen, addLocation, addProdRow, addProductRow, addSubLocation, addSubRow, bumpHave, bumpWant, cancelStockDrag, deleteLocation, deleteProduct, deleteSubLocation, editLoc, endStockDrag, newLocName, newProdRow, newSubName, openLocs, openProdCard, prodById, prodImgOf, prodRowSuggest, products, productsOf, setAddLocOpen, setAddProdRow, setAddSubRow, setEditLoc, setNewLocName, setNewProdRow, setNewSubName, setProdRowSuggest, setStockInfoOpen, startStockDrag, stock, stockDrag, stockInfoOpen, stockLocations, toggleLoc, updateStockDrag } = ctx;

  const prodPointerDown = (i, editing) => (e) => {
    if (!editing) return;
    clearProdPress();
    prodPressStart = { x: e.clientX || 0, y: e.clientY || 0 };
    prodPressTimer = setTimeout(() => { startStockDrag(i); prodPressTimer = null; }, 450);
  };
  const prodPointerMove = (e) => {
    if (prodPressStart && prodPressTimer) {
      const dx = (e.clientX || 0) - prodPressStart.x;
      const dy = (e.clientY || 0) - prodPressStart.y;
      if (dx * dx + dy * dy > 100) { clearProdPress(); return; }
    }
    if (stockDrag) {
      const tgt = stockTargetAt(e.clientX || 0, e.clientY || 0, e);
      const h = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 844;
      const y = e.clientY || 0;
      const edge = y < 90 ? "up" : y > h - 90 ? "down" : null;
      if (tgt && tgt.subId) updateStockDrag(null, tgt.subId, edge);
      else if (tgt && tgt.i != null) updateStockDrag(tgt.i, stock[tgt.i] && stock[tgt.i].sub ? stock[tgt.i].sub : null, edge); // doelregel: sublocatie overnemen
      else updateStockDrag(null, null, edge);
    }
  };
  const prodPointerUp = () => { clearProdPress(); if (stockDrag) endStockDrag(); };
  const prodPointerCancel = () => { clearProdPress(); if (stockDrag) cancelStockDrag(); };

  const renderStockTab = () => (
    <div>
      {TitleBar({ title: t("Voorraad"), icons: [
        <span key="info" className="relative">
          <button
            className={`iconbtn${stockInfoOpen ? " on" : ""}`}
            title="Hoe werkt de voorraad?"
            onClick={() => setStockInfoOpen((v) => !v)}
          >
            ℹ️
          </button>
          {stockInfoOpen && (
            <div className="pop">
              <b>Hoe werkt de voorraad?</b>
              <ul>
                <li>Locaties (voorraadkast, koelkast…) zijn per huishouden: voeg toe met ＋ onderaan, verwijder met 🗑️ — pas als er geen producten meer aan hangen.</li>
                <li>Klik op een locatie om de producten te zien; in de edit-modus (✏️) voeg je een sublocatie (bijv. plank) of een product toe en kun je producten verslepen.</li>
                <li>Per product stel je de huidige voorraad in met −/+. Met ✏️ achter de locatie pas je de gewenste hoeveelheden aan (edit-modus).</li>
                <li>Is de huidige voorraad lager dan gewenst? Dan staat het product automatisch op de boodschappenlijst.</li>
                <li>De categorie zegt waar het product in de supermarkt ligt (bewerkbaar bij Boodschappen). Een getagde winkel (zichtbaar op de boodschappenlijst en in de product-kaart) betekent: daar wordt het bij voorkeur gehaald.</li>
              </ul>
            </div>
          )}
        </span>,
      ] })}

      {stockLocations.map((loc) => {
        const items = productsOf(loc.id);
        const open = !!openLocs[loc.id];
        const editing = editLoc === loc.id;
        const subs = loc.subs || [];
        const subIds = new Set(subs.map((s) => s.id));
        const rest = items.filter((s) => !s.sub || !subIds.has(s.sub));
        const groups = subs.map((sub) => ({ sub, items: items.filter((s) => s.sub === sub.id) }));
        const renderProd = (s) => {
          const tekort = s.have < s.want;
          const sp = s.pid ? prodById[s.pid] : null;
          const pimg = prodImgOf(s.pid); // ADR-035: foto van het voorkeurproduct bij de naam
          const lifted = stockDrag && stockDrag.fromI === s.i;
          return (
            <div key={s.i} data-stocki={s.i}>
              {stockDrag && stockDrag.overI === s.i && stockDrag.overSub == null && <div className="insertline" />}
              <div
                className={`flex items-center gap-2 px-3 py-2 flex-wrap${lifted ? " draglift" : ""}`}
                style={editing ? { touchAction: "none" } : undefined}
                onPointerDown={prodPointerDown(s.i, editing)}
                onPointerMove={prodPointerMove}
                onPointerUp={prodPointerUp}
                onPointerCancel={prodPointerCancel}
              >
                <span className="flex-1 min-w-0 text-sm flex items-center gap-1.5">
                  {pimg && <img src={pimg} alt="" className="w-6 h-6 rounded-md object-cover shrink-0" />}
                  {s.pid ? (
                    <button type="button" className="prodlink" onClick={() => openProdCard("stock-" + s.i, s.pid)}>{sp ? sp.name : s.name}</button>
                  ) : (
                    s.name
                  )}
                </span>
                <span className="flex items-center gap-1" title="Huidige voorraad">
                  <button className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-stone-600" onClick={() => bumpHave(s.i, -1)}>−</button>
                  <span className={`w-6 text-center text-sm font-medium ${tekort ? "tekort" : "text-stone-700"}`}>{s.have}</span>
                  <button className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-stone-600" onClick={() => bumpHave(s.i, 1)}>+</button>
                </span>
                {editing && (
                  <span className="flex items-center gap-1" title="Gewenste voorraad aanpassen">
                    <button className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-stone-600" onClick={() => bumpWant(s.i, -1)}>−</button>
                    <span className="w-6 text-center text-sm font-medium text-stone-700">{s.want}</span>
                    <button className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-stone-600" onClick={() => bumpWant(s.i, 1)}>+</button>
                  </span>
                )}
                {editing && <button className="text-stone-300 hover:text-red-500 text-sm" title="Product verwijderen" onClick={() => deleteProduct(s.i)}>✕</button>}
              </div>
              {renderProductCard("stock-" + s.i)}
            </div>
          );
        };
        const renderSubHead = (sub, count) => (
          <div
            key={sub.id}
            data-subid={sub.id}
            className={`subhead${stockDrag && stockDrag.overSub === sub.id ? " droptarget" : ""}`}
          >
            <span>▤ {sub.name}</span>
            {editing && (
              <button
                className={`subdel${count > 0 ? " dis" : ""}`}
                disabled={count > 0}
                title={count > 0 ? t("Sublocatie verwijderen kan pas als er geen producten meer in staan") : t("Sublocatie verwijderen")}
                onClick={() => deleteSubLocation(loc.id, sub.id)}
              >
                ✕
              </button>
            )}
          </div>
        );
        return (
          <div key={loc.id} className="bg-white rounded-xl shadow-sm mb-3 overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2.5">
              <button className="text-stone-400 text-xs w-4 shrink-0" title={open ? "Inklappen" : "Uitklappen"} onClick={() => toggleLoc(loc.id)}>
                {open ? "▾" : "▸"}
              </button>
              <button className="rowhead flex-1 text-left min-w-0 font-medium text-sm truncate" onClick={() => toggleLoc(loc.id)}>
                {loc.name}
              </button>
              <span className="text-xs text-stone-400 shrink-0" title={items.length === 1 ? t("{n} product", { n: items.length }) : t("{n} producten", { n: items.length })}>
                {items.length}
              </span>
              <button
                className={`iconbtn bare${editing ? " on" : ""}`}
                title={editing ? "Gewenste hoeveelheden niet meer bewerken" : "Gewenste hoeveelheden in deze locatie bewerken"}
                onClick={() => setEditLoc(editing ? null : loc.id)}
              >
                ✏️
              </button>
              <button
                className={`delbtn${items.length ? " dis" : ""}`}
                disabled={items.length > 0}
                title={items.length ? "Verwijderen kan pas als er geen producten meer aan deze locatie hangen" : "Locatie verwijderen"}
                onClick={() => deleteLocation(loc.id)}
              >
                🗑️
              </button>
            </div>
            {open && (
              <div className="border-t border-stone-100">
                {editing && addSubRow === loc.id && (
                  <div className="flex items-center gap-2 px-3 py-2 border-b border-stone-100 bg-stone-50">
                    <input
                      className="flex-1 min-w-0 border rounded-lg px-2 py-1.5 text-sm"
                      value={newSubName}
                      placeholder={t("Naam van de sublocatie…")}
                      autoCapitalize="none"
                      onChange={(e) => setNewSubName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSubLocation(loc.id); } }}
                    />
                    <button className="iconbtn on" title={t("Sublocatie toevoegen")} disabled={!newSubName.trim()} onClick={() => addSubLocation(loc.id)}>✓</button>
                    <button className="text-stone-300 hover:text-red-500 text-sm" title="Annuleren" onClick={() => { setAddSubRow(null); setNewSubName(""); }}>✕</button>
                  </div>
                )}
                {editing && addSubRow !== loc.id && (
                  <button className="addrow" onClick={() => { setAddSubRow(loc.id); setNewSubName(""); }}>＋ {t("Sublocatie toevoegen")}</button>
                )}
                <div className="divide-y divide-stone-100">
                  {groups.map((g) => (
                    <div key={g.sub.id}>
                      {renderSubHead(g.sub, g.items.length)}
                      {stockDrag && stockDrag.overSub === g.sub.id && <div className="insertline" />}
                      {g.items.map(renderProd)}
                    </div>
                  ))}
                  {rest.length > 0 && (
                    <div>
                      {subs.length > 0 && <div className="subhead"><span>{t("Zonder sublocatie")}</span></div>}
                      {rest.map(renderProd)}
                    </div>
                  )}
                  {items.length === 0 && (
                    <div className="px-3 py-3 text-sm text-stone-400 text-center">Nog geen producten in deze locatie.</div>
                  )}
                </div>
                {editing && (addProdRow === loc.id ? (
                  <div className="flex items-center gap-2 px-3 py-2 border-t border-stone-100 bg-stone-50">
                    <span className="grow suggest-wrap" style={{ flex: 1.4 }}>
                      <input
                        className="w-full border rounded-lg px-2 py-1.5 text-sm"
                        value={newProdRow.name}
                        placeholder="Productnaam…"
                        onChange={(e) => { setNewProdRow({ ...newProdRow, name: e.target.value }); setProdRowSuggest(e.target.value.trim().length >= 2); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addProductRow(loc.id); } }}
                      />
                      {prodRowSuggest && newProdRow.name.trim().length >= 2 && (
                        <div className="suggest-list">
                          {matchProducts(products, newProdRow.name.trim().toLowerCase()).map((s2) => (
                            <div key={s2.id} className="suggest-item" onMouseDown={(e) => { e.preventDefault(); setNewProdRow({ ...newProdRow, name: s2.name }); setProdRowSuggest(false); }}>
                              <span>{highlightMatch(s2.name, newProdRow.name.trim().toLowerCase())}</span>
                              <span className="text-[10px] text-stone-400 shrink-0">{s2.cat}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </span>
                    <span className="text-[10px] text-stone-400 shrink-0">gewenst</span>
                    <span className="stepper shrink-0">
                      <button onClick={() => setNewProdRow({ ...newProdRow, want: Math.max(0, newProdRow.want - 1) })}>−</button>
                      <span>{newProdRow.want}</span>
                      <button onClick={() => setNewProdRow({ ...newProdRow, want: newProdRow.want + 1 })}>+</button>
                    </span>
                    <button className="iconbtn on" title="Toevoegen" disabled={!newProdRow.name.trim()} onClick={() => addProductRow(loc.id)}>✓</button>
                    <button className="text-stone-300 hover:text-red-500 text-sm" title="Annuleren" onClick={() => { setAddProdRow(null); setNewProdRow({ name: "", want: 1 }); setProdRowSuggest(false); }}>✕</button>
                  </div>
                ) : (
                  <button className="addrow" onClick={() => setAddProdRow(loc.id)}>＋ Product toevoegen</button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {addLocOpen && (
        <div className="bg-white rounded-xl shadow-sm mb-3 p-3 flex gap-2 items-center">
          <input
            value={newLocName}
            onChange={(e) => setNewLocName(e.target.value)}
            placeholder="Naam van de locatie…"
            className="flex-1 border rounded-lg px-3 py-2 text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLocation();
              }
            }}
          />
          <button className="iconbtn on" title="Locatie toevoegen" onClick={addLocation}>✓</button>
          <button
            className="delbtn"
            title="Annuleren"
            onClick={() => {
              setAddLocOpen(false);
              setNewLocName("");
            }}
          >
            ✕
          </button>
        </div>
      )}
      <button className="addcard" onClick={() => setAddLocOpen((v) => !v)}>
        ＋ Locatie toevoegen
      </button>

    </div>
  );


  return { renderStockTab };
}
