const collections = document.querySelectorAll("[data-collection]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

collections.forEach((collection) => {
  const rail = collection.querySelector(".product-rail");
  const catalogUrl = collection.dataset.catalog;
  const products = [...collection.querySelectorAll(".product")];
  const preview = collection.querySelector(".product-preview__image");
  const caption = collection.querySelector("figcaption");
  let activeProduct = products.find((product) => product.classList.contains("is-active")) || products[0];
  let scrollFrame = 0;
  let imageRequest = 0;
  let slideshowTimer = 0;
  let slideshowProduct = null;

  const getSlides = (product) => (product.dataset.slides || "")
    .split("|")
    .map((source) => source.trim())
    .filter(Boolean);

  const stopSlideshow = () => {
    window.clearTimeout(slideshowTimer);
    slideshowTimer = 0;
    slideshowProduct = null;
  };

  const renderPreview = (nextSource, nextAlt, useCover, immediate = false) => {
    const currentRequest = ++imageRequest;

    const swapImage = () => {
      if (currentRequest !== imageRequest) {
        return;
      }

      preview.src = nextSource;
      preview.alt = nextAlt;
      preview.classList.toggle("product-preview__image--cover", useCover);
      caption.textContent = nextAlt;
      requestAnimationFrame(() => preview.classList.remove("is-changing"));
    };

    if (immediate) {
      swapImage();
      return;
    }

    preview.classList.add("is-changing");
    const preload = new Image();
    preload.addEventListener("load", swapImage, { once: true });
    preload.addEventListener("error", swapImage, { once: true });
    preload.src = nextSource;
  };

  const startSlideshow = (product) => {
    stopSlideshow();
    const slides = getSlides(product);

    if (reducedMotion || slides.length < 2) {
      return;
    }

    slideshowProduct = product;
    let slideIndex = 0;
    const interval = Math.max(300, Number(product.dataset.slideInterval) || 300);

    const advance = () => {
      if (activeProduct !== product || slideshowProduct !== product) {
        return;
      }

      slideIndex = (slideIndex + 1) % slides.length;
      renderPreview(slides[slideIndex], product.dataset.alt || "Украшение", true);
      slideshowTimer = window.setTimeout(advance, interval);
    };

    slideshowTimer = window.setTimeout(advance, interval);
  };

  const showProduct = (product, immediate = false, force = false) => {
    if (!product || (!force && product === activeProduct)) {
      return;
    }

    stopSlideshow();
    activeProduct = product;
    products.forEach((item) => {
      const isActive = item === product;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    const slides = getSlides(product);
    const nextSource = slides[0] || product.dataset.preview;
    const nextAlt = product.dataset.alt || "Украшение";
    const useCover = slides.length > 0 || product.dataset.fit === "cover";

    renderPreview(nextSource, nextAlt, useCover, immediate);
    startSlideshow(product);
  };

  const activateClosestToCenter = () => {
    scrollFrame = 0;
    const railRect = rail.getBoundingClientRect();
    const center = railRect.top + railRect.height / 2;
    const closest = products.reduce((best, product) => {
      const rect = product.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - center);
      return distance < best.distance ? { product, distance } : best;
    }, { product: products[0], distance: Number.POSITIVE_INFINITY }).product;

    showProduct(closest);
  };

  products.forEach((product) => {
    product.addEventListener("mouseenter", () => showProduct(product));
    product.addEventListener("focus", () => showProduct(product));
    product.addEventListener("click", () => showProduct(product));
  });

  rail.addEventListener("scroll", () => {
    if (!scrollFrame) {
      scrollFrame = requestAnimationFrame(activateClosestToCenter);
    }
  }, { passive: true });

  rail.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }

    event.preventDefault();
    const currentIndex = Math.max(0, products.indexOf(activeProduct));
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = Math.min(products.length - 1, Math.max(0, currentIndex + direction));
    const nextProduct = products[nextIndex];

    showProduct(nextProduct);
    nextProduct.focus({ preventScroll: true });
    nextProduct.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  const openCatalog = (newTab = false) => {
    if (!catalogUrl) {
      return;
    }

    if (newTab) {
      window.open(catalogUrl, "_blank", "noopener");
      return;
    }

    window.location.assign(catalogUrl);
  };

  collection.addEventListener("click", (event) => {
    openCatalog(event.ctrlKey || event.metaKey || event.shiftKey);
  });

  collection.addEventListener("keydown", (event) => {
    if (event.target !== collection || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }

    event.preventDefault();
    openCatalog();
  });
  showProduct(activeProduct, true, true);
});