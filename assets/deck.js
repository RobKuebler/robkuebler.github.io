/* Shared boot for every deck in /presentations/. Load after reveal.js and its plugins:
     <script src="/assets/deck.js"></script>
     <script>Deck.start({ plugins: [RevealHighlight] }).then(...)</script>
   The canvas is 1280×720; every size in deck.css and in the decks assumes it. */
window.Deck = {
  /* Read a design token ("--evergreen-800") so charts never carry their own hex. */
  token: name => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),

  /* Start reveal.js with the house settings. opts.plugins are added to RevealNotes; opts.config overrides. */
  start(opts = {}) {
    // Slide backgrounds via reveal (so they also survive PDF export): each slide's own --bg
    document.querySelectorAll('.reveal .slides > section').forEach(sec =>
      sec.setAttribute('data-background-color', getComputedStyle(sec).getPropertyValue('--bg').trim()));

    // ?read shows every build step at once, for reading the deck without the talk
    const reading = new URLSearchParams(location.search).has('read');
    // Slide numbers in the URL (#/5) only where the URL can be changed:
    // sandboxed previews (about:srcdoc) refuse history.replaceState.
    const canUseHash = ['http:', 'https:', 'file:'].includes(location.protocol);

    return Reveal.initialize({
      width: 1280, height: 720, margin: 0, center: false,
      pdfSeparateFragments: false, fragments: !reading,
      hash: canUseHash, respondToHashChanges: canUseHash,
      slideNumber: 'c/t', transition: 'fade', backgroundTransition: 'fade',
      ...opts.config,
      plugins: [RevealNotes, ...(opts.plugins || [])],
    });
  },
};
