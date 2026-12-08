import { signInWithGoogle } from "../../app/sign-in-action";
import { CategoryDiscovery, IngredientDiscovery } from "./discovery";
import { IngredientDemo } from "./ingredient-demo";
import { Brand, PublicNavigation } from "./public-navigation";

export function PublicLanding({ signInFailed = false }: { signInFailed?: boolean } = {}) {
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <PublicNavigation />
    <main id="main-content">
      {signInFailed ? <div className="site-container"><p role="alert" className="signin-alert">Sign-in failed</p></div> : null}
      <section className="site-container landing-hero" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="eyebrow"><span className="little-star" aria-hidden="true">✳</span> A little knowledge changes everything.</p>
          <h1 id="hero-title">Know what goes<br /> into your <span className="word-highlight">life.</span></h1>
          <p className="hero-description">From your morning cereal to your favorite skincare products, Ingredia helps you understand what’s really inside the products you use every day.</p>
          <div className="button-row"><form action={signInWithGoogle}><button type="submit" className="button button-forest">Scan a product <span aria-hidden="true">↗</span></button></form><a href="#ingredient-example" className="button button-outline">Try an example <span aria-hidden="true">→</span></a></div>
          <p className="hero-footnote"><span aria-hidden="true">◎</span> Complex ingredients. Simple explanations.</p>
        </div>
        <IngredientDemo />
      </section>
      <div className="ingredient-ribbon" aria-hidden="true"><span>Less label confusion.</span><span>More everyday understanding.</span><span>A little more curiosity.</span><span>Less label confusion.</span></div>
      <section className="site-container section-space" aria-labelledby="category-heading">
        <div className="section-intro"><div><p className="eyebrow">Small print. Big discoveries.</p><h2 id="category-heading">What’s hiding in your<br />everyday products?</h2></div><p>Different products. Familiar questions.<br />Let’s start with what’s on the label.</p></div>
        <CategoryDiscovery />
      </section>
      <section id="how-it-works" className="how-section section-space" aria-labelledby="how-heading"><div className="site-container">
        <p className="eyebrow">From fine print to a clearer picture</p><h2 id="how-heading">A closer look.<br />In three simple steps.</h2>
        <ol className="steps"><li><span className="step-number">01</span><div className="step-drawing" aria-hidden="true">▣ <span>↗</span></div><h3>Capture</h3><p>Take a photo of a product’s ingredient label or use an existing image.</p></li><li><span className="step-number">02</span><div className="step-drawing decode-drawing" aria-hidden="true">Aa <span>→</span> aa</div><h3>Decode</h3><p>Explore ingredient matches and plain-language explanations of unfamiliar names.</p></li><li><span className="step-number">03</span><div className="step-drawing" aria-hidden="true">◎ <span>✓</span></div><h3>Understand</h3><p>Discover ingredient purposes and relevant considerations for your everyday choices.</p></li></ol>
      </div></section>
      <section className="site-container section-space curiosity-section" aria-labelledby="curiosity-heading"><div><p className="eyebrow">Familiar things. Unfamiliar names.</p><h2 id="curiosity-heading">You probably use<br />these ingredients<br /><em>every day.</em></h2><p className="section-description">A scientific name doesn’t have to be a mystery.<br />See how many you recognize.</p></div><IngredientDiscovery /></section>
      <section id="about" className="site-container section-space trust-section" aria-labelledby="trust-heading"><div><p className="eyebrow">Curiosity over concern</p><h2 id="trust-heading">More context.<br />Less guesswork.</h2><p className="section-description">An unfamiliar name doesn’t make an ingredient bad. We’re here to help you understand, not tell you what to fear.</p></div><div className="trust-principles">
        <article><span>01</span><div><h3>Plain language, always.</h3><p>Ingredient functions explained in words you don’t need a chemistry degree to understand.</p></div></article>
        <article><span>02</span><div><h3>Your preferences. Your perspective.</h3><p>Signed-in preferences highlight matching ingredient flags. Context and product category still matter.</p></div></article>
        <article><span>03</span><div><h3>Honest about what we know.</h3><p>Coverage is growing. Unknown matches stay unknown, and a label alone cannot describe a product’s overall safety.</p></div></article>
      </div><p className="education-note">Ingredia provides educational information, not professional medical advice. The examples on this page are illustrative, not a complete ingredient reference.</p></section>
      <section className="final-cta"><div className="site-container"><p className="eyebrow">A little clarity goes a long way.</p><h2>Your products shouldn’t<br />be a mystery.</h2><p>Start understanding the ingredients behind the products you use every day.</p><div className="button-row"><form action={signInWithGoogle}><button type="submit" className="button button-lime">Scan a product <span aria-hidden="true">↗</span></button></form><a href="#ingredient-example" className="button button-light-outline">Try an example <span aria-hidden="true">→</span></a></div></div></section>
    </main>
    <footer className="site-container site-footer"><Brand /><p>A little knowledge changes everything.</p><a href="#about">Our approach ↑</a></footer>
  </>;
}
