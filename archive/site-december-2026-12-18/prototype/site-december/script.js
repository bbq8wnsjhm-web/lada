const collections = document.querySelectorAll("[data-collection]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

collections.forEach((collection) => {
  const rail = collection.querySelector(".product-rail");
  const preview = collection.querySelector(".product-preview__image");
  const collectionKey = new URL(collection.dataset.catalog, location.href).searchParams.get("collection");
  const name = collection.querySelector(".collection__name");
  const heading = name.querySelector("h1, h2");
  heading.innerHTML = `<a href="#catalog" data-home-collection="${collectionKey}">${heading.textContent} ↗</a>`;
  const summary = document.createElement("button");
  summary.className = "collection-summary";
  summary.type = "button";
  name.append(summary);
  summary.onclick = () => openItem(activeProduct);
  preview.closest("figure").setAttribute("role", "button");
  preview.closest("figure").tabIndex = 0;
  preview.closest("figure").setAttribute("aria-label", "Открыть выбранное изделие");
  preview.closest("figure").onclick = () => openItem(activeProduct);
  preview.closest("figure").onkeydown = event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openItem(activeProduct); } };
  heading.querySelector("a").onclick = event => { event.preventDefault(); openCatalogView(collectionKey); };
  const products = [...collection.querySelectorAll(".product")];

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
    const item = itemForButton(product);
    const displayName = item.label.replace(/(?:кольцо|серьги|серьга|кафф|подвеска|украшение)\s*/gi, "").trim();
    summary.innerHTML = `<span>${item.kind}</span><strong>${displayName}</strong><span>${priceText(item.price)}</span>`;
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
    product.addEventListener("click", (event) => {
      event.stopPropagation();
      showProduct(product);
      openItem(product);
    });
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

  showProduct(activeProduct, true, true);
});