/* ==========================================================================
   地山教育官網 — 克制型微互動控制模組 (js/motion.js)
   自動偵測各頁面元件啟用對應微動態；不含 line.html（保持 LINE 瀏覽器零 JS 秒開）
   ========================================================================== */
(function () {
  "use strict";

  var prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. 頂部閱讀進度細金線 ＋ 導覽列章節高亮 (ScrollSpy)
     ------------------------------------------------------------------------ */
  function initScrollProgressAndSpy() {
    // 僅辨識真正固定在螢幕頂端的全寬導覽列（.top-nav 或 body 直屬 header），避免誤掛到靜態 .poster-header
    var nav = document.querySelector(".top-nav, body > header");
    var isStickyNav = false;
    if (nav) {
      var pos = window.getComputedStyle(nav).position;
      isStickyNav = pos === "sticky" || pos === "fixed";
    }

    var bar = document.querySelector(".dm-scroll-progress");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = isStickyNav
        ? "dm-scroll-progress"
        : "dm-scroll-progress dm-scroll-progress-fixed";
      bar.setAttribute("aria-hidden", "true");
      if (isStickyNav) {
        nav.appendChild(bar);
      } else {
        document.body.appendChild(bar);
      }
    }

    var spyScope = nav || document;
    var spyLinks = Array.prototype.slice
      .call(spyScope.querySelectorAll('.nav-links a[href^="#"]'))
      .map(function (a) {
        var id = a.getAttribute("href").slice(1);
        var target = id ? document.getElementById(id) : null;
        return target ? { link: a, target: target } : null;
      })
      .filter(Boolean);

    var ticking = false;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      var ratio = maxScroll > 40 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";

      if (spyLinks.length > 0) {
        var offset = (nav.offsetHeight || 56) + 48;
        var current = null;
        for (var i = 0; i < spyLinks.length; i++) {
          var rect = spyLinks[i].target.getBoundingClientRect();
          if (rect.top <= offset) {
            current = spyLinks[i];
          }
        }
        if (window.scrollY + window.innerHeight >= doc.scrollHeight - 24) {
          current = spyLinks[spyLinks.length - 1];
        }
        spyLinks.forEach(function (item) {
          item.link.classList.toggle("dm-nav-active", item === current);
        });
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     2. 分頁與篩選平滑滑動底塊 (Sliding Pill Morph)
     ------------------------------------------------------------------------ */
  function attachPillSlider(container, activeSelector) {
    if (!container || container.dataset.dmSliderBound === "1") return;
    container.dataset.dmSliderBound = "1";
    container.classList.add("dm-has-slider");

    var slider = document.createElement("span");
    slider.className = "dm-pill-slider";
    slider.setAttribute("aria-hidden", "true");
    container.insertBefore(slider, container.firstChild);

    function sync(instant) {
      var active = container.querySelector(activeSelector);
      if (!active || active.offsetWidth === 0) {
        slider.style.opacity = "0";
        return;
      }

      var bg = "#142b1e";
      if (active.classList.contains("active-teal")) bg = "#1e5649";
      else if (active.classList.contains("active-blue")) bg = "#1d426b";
      else if (container.classList.contains("tabs-bar")) bg = "#112a22";

      var cs = window.getComputedStyle(active);
      if (instant || prefersReduced) {
        slider.style.transition = "none";
      } else {
        slider.style.transition = "";
      }

      slider.style.width = active.offsetWidth + "px";
      slider.style.height = active.offsetHeight + "px";
      slider.style.borderRadius = cs.borderRadius || "999px";
      slider.style.backgroundColor = bg;
      slider.style.transform =
        "translate3d(" + active.offsetLeft + "px, " + active.offsetTop + "px, 0)";
      slider.style.opacity = "1";

      if (instant && !prefersReduced) {
        slider.getBoundingClientRect();
        slider.style.transition = "";
      }
    }

    container.addEventListener("click", function (e) {
      if (e.target.closest("button")) {
        window.requestAnimationFrame(function () {
          sync(false);
        });
      }
    });

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        sync(true);
      });
      ro.observe(container);
    } else {
      window.addEventListener("resize", function () {
        sync(true);
      });
    }

    // 監聽 class 變化（例如 articles.html 點擊個別段落時外部同步更新按鈕狀態）
    var mo = new MutationObserver(function () {
      window.requestAnimationFrame(function () {
        sync(false);
      });
    });
    mo.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"]
    });

    window.requestAnimationFrame(function () {
      sync(true);
    });
  }

  function scanPillSliders() {
    document.querySelectorAll(".tabs-bar").forEach(function (el) {
      attachPillSlider(el, ".tab-btn.active");
    });
    document.querySelectorAll(".calc-tabs").forEach(function (el) {
      attachPillSlider(el, ".calc-tab.active-teal, .calc-tab.active-blue");
    });
    document.querySelectorAll(".perspective-buttons").forEach(function (el) {
      attachPillSlider(el, ".perspective-btn.is-active");
    });
  }

  /* ------------------------------------------------------------------------
     3. 九九乘法表波紋收斂動畫 (about.html #multGrid)
     ------------------------------------------------------------------------ */
  function initMultiplicationRipple() {
    var grid = document.getElementById("multGrid");
    if (!grid) return;

    var cells = Array.prototype.slice.call(grid.querySelectorAll(".mult-cell"));
    cells.forEach(function (cell, idx) {
      var row = Math.floor(idx / 9);
      var col = idx % 9;
      cell.style.setProperty("--dm-delay", (row + col) * 12 + "ms");
    });

    var pills = document.querySelectorAll(".matrix-controls .filter-pill");
    pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        var f = pill.dataset.filter || "all";
        window.requestAnimationFrame(function () {
          grid.classList.toggle("dm-filtered", f !== "all");
          grid.classList.toggle("dm-filter-core", f === "core");
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. 費用試算數值平滑跳動與暖金微閃 (pricing.html)
     ------------------------------------------------------------------------ */
  function initPricingCounterFlash() {
    var ids = ["v1", "v2", "v3", "v4"];
    var els = ids
      .map(function (id) {
        return document.getElementById(id);
      })
      .filter(Boolean);
    if (!els.length) return;

    var ntRegex = /NT\$\s*([\d,]+)/g;

    function extractAmounts(str) {
      var res = [];
      var m;
      ntRegex.lastIndex = 0;
      while ((m = ntRegex.exec(str)) !== null) {
        res.push(parseInt(m[1].replace(/,/g, ""), 10));
      }
      return res;
    }

    function replaceAmounts(template, values) {
      var idx = 0;
      ntRegex.lastIndex = 0;
      return template.replace(ntRegex, function () {
        var val = values[idx++];
        return "NT$ " + Math.round(val).toLocaleString("en-US");
      });
    }

    els.forEach(function (el) {
      var state = {
        lastText: el.textContent,
        rafId: 0,
        animating: false
      };

      var card = el.closest(".calc-card");

      function flashCard() {
        if (!card || prefersReduced) return;
        card.classList.remove("dm-calc-flash");
        void card.offsetWidth;
        card.classList.add("dm-calc-flash");
      }

      var observer = new MutationObserver(function () {
        if (state.animating) return;
        var nextText = el.textContent;
        if (nextText === state.lastText) return;

        var prevText = state.lastText;
        state.lastText = nextText;

        if (state.rafId) {
          window.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }

        flashCard();
        if (prefersReduced) return;

        var oldNums = extractAmounts(prevText);
        var newNums = extractAmounts(nextText);
        if (!newNums.length) return;

        var startNums = newNums.map(function (n, i) {
          if (i < oldNums.length) return oldNums[i];
          return Math.round(n * 0.85);
        });

        var hasDelta = newNums.some(function (n, i) {
          return n !== startNums[i];
        });
        if (!hasDelta) return;

        var duration = 220;
        var t0 = performance.now();

        function step(now) {
          var p = Math.min(1, (now - t0) / duration);
          var ease = 1 - Math.pow(1 - p, 3);
          var cur = newNums.map(function (target, i) {
            return startNums[i] + (target - startNums[i]) * ease;
          });

          state.animating = true;
          el.textContent = p >= 1 ? nextText : replaceAmounts(nextText, cur);
          state.animating = false;

          if (p < 1) {
            state.rafId = window.requestAnimationFrame(step);
          } else {
            state.rafId = 0;
          }
        }

        state.rafId = window.requestAnimationFrame(step);
      });

      observer.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ------------------------------------------------------------------------
     5. 平滑手風琴展開 (index.html FAQ & articles.html 標籤段落)
     ------------------------------------------------------------------------ */
  function enhanceAccordion(details) {
    if (!details || details.dataset.dmAccBound === "1" || prefersReduced) return;
    var summary = details.querySelector(":scope > summary");
    if (!summary || typeof details.animate !== "function") return;
    details.dataset.dmAccBound = "1";

    var currentAnim = null;

    summary.addEventListener("click", function (e) {
      e.preventDefault();
      if (currentAnim) {
        currentAnim.cancel();
        currentAnim = null;
      }

      var isClosing = details.open;
      var startHeight = details.offsetHeight;

      if (isClosing) {
        var csClose = window.getComputedStyle(details);
        var padY =
          (parseFloat(csClose.paddingTop) || 0) +
          (parseFloat(csClose.paddingBottom) || 0) +
          (parseFloat(csClose.borderTopWidth) || 0) +
          (parseFloat(csClose.borderBottomWidth) || 0);
        var endHeight = summary.offsetHeight + padY;

        details.classList.add("dm-accordion-anim");
        currentAnim = details.animate(
          { height: [startHeight + "px", endHeight + "px"] },
          { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        currentAnim.onfinish = function () {
          details.open = false;
          details.classList.remove("dm-accordion-anim");
          details.style.height = "";
          currentAnim = null;
        };
        currentAnim.oncancel = function () {
          details.classList.remove("dm-accordion-anim");
          details.style.height = "";
          currentAnim = null;
        };
      } else {
        details.open = true;
        var fullHeight = details.offsetHeight;
        details.classList.add("dm-accordion-anim");
        currentAnim = details.animate(
          { height: [startHeight + "px", fullHeight + "px"] },
          { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        currentAnim.onfinish = function () {
          details.classList.remove("dm-accordion-anim");
          details.style.height = "";
          currentAnim = null;
        };
        currentAnim.oncancel = function () {
          details.classList.remove("dm-accordion-anim");
          details.style.height = "";
          currentAnim = null;
        };
      }
    });
  }

  function scanAccordions() {
    document.querySelectorAll("#faq-list details, details.tag-section").forEach(enhanceAccordion);
  }

  /* ------------------------------------------------------------------------
     6. 輕量單次進場揭露 (Subtle Scroll Reveal)
     ------------------------------------------------------------------------ */
  var revealObserver = null;

  function ensureRevealObserver() {
    if (revealObserver || prefersReduced || !("IntersectionObserver" in window)) return;
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("dm-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -24px 0px", threshold: 0.04 }
    );
  }

  function scanRevealTargets() {
    if (prefersReduced || !("IntersectionObserver" in window)) return;
    ensureRevealObserver();

    var selectors = [
      "section .card",
      ".founder-card",
      ".stage-card",
      ".record-card",
      ".metric-pill",
      ".stage-item",
      ".flow-step",
      ".env-card",
      ".guide-card",
      ".start-card",
      ".banner-card",
      ".plan-box",
      ".guard-card",
      ".common-item",
      "#list-view .post-row",
      "#articles .post-row",
      "#faq-list details"
    ].join(", ");

    var nodes = document.querySelectorAll(selectors);
    var groupCount = new WeakMap();

    nodes.forEach(function (el) {
      if (el.dataset.dmRevealBound === "1") return;
      // 略過隱藏中的分頁內容，避免切換分頁時停在隱藏狀態
      if (el.closest(".tab-panel:not(.active)") || el.closest(".hidden")) return;

      el.dataset.dmRevealBound = "1";
      var rect = el.getBoundingClientRect();

      // 已在首屏視野內的元素不強制隱藏，避免閃爍
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        return;
      }

      var parent = el.parentElement || document.body;
      var idx = groupCount.get(parent) || 0;
      groupCount.set(parent, idx + 1);

      el.style.setProperty("--dm-stagger", Math.min(idx, 4) * 60 + "ms");
      el.classList.add("dm-reveal");
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     7. 橫向陳列架導引箭頭 (index.html #b2b-carousel)
     ------------------------------------------------------------------------ */
  function enhanceCarousels() {
    document.querySelectorAll(".carousel").forEach(function (carousel) {
      var shell = carousel.parentElement;
      if (!shell || !shell.classList.contains("dm-carousel-shell")) {
        shell = document.createElement("div");
        shell.className = "dm-carousel-shell";
        carousel.parentNode.insertBefore(shell, carousel);
        shell.appendChild(carousel);

        var prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "dm-carousel-btn dm-prev dm-hidden";
        prevBtn.setAttribute("aria-label", "向左滑動展示");
        prevBtn.textContent = "‹";

        var nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "dm-carousel-btn dm-next dm-hidden";
        nextBtn.setAttribute("aria-label", "向右滑動展示");
        nextBtn.textContent = "›";

        shell.appendChild(prevBtn);
        shell.appendChild(nextBtn);

        function scrollByCard(dir) {
          var firstSlide = carousel.querySelector(".slide-item");
          var delta = firstSlide ? firstSlide.offsetWidth + 18 : 340;
          carousel.scrollBy({
            left: dir * delta,
            behavior: prefersReduced ? "auto" : "smooth"
          });
        }

        prevBtn.addEventListener("click", function () {
          scrollByCard(-1);
        });
        nextBtn.addEventListener("click", function () {
          scrollByCard(1);
        });

        function updateBtns() {
          var maxScroll = carousel.scrollWidth - carousel.clientWidth;
          var canScroll = maxScroll > 12;
          var canLeft = canScroll && carousel.scrollLeft > 8;
          var canRight = canScroll && carousel.scrollLeft < maxScroll - 8;

          prevBtn.classList.toggle("dm-hidden", !canLeft);
          nextBtn.classList.toggle("dm-hidden", !canRight);
          shell.classList.toggle("dm-can-right", canRight);
        }

        carousel.addEventListener("scroll", updateBtns, { passive: true });
        window.addEventListener("resize", updateBtns, { passive: true });
        carousel._dmUpdateCarousel = updateBtns;
      }

      if (typeof carousel._dmUpdateCarousel === "function") {
        window.requestAnimationFrame(carousel._dmUpdateCarousel);
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. 問題矩陣中央綠色主軸隨滾動繪製 (matrix.html)
     ------------------------------------------------------------------------ */
  function initMatrixSpineDraw() {
    var flow = document.querySelector(".flow-container");
    if (!flow) return;
    var spine = flow.querySelector(".green-spine-line");
    if (!spine) return;

    flow.classList.add("dm-spine-ready");
    var fill = spine.querySelector(".dm-spine-fill");
    if (!fill) {
      fill = document.createElement("span");
      fill.className = "dm-spine-fill";
      spine.appendChild(fill);
    }

    var cards = Array.prototype.slice.call(
      flow.querySelectorAll(".q-card, .outcome-card")
    );

    if (prefersReduced) {
      fill.style.transform = "scaleY(1)";
      cards.forEach(function (c) {
        c.classList.add("dm-flow-lit");
      });
      return;
    }

    var ticking = false;
    function updateSpine() {
      ticking = false;
      var rect = flow.getBoundingClientRect();
      var anchorY = window.innerHeight * 0.62;
      var raw = (anchorY - rect.top) / Math.max(1, rect.height);
      var progress = Math.min(1, Math.max(0.18, raw));
      fill.style.transform = "scaleY(" + progress.toFixed(4) + ")";

      var tipY = rect.top + rect.height * progress;
      cards.forEach(function (card) {
        var cr = card.getBoundingClientRect();
        card.classList.toggle("dm-flow-lit", cr.top <= tipY + 24);
      });
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateSpine);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateSpine();
  }

  /* ------------------------------------------------------------------------
     統一啟動 ＋ 非同步 DOM 監聽（支援 index.html 與 articles.html 動態渲染）
     ------------------------------------------------------------------------ */
  function boot() {
    initScrollProgressAndSpy();
    scanPillSliders();
    initMultiplicationRipple();
    initPricingCounterFlash();
    scanAccordions();
    scanRevealTargets();
    enhanceCarousels();
    initMatrixSpineDraw();

    var dynamicRoots = [
      document.getElementById("b2c-grid"),
      document.getElementById("b2b-grid"),
      document.getElementById("b2b-carousel"),
      document.getElementById("tools-grid"),
      document.getElementById("post-list"),
      document.getElementById("faq-list"),
      document.getElementById("article-body")
    ].filter(Boolean);

    if (dynamicRoots.length > 0 && "MutationObserver" in window) {
      var debounceTimer = 0;
      var mo = new MutationObserver(function () {
        if (debounceTimer) window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(function () {
          scanPillSliders();
          scanAccordions();
          scanRevealTargets();
          enhanceCarousels();
        }, 60);
      });
      dynamicRoots.forEach(function (root) {
        mo.observe(root, { childList: true, subtree: true });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
