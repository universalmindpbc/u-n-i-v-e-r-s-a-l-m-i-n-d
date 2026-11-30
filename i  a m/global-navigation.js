(() => {
  const VERSION = "global-navigation-canonical-14";
  const scriptUrl = document.currentScript?.src || window.location.href;
  const stylesheetUrl = new URL("global-navigation.css?v=ba8148ef9217-menu-1", scriptUrl).href;

  function ensureStylesheet() {
    let stylesheet = document.querySelector("link[data-global-navigation-styles]");
    if (!stylesheet) {
      stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.dataset.globalNavigationStyles = VERSION;
      document.head.append(stylesheet);
    }
    if (stylesheet.href !== stylesheetUrl) stylesheet.href = stylesheetUrl;
  }

  function inferCurrentNav() {
    const route = window.PortalRoutes?.resolve();
    if (route?.portal === "iam" && route.id !== "document") return route.id;
    if (document.body?.dataset.currentNav) return document.body.dataset.currentNav;

    const page = window.location.pathname.split("/").pop() || "index.html";
    const pageMap = {
      "index.html": "home",
      "adaptive-environment-television.html": "home",
      "adaptive-music-video.html": "home",
      "cafe-del-mar-home.html": "home",
      "about.html": "about",
      "program.html": "program",
      "technology-citizen-needs.html": "technology",
      "technology-inference-engine.html": "technology",
      "science.html": "science",
      "research.html": "research",
      "light.html": "research",
      "light": "research",
      "business-model.html": "business-model",
      "traction.html": "traction",
      "impact.html": "impact",
      "privacy-first.html": "privacy-first",
      "vogue-self-report.html": "check-in",
      "our-team.html": "our-team",
      "our-team-concept.html": "our-team",
      "shop.html": "shop",
    };
    return pageMap[page] || "";
  }

  function keepExpandedSubmenuVisible(navItem) {
    const itemName = navItem?.dataset.navItem || "";
    const submenu = itemName
      ? document.querySelector(`[data-nav-submenu="${itemName}"]`)
      : null;
    if (!submenu || submenu.hasAttribute("data-mobile-editorial-hidden")) return;

    const menu = navItem.closest(".global-nav-menu");
    const destination = submenu.querySelector("a, button") || submenu;
    if (!menu || !destination) return;

    const reveal = () => {
      if (!submenu.classList.contains("is-open")) return;
      const menuRect = menu.getBoundingClientRect();
      const destinationRect = destination.getBoundingClientRect();
      const safeInset = 18;
      const bottomOverflow = destinationRect.bottom - (menuRect.bottom - safeInset);
      if (bottomOverflow > 0) menu.scrollTop += bottomOverflow;
    };

    window.requestAnimationFrame(reveal);
    window.setTimeout(reveal, 560);
  }

  function bindSubmenuVisibility() {
    if (window.__iamGlobalSubmenuVisibilityBound) return;
    window.__iamGlobalSubmenuVisibilityBound = true;
    document.addEventListener("click", (event) => {
      const navItem = event.target.closest?.("[data-nav-item]");
      if (navItem) keepExpandedSubmenuVisible(navItem);
    }, true);
  }

  function render(host = document.querySelector("[data-global-nav-host]")) {
    if (!host) return null;

    document.querySelectorAll("[data-global-nav]").forEach((nav) => nav.remove());

    const currentNav = inferCurrentNav();
    const shopReturn = currentNav === "shop" ? " data-shop-return-music" : "";
    const template = document.createElement("template");
    template.innerHTML = `
      <aside class="global-nav" data-global-nav data-global-navigation-version="${VERSION}" aria-hidden="true" aria-label="Global navigation">
        <div class="global-nav-scrim" data-nav-close></div>
        <div class="global-nav-content">
          <a class="global-nav-brand" href="index.html"${shopReturn} aria-label="Universal Mind i am homepage">
            <img class="global-nav-mark" src="a s s e t s/Universal Mind [ I o H ] Logo 512.png" alt="" decoding="async">
            <span class="global-nav-lockup">
              <span class="global-nav-name">universalmind</span>
              <span class="global-nav-slash">/</span>
              <strong>i am</strong>
            </span>
          </a>
          <nav class="global-nav-menu" aria-label="Primary">
<a class="global-nav-item" href="/iam/tv/" data-nav-item="home"${shopReturn}>tv</a>
<a class="global-nav-item" href="/iam/about/" data-nav-item="about">about</a>
<a class="global-nav-item" href="/iam/program/" data-nav-item="program">program</a>
<a class="global-nav-item" href="/iam/technology/" data-nav-item="technology" aria-expanded="false">technology</a>
<div class="global-nav-submenu" data-nav-submenu="technology"><a href="/iam/technology/" data-nav-subitem="technology-needs">learn how we understand your needs</a><a href="/iam/technology/recommendations/" data-nav-subitem="technology-recommendations">learn how we recommend content</a></div>
<a class="global-nav-item" href="/iam/science/" data-nav-item="science">science</a>
<a class="global-nav-item" href="/iam/research/" data-nav-item="research" aria-expanded="false" aria-controls="global-nav-research">research</a>
<div class="global-nav-submenu" id="global-nav-research" data-nav-submenu="research"><a href="/iam/research/" data-nav-subitem="research-rct">rct</a><a href="/iam/research/computer-vision/" data-nav-subitem="research-computer-vision">computer vision</a><a href="/informatics/" data-nav-subitem="research-informatics" target="_blank" rel="noopener noreferrer">informatics</a><a href="/study" data-nav-subitem="research-participate">participate</a></div>
<a class="global-nav-item" href="/iam/privacy-first/" data-nav-item="privacy-first">privacy first</a>
<button class="global-nav-item global-nav-more" type="button" data-nav-more aria-expanded="false" aria-controls="global-nav-more-items" aria-label="Show more navigation">
  <svg viewBox="0 0 88 24" aria-hidden="true" focusable="false"><path d="M4 12h16M12 4v16M36 12h16M44 4v16M68 12h16M76 4v16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>
</button>
<div class="global-nav-more-items" id="global-nav-more-items" data-nav-more-items hidden>
<a class="global-nav-item" href="/iam/business-model/" data-nav-item="business-model">business model</a>
<a class="global-nav-item" href="/iam/traction/" data-nav-item="traction">traction</a>
<a class="global-nav-item" href="/iam/impact/" data-nav-item="impact">impact</a>
<a class="global-nav-item" href="/iam/check-in/" data-nav-item="check-in">check in</a>
<a class="global-nav-item" href="/iam/our-team/" data-nav-item="our-team">our team</a>
<a class="global-nav-item" href="/iam/shop/" data-nav-item="shop" aria-expanded="false">shop</a>
<div class="global-nav-submenu" data-nav-submenu="shop"><a href="/iam/shop/" data-nav-subitem="shop-james-bondage-health">james bondage health - now open</a></div>
<a class="global-nav-item" href="mailto:bk@universalmind.tv?subject=I%20Am%20Vogue%20%7C%20Referral" data-nav-item="contact">contact</a>
</div>
</nav>
          <p class="global-nav-citation">
            A Direct Response To Orygen + Phoenix Australia’s
            <a href="https://www.orygen.org.au/Policy-Centre/Policy-Areas/Population-groups/The-next-post/Orygen_Young_veterans-Policy-paper_Mar2018edition_?ext=.pdf" target="_blank" rel="noreferrer">“The Next Post: Young people transitioning from military service and their mental health”</a>
          </p>
        </div>
      </aside>`;

    const nav = template.content.firstElementChild;
    // Resolve the shared menu from its own directory, including on the /light alias.
    nav.querySelectorAll("a[href], img[src]").forEach((element) => {
      const attribute = element.tagName === "A" ? "href" : "src";
      element.setAttribute(attribute, new URL(element.getAttribute(attribute), scriptUrl).href);
    });
    const activeItem = nav.querySelector(`[data-nav-item="${currentNav}"]`);
    activeItem?.classList.add("is-active");
    activeItem?.setAttribute("aria-current", "page");
    const more = nav.querySelector("[data-nav-more]");
    const moreItems = nav.querySelector("[data-nav-more-items]");
    more.addEventListener("click", () => {
      const expanded = more.getAttribute("aria-expanded") !== "true";
      more.setAttribute("aria-expanded", String(expanded));
      more.setAttribute("aria-label", expanded ? "Show fewer navigation options" : "Show more navigation");
      moreItems.hidden = !expanded;
    });
    // Every opening starts with the compact menu, including after a secondary link.
    new MutationObserver(() => {
      if (nav.getAttribute("aria-hidden") !== "true") return;
      more.setAttribute("aria-expanded", "false");
      more.setAttribute("aria-label", "Show more navigation");
      moreItems.hidden = true;
      nav.querySelector(".global-nav-menu").scrollTop = 0;
    }).observe(nav, {attributes: true, attributeFilter: ["aria-hidden"]});
    host.replaceWith(nav);
    return nav;
  }

  ensureStylesheet();
  bindSubmenuVisibility();
  const api = { version: VERSION, render };
  window.IAMGlobalNavigation = api;
  render();
})();
