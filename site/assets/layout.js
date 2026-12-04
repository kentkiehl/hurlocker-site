/* Shared header/footer, header scroll state, mobile nav, active link, scroll reveals, analytics beacon. */
(function () {
  const C = window.SITE_CONFIG || {};
  const header = `<header class="site-header solid"><div class="wrap">
    <a class="brand" href="./"><span class="brand-mark" aria-hidden="true"><img src="assets/logo-mark.png" alt="" width="26" height="26"></span><span>Margo <b>Hurlocker</b></span></a>
    <button class="nav-toggle" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span></span></button>
    <nav class="nav" id="nav" aria-label="Main">
      <a href="research.html">Research</a>
      <a href="projects.html">Projects</a>
      <a href="publications.html">Publications</a>
      <a href="talks.html">Talks</a>
      <a href="news.html">News</a>
      <a href="people.html">People</a>
      <div class="menu"><a href="about-margo.html" class="menu-btn" aria-haspopup="true" aria-expanded="false">About ▾</a>
        <div class="menu-list"><a href="about-margo.html">Biography &amp; CV</a><a href="resources.html">Resources &amp; teaching</a><a href="network.html">Collaborator network</a><a href="bibliometrics.html">Bibliometrics</a><a href="about.html">About this site</a></div></div>
      <a href="contact.html">Contact</a>
    </nav></div></header>`;
  const footer = `<footer class="site-footer"><div class="wrap">
    <div><strong>Margo C. Hurlocker, PhD</strong>Associate Professor in the Department of Psychology at the University of New Mexico and director of the Behavioral Health, Implementation, and Prevention (BHIP) Lab. She studies substance use and co-occurring mental and physical health problems: risk factors, prevention and harm reduction, treatment, and how to put services that work into practice. <span id="foot-updated"></span></div>
    <div><strong>Site</strong><ul><li><a href="research.html">Research</a></li><li><a href="projects.html">Funded projects</a></li><li><a href="publications.html">Publications</a></li><li><a href="talks.html">Talks</a></li><li><a href="news.html">News</a></li><li><a href="people.html">People</a></li><li><a href="contact.html">Contact</a></li><li><a href="feed.xml">RSS: new papers</a></li></ul></div>
    <div><strong>Elsewhere</strong><ul><li><a href="https://bhiplab.org/" target="_blank" rel="noopener">BHIP Lab</a></li><li><a href="https://psych.unm.edu/people/faculty/profile/margo-hurlocker.html" target="_blank" rel="noopener">UNM Psychology</a></li><li><a href="https://casaa.unm.edu/" target="_blank" rel="noopener">CASAA</a></li><li><a href="https://orcid.org/0000-0002-8726-6412" target="_blank" rel="noopener">ORCID</a></li><li><a href="https://pubmed.ncbi.nlm.nih.gov/?term=Hurlocker+MC%5BAuthor%5D+OR+Villarosa-Hurlocker+MC%5BAuthor%5D&sort=date" target="_blank" rel="noopener">PubMed</a></li><li><a href="about.html">About this site</a></li></ul></div>
    <div class="credit-row"><span class="credit">Margo C. Hurlocker · Department of Psychology · University of New Mexico · Albuquerque, NM · Site design after <a href="https://torwager.github.io/canlab/" target="_blank" rel="noopener">Tor Wager's CANlab site</a></span></div>
  </div></footer>`;
  const h = document.getElementById("site-header"); if (h) h.outerHTML = header;
  const f = document.getElementById("site-footer"); if (f) f.outerHTML = footer;

  const hdr = document.querySelector(".site-header");
  const onScroll = () => hdr && hdr.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  if (window.CL) CL.updateListBadge();
  // "My list" lives in the footer: mirror the star count there
  const here = (location.pathname.split("/").pop() || "index.html");
  document.querySelectorAll(".nav a").forEach(a => { if (a.getAttribute("href") === here) a.classList.add("active"); });
  if (here.startsWith("paper")) document.querySelectorAll('.nav a[href="publications.html"]').forEach(a => a.classList.add("active"));

  const toggle = document.querySelector(".nav-toggle"), nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => { const open = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", String(open)); });
    nav.addEventListener("click", e => { if (e.target.tagName === "A" && !e.target.classList.contains("menu-btn")) nav.classList.remove("open"); });
  }
  document.querySelectorAll(".menu-btn").forEach(b => b.addEventListener("click", e => { const m = b.parentElement; if (!m.classList.contains("open") && window.matchMedia("(hover: none)").matches) { e.preventDefault(); m.classList.add("open"); b.setAttribute("aria-expanded", "true"); } }));

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rvs = document.querySelectorAll(".rv");
  if (reduce || !("IntersectionObserver" in window)) { rvs.forEach(el => el.classList.add("in")); }
  else { const io = new IntersectionObserver(entries => { entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { threshold: 0.12 }); rvs.forEach(el => io.observe(el)); }

  // Cookie-free analytics (Cloudflare Web Analytics) once a token is configured
  if (C.cfAnalyticsToken) { const s = document.createElement("script"); s.defer = true; s.src = "https://static.cloudflareinsights.com/beacon.min.js"; s.setAttribute("data-cf-beacon", JSON.stringify({ token: C.cfAnalyticsToken })); document.head.appendChild(s); }
  // Private visit counter (GoatCounter, no cookies). Counts only on the live site, not previews or local copies.
  if (C.goatcounterCode && /(^|\.)github\.io$/.test(location.hostname)) { const g = document.createElement("script"); g.async = true; g.src = "https://gc.zgo.at/count.js"; g.setAttribute("data-goatcounter", "https://" + C.goatcounterCode + ".goatcounter.com/count"); document.head.appendChild(g); }
})();
