"use client";

import { useEffect, useRef, useState } from "react";
import { categories, exampleFor, type CategoryId } from "./examples";
import { ProductArt } from "./product-art";

// A category tile can select an example without sharing any private app state.
export function selectExample(id: CategoryId) {
  window.dispatchEvent(new CustomEvent("ingredia:example", { detail: id }));
  document.getElementById("ingredient-example")?.focus();
}

export function IngredientDemo() {
  const [categoryId, setCategoryId] = useState<CategoryId>("skincare");
  const [selected, setSelected] = useState(0);
  const [scanning, setScanning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const category = exampleFor(categoryId);
  const ingredient = category.ingredients[selected] ?? category.ingredients[0];

  function changeCategory(id: CategoryId) {
    if (timer.current) clearTimeout(timer.current);
    setScanning(false);
    setCategoryId(id);
    setSelected(0);
  }

  useEffect(() => {
    const handleExample = (event: Event) => {
      const id = (event as CustomEvent).detail;
      if (categories.some((item) => item.id === id)) changeCategory(id);
    };
    window.addEventListener("ingredia:example", handleExample);
    return () => {
      window.removeEventListener("ingredia:example", handleExample);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function simulateScan() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSelected(0);
      return;
    }
    setScanning(true);
    timer.current = setTimeout(() => { setScanning(false); setSelected(0); }, 700);
  }

  return (
    <section id="ingredient-example" tabIndex={-1} className={`ingredient-demo tone-${category.color}`} aria-label="Interactive ingredient example">
      <div className="demo-topline"><span className="eyebrow">A closer look</span><span className="example-pill">Interactive example</span></div>
      <div className="category-switch" aria-label="Example product category">
        {categories.map((item) => <button key={item.id} type="button" aria-pressed={item.id === categoryId} onClick={() => changeCategory(item.id)}>{item.label}</button>)}
      </div>
      <div className="demo-product">
        <div className={scanning ? "art-wrap is-scanning" : "art-wrap"}><ProductArt kind={category.kind} />{scanning && <span className="scan-line" />}</div>
        <div className="demo-label"><p className="eyebrow">Example label</p><h3>{category.product}</h3><p className="label-caption">INGREDIENTS</p>
          <div className="ingredient-tokens">{category.ingredients.map((item, index) => <button type="button" key={item.name} aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.name}</button>)}</div>
          <button className="text-action" type="button" disabled={scanning} onClick={simulateScan}>{scanning ? "Simulating scan…" : "↗ Try a sample scan"}</button>
        </div>
      </div>
      <div className="ingredient-answer" aria-live="polite" aria-atomic="true">
        <span className="eyebrow">{category.label} · decoded</span>
        <p className="translation">{ingredient.name} <span aria-hidden="true">↗</span></p>
        <h3 key={ingredient.name} className="answer-name">{ingredient.common}</h3>
        <p>{ingredient.explanation}</p>
        <dl><div><dt>Why it’s used</dt><dd>{ingredient.purpose}</dd></div><div><dt>Keep in mind</dt><dd>{ingredient.consideration}</dd></div></dl>
      </div>
      <p className="demo-note">Illustrative data, not an actual scan result. Select an ingredient to explore.</p>
    </section>
  );
}
