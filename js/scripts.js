//
// Scripts
//

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------------------
  // Intro — a FLIP shared-element transition.
  //
  // The masthead <h1> is the only "Ali Hilal" that ever exists. We measure
  // where it naturally sits (Last), transform it to the centre of the viewport
  // (Invert), type into it, then release the transform (Play) so it glides
  // home while the rest of the page fades in around it. Nothing is handed off
  // between two elements, so there is no seam to see.
  //
  // Only transform and opacity change, so the browser never re-lays-out mid
  // animation.
  // ---------------------------------------------------------------------------

  var heroName = document.getElementById("heroName");
  var heroText = document.getElementById("heroNameText");
  var veil = document.getElementById("introVeil");

  var NAME = "Ali Hilal";
  var TYPE_SPEED = 85; // ms per character
  var START_DELAY = 220; // beat before the first character lands
  var HOLD = 480; // rest on the finished name before it moves
  var FLIGHT = 950; // heading travelling to its real position
  var VEIL_FADE = 750; // must match .intro-veil.is-fading
  var INTRO_SCALE = 1.08; // slightly larger while centred, settles to 1
  var FONT_WAIT = 1500; // don't measure against a fallback font forever

  // ease-out: fast departure, gentle settle.
  var FLIGHT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

  function initIntro() {
    var pending = root.classList.contains("intro-pending");

    // Nothing to do when the inline head script opted out (reduced motion) or
    // the markup is missing.
    if (!pending || reduceMotion || !heroName || !heroText || !veil) {
      endIntro();
      return;
    }

    var timers = [];
    var caret = null;
    var revealed = false;

    function later(fn, delay) {
      timers.push(window.setTimeout(fn, delay));
    }

    function clearTimers() {
      timers.forEach(window.clearTimeout);
      timers.length = 0;
    }

    function endIntroFully() {
      clearTimers();
      removeCaret();
      heroText.textContent = NAME;
      heroName.style.transition = "";
      heroName.style.transform = "";
      heroName.style.willChange = "";
      heroName.classList.remove("is-placed");
      if (veil.parentNode) {
        veil.parentNode.removeChild(veil);
      }
      endIntro();
      document.removeEventListener("keydown", skip);
      document.removeEventListener("pointerdown", skip);
    }

    function removeCaret() {
      if (caret && caret.parentNode) {
        caret.parentNode.removeChild(caret);
      }
      caret = null;
    }

    // Hand the page over: release the transform and let everything fade up.
    function reveal(flightMs) {
      if (revealed) {
        return;
      }
      revealed = true;
      clearTimers();
      removeCaret();
      heroText.textContent = NAME;

      // Dropping intro-active here releases the scroll lock, so the page is
      // usable while the heading is still settling.
      root.classList.remove("intro-pending", "intro-active");
      root.classList.add("intro-reveal");
      veil.classList.add("is-fading");

      heroName.style.transition = "transform " + flightMs + "ms " + FLIGHT_EASING;
      heroName.style.transform = "translate3d(0, 0, 0) scale(1)";

      later(endIntroFully, Math.max(flightMs, VEIL_FADE) + 120);
    }

    function skip() {
      reveal(260);
    }

    // The intro must never trap anyone: any key or pointer press finishes it.
    document.addEventListener("keydown", skip);
    document.addEventListener("pointerdown", skip);

    root.classList.remove("intro-pending");
    root.classList.add("intro-active");
    veil.classList.add("is-on");

    // Backstop in case a measurement or a transitionend never arrives.
    later(function () {
      reveal(FLIGHT);
    }, FONT_WAIT + START_DELAY + NAME.length * TYPE_SPEED + HOLD + 1500);

    whenFontsReady(function () {
      if (revealed) {
        return;
      }

      // Measure with the full name in place: this is the "Last" position, and
      // the offsets have to be based on the finished width so the completed
      // name lands dead centre.
      heroText.textContent = NAME;
      var rect = heroText.getBoundingClientRect();
      var dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
      var dy = window.innerHeight / 2 - (rect.top + rect.height / 2);

      heroName.style.transform =
        "translate3d(" + dx + "px, " + dy + "px, 0) scale(" + INTRO_SCALE + ")";

      heroText.textContent = "";

      // Only now is it safe to show: it is empty and sitting at centre screen.
      heroName.classList.add("is-placed");

      caret = document.createElement("span");
      caret.className = "intro-caret";
      caret.setAttribute("aria-hidden", "true");
      heroName.appendChild(caret);

      later(typeNextCharacter, START_DELAY);
    });

    var index = 0;

    function typeNextCharacter() {
      if (revealed) {
        return;
      }

      index += 1;
      heroText.textContent = NAME.slice(0, index);

      if (index < NAME.length) {
        later(typeNextCharacter, TYPE_SPEED);
      } else {
        later(function () {
          reveal(FLIGHT);
        }, HOLD);
      }
    }
  }

  // Measuring before the webfont swaps in would place the heading using the
  // fallback's metrics and land the flight slightly off.
  function whenFontsReady(callback) {
    var done = false;

    function run() {
      if (!done) {
        done = true;
        callback();
      }
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(run).catch(run);
    }

    window.setTimeout(run, FONT_WAIT);
  }

  function endIntro() {
    root.classList.remove("intro-pending", "intro-active", "intro-reveal");
  }

  // ---------------------------------------------------------------------------
  // Navbar: hide on scroll down, reveal on scroll up.
  // ---------------------------------------------------------------------------

  var nav = document.getElementById("mainNav");
  var navToggle = document.getElementById("navToggle");
  var navMenu = document.getElementById("navMenu");

  // Ignore jitter below this, so the bar does not flicker on tiny scrolls.
  var SCROLL_DELTA = 8;

  function initNavAutoHide() {
    if (!nav) {
      return;
    }

    var lastScroll = window.scrollY;
    var ticking = false;

    function update() {
      ticking = false;

      // Clamp: iOS rubber-band overscroll reports negative offsets.
      var current = Math.max(window.scrollY, 0);
      var navHeight = nav.offsetHeight;

      // The bar is transparent at the very top so the hero glow reads as one
      // continuous wash; it only takes a backdrop once there is content behind
      // it. Set before the jitter threshold below, which would otherwise skip
      // the very first few pixels of scroll.
      nav.classList.toggle("is-scrolled", current > 8);

      if (Math.abs(current - lastScroll) < SCROLL_DELTA) {
        return;
      }

      // Always visible at the top of the page, and never hidden while the
      // mobile menu is open.
      var menuOpen = navMenu && navMenu.classList.contains("is-open");

      if (current > lastScroll && current > navHeight && !menuOpen) {
        nav.classList.add("is-hidden");
      } else {
        nav.classList.remove("is-hidden");
      }

      lastScroll = current;
    }

    // addEventListener rather than window.onscroll, so this never clobbers (or
    // gets clobbered by) another scroll handler. rAF keeps the layout read off
    // the scroll event itself.
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    // A reload part-way down the page, or a deep link like /#contact, starts
    // scrolled — without this the bar would stay transparent over content.
    update();
  }

  // ---------------------------------------------------------------------------
  // Mobile menu
  // ---------------------------------------------------------------------------

  function initNavToggle() {
    if (!navToggle || !navMenu) {
      return;
    }

    function setOpen(open) {
      navToggle.setAttribute("aria-expanded", String(open));
      navMenu.classList.toggle("is-open", open);
      // The bar and the dropdown need to read as a single panel while open.
      if (nav) {
        nav.classList.toggle("is-menu-open", open);
      }
    }

    navToggle.addEventListener("click", function () {
      setOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });

    // Close after picking a destination, and on Escape.
    navMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        navToggle.focus();
      }
    });

    // A resize past the breakpoint leaves the menu inline; drop the open state
    // so the toggle and the list do not disagree.
    window.addEventListener("resize", function () {
      if (window.innerWidth > 720) {
        setOpen(false);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Highlight the nav link for the section currently on screen.
  // ---------------------------------------------------------------------------

  function initActiveSection() {
    if (!("IntersectionObserver" in window) || !navMenu) {
      return;
    }

    var links = Array.prototype.slice.call(navMenu.querySelectorAll("a[href^='#']"));
    var sections = links
      .map(function (link) {
        return document.querySelector(link.getAttribute("href"));
      })
      .filter(Boolean);

    if (!sections.length) {
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }

          links.forEach(function (link) {
            var isCurrent = link.getAttribute("href") === "#" + entry.target.id;
            if (isCurrent) {
              link.setAttribute("aria-current", "true");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  // ---------------------------------------------------------------------------
  // Reveal content as it scrolls into view.
  //
  // Elements opt in with data-reveal. Siblings that share a parent are
  // staggered so a group settles in sequence rather than all at once. Each
  // element is unobserved once shown, so nothing re-animates on scroll-back.
  // ---------------------------------------------------------------------------

  var STAGGER_STEP = 70; // ms between siblings
  var STAGGER_MAX = 4; // cap, so a long list never crawls in
  var REVEAL_FAILSAFE = 3000;

  function initReveal() {
    var targets = document.querySelectorAll("[data-reveal]");

    if (!targets.length) {
      return;
    }

    function revealAll() {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add("is-visible");
      });
    }

    // Without an observer, or when motion is unwanted, show everything now
    // rather than leaving it stuck at opacity 0.
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealAll();
      return;
    }

    // Only from here on is anything hidden. Setting the class first means a
    // throw above this line leaves the page fully visible.
    root.classList.add("reveal-ready");

    var observerDelivered = false;

    // A decorative effect must never be able to hide content permanently. If
    // the observer has not delivered ANYTHING within this window, show
    // everything. Conditional on observerDelivered: an unconditional timer
    // would reveal the whole page at t+3s on a healthy load and the
    // scroll-reveal would effectively stop existing.
    //
    // Skipped while the tab is backgrounded — IntersectionObserver is paused
    // there, so firing would burn the effect before it is ever seen; becoming
    // visible re-arms it.
    function armFailsafe() {
      window.setTimeout(function () {
        if (!observerDelivered && !document.hidden) {
          revealAll();
        }
      }, REVEAL_FAILSAFE);
    }

    armFailsafe();

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !observerDelivered) {
        armFailsafe();
      }
    });

    var observer = new IntersectionObserver(
      function (entries) {
        observerDelivered = true;

        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }

          var el = entry.target;
          var siblings = el.parentNode
            ? el.parentNode.querySelectorAll(":scope > [data-reveal]")
            : [];
          var index = Array.prototype.indexOf.call(siblings, el);
          var step = Math.min(index < 0 ? 0 : index, STAGGER_MAX);

          el.style.transitionDelay = step * STAGGER_STEP + "ms";
          el.classList.add("is-visible");

          observer.unobserve(el);
        });
      },
      // Fire slightly before the element reaches the edge, so it is already
      // settling by the time it is properly in view.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 }
    );

    Array.prototype.forEach.call(targets, function (el) {
      observer.observe(el);
    });
  }

  // ---------------------------------------------------------------------------
  // Scroll progress bar
  // ---------------------------------------------------------------------------

  function initScrollProgress() {
    var bar = document.getElementById("scrollProgress");

    if (!bar) {
      return;
    }

    var ticking = false;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - window.innerHeight;
      // A page shorter than the viewport has nothing to report.
      var progress = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
      bar.style.transform = "scaleX(" + progress + ")";
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", update);
    update();
  }

  // ---------------------------------------------------------------------------
  // Contact form: grow the message field with its content.
  // ---------------------------------------------------------------------------

  function initAutoGrowTextareas() {
    var fields = document.querySelectorAll("textarea.multi-line-input");

    function resize(field) {
      var styles = window.getComputedStyle(field);
      var borders = parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth);

      // scrollHeight covers content + padding but not borders, and the field is
      // border-box, so the borders have to be added back. Reset to auto first,
      // otherwise the box can only ever grow.
      field.style.height = "auto";
      field.style.height = field.scrollHeight + borders + "px";
    }

    Array.prototype.forEach.call(fields, function (field) {
      resize(field);
      field.addEventListener("input", function () {
        resize(field);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Footer year
  // ---------------------------------------------------------------------------

  function initFooterYear() {
    var el = document.getElementById("footerYear");
    if (el) {
      el.textContent = String(new Date().getFullYear());
    }
  }

  initIntro();
  initReveal();
  initScrollProgress();
  initNavAutoHide();
  initNavToggle();
  initActiveSection();
  initAutoGrowTextareas();
  initFooterYear();
})();
