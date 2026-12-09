"use client";

import { useState } from "react";
import { categories, discoveries } from "./examples";
import { selectExample } from "./ingredient-demo";
import { ProductArt } from "./product-art";

export function CategoryDiscovery() {
  return <div className="discovery-grid">{categories.map((category, index) => (
    <button key={category.id} type="button" className={`discovery-tile tone-${category.color}`} onClick={() => selectExample(category.id)}>
      <span className="tile-number">0{index + 1} <span aria-hidden="true">↗</span></span>
      <ProductArt kind={category.kind} /><h3>{category.label}</h3><p>{category.description}</p><span className="tile-link">Explore an example <span aria-hidden="true">→</span></span>
    </button>
  ))}</div>;
}

export function IngredientDiscovery() {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const item = discoveries[index];
  return <div className="curiosity-game">
    <p className="eyebrow">An everyday ingredient in disguise</p>
    <h3>{item.name}</h3>
    <div className="reveal-space" aria-live="polite" aria-atomic="true">
      {revealed ? <><p className="revealed-name">It’s {item.common}.</p><p>{item.explanation}</p></> : <p>You might already know it by another name.</p>}
    </div>
    <div className="button-row"><button type="button" className="button button-lime" onClick={() => setRevealed(true)} disabled={revealed}>{revealed ? "Answer revealed" : "Reveal the familiar name"}</button>
      <button type="button" className="text-action" onClick={() => { setIndex((index + 1) % discoveries.length); setRevealed(false); }}>Discover another ingredient <span aria-hidden="true">→</span></button></div>
    <p className="demo-note">Educational example · {index + 1} of {discoveries.length}</p>
  </div>;
}
