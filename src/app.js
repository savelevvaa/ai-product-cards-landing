const header = document.querySelector("[data-header]");
const siteNav = document.querySelector(".site-nav");
const navToggle = document.querySelector("[data-nav-toggle]");
const revealNodes = document.querySelectorAll(".reveal");
const portfolioWindow = document.querySelector("[data-portfolio-window]");
const portfolioCards = document.querySelectorAll(".portfolio-card");
const portfolioFilters = document.querySelectorAll("[data-portfolio-filter]");
const portfolioPrev = document.querySelector("[data-portfolio-prev]");
const portfolioNext = document.querySelector("[data-portfolio-next]");
const portfolioProgress = document.querySelector("[data-portfolio-progress]");
const faqQuestions = document.querySelectorAll(".faq-question");
const internalLinks = document.querySelectorAll('a[href^="#"]');

const updateHeader = () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 18);
};

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const closeMobileNav = () => {
  siteNav?.classList.remove("is-open");
  navToggle?.classList.remove("is-open");
  navToggle?.setAttribute("aria-expanded", "false");
};

navToggle?.addEventListener("click", () => {
  const shouldOpen = !siteNav?.classList.contains("is-open");

  siteNav?.classList.toggle("is-open", shouldOpen);
  navToggle.classList.toggle("is-open", shouldOpen);
  navToggle.setAttribute("aria-expanded", String(shouldOpen));
});

document.addEventListener("click", (event) => {
  if (!header?.contains(event.target)) {
    closeMobileNav();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMobileNav();
  }
});

let scrollAnimationFrame;

const scrollToTarget = (target, hash) => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const headerOffset = hash === "#top" ? 0 : (header?.offsetHeight ?? 0) + 32;
  const targetTop =
    hash === "#top"
      ? 0
      : Math.max(target.getBoundingClientRect().top + window.scrollY - headerOffset, 0);

  if (reduceMotion) {
    window.scrollTo(0, targetTop);
    return;
  }

  cancelAnimationFrame(scrollAnimationFrame);

  const startTop = window.scrollY;
  const distance = targetTop - startTop;
  const distanceAbs = Math.abs(distance);
  const duration = Math.min(Math.max(560 + distanceAbs * 0.12, 560), 900);
  const startTime = performance.now();

  const easeInOutCubic = (progress) =>
    progress < 0.5
      ? 4 * progress ** 3
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;

  const animateScroll = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    window.scrollTo(0, startTop + distance * easeInOutCubic(progress));

    if (progress < 1) {
      scrollAnimationFrame = requestAnimationFrame(animateScroll);
    }
  };

  scrollAnimationFrame = requestAnimationFrame(animateScroll);
};

internalLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const hash = link.getAttribute("href");
    const target = hash ? document.querySelector(hash) : null;

    if (!hash || !target) return;

    event.preventDefault();
    closeMobileNav();
    try {
      history.pushState(null, "", hash);
    } catch {
      // В файловом режиме некоторые браузеры могут ограничивать обновление истории.
    }
    scrollToTarget(target, hash);
  });
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.16,
    rootMargin: "0px 0px -8% 0px",
  },
);

revealNodes.forEach((node) => revealObserver.observe(node));

const getVisiblePortfolioCards = () =>
  [...portfolioCards].filter((card) => !card.hidden);

const updatePortfolioArrows = () => {
  if (!portfolioWindow || !portfolioPrev || !portfolioNext) return;

  const maxScrollLeft = portfolioWindow.scrollWidth - portfolioWindow.clientWidth - 1;
  portfolioPrev.disabled = portfolioWindow.scrollLeft <= 0;
  portfolioNext.disabled = portfolioWindow.scrollLeft >= maxScrollLeft;

  if (portfolioProgress) {
    const viewportRatio = Math.min(portfolioWindow.clientWidth / portfolioWindow.scrollWidth, 1);
    const progressRatio =
      maxScrollLeft > 0 ? Math.min(portfolioWindow.scrollLeft / maxScrollLeft, 1) : 0;
    const barRatio = Math.max(viewportRatio, 0.18);

    portfolioProgress.style.width = `${barRatio * 100}%`;
    portfolioProgress.style.transform = `translateX(${progressRatio * ((1 / barRatio - 1) * 100)}%)`;
  }
};

portfolioFilters.forEach((filter) => {
  filter.addEventListener("click", () => {
    const activeFilter = filter.dataset.portfolioFilter;

    portfolioFilters.forEach((button) => {
      button.classList.toggle("is-active", button === filter);
    });

    portfolioCards.forEach((card) => {
      card.hidden = activeFilter !== "all" && card.dataset.category !== activeFilter;
    });

    portfolioWindow?.scrollTo({ left: 0, behavior: "smooth" });
    requestAnimationFrame(updatePortfolioArrows);
  });
});

const scrollPortfolio = (direction) => {
  if (!portfolioWindow) return;

  const firstVisibleCard = getVisiblePortfolioCards()[0];
  const cardWidth = firstVisibleCard?.getBoundingClientRect().width ?? 0;
  const gap = 16;
  const amount = Math.max(cardWidth + gap, portfolioWindow.clientWidth * 0.72);

  portfolioWindow.scrollBy({
    left: direction * amount,
    behavior: "smooth",
  });
};

portfolioPrev?.addEventListener("click", () => scrollPortfolio(-1));
portfolioNext?.addEventListener("click", () => scrollPortfolio(1));
portfolioWindow?.addEventListener("scroll", updatePortfolioArrows, { passive: true });
window.addEventListener("resize", updatePortfolioArrows);
updatePortfolioArrows();

faqQuestions.forEach((question) => {
  question.addEventListener("click", () => {
    const item = question.closest(".faq-item");
    const shouldOpen = !item?.classList.contains("is-open");

    document.querySelectorAll(".faq-item.is-open").forEach((openItem) => {
      openItem.classList.remove("is-open");
      openItem.querySelector(".faq-question")?.setAttribute("aria-expanded", "false");
    });

    if (item && shouldOpen) {
      item.classList.add("is-open");
      question.setAttribute("aria-expanded", "true");
    }
  });
});
