const collections = document.querySelectorAll("[data-collection]");

collections.forEach((collection) => {
  const rail = collection.querySelector(".product-rail");
  const products = [...collection.querySelectorAll(".product")];
  const preview = collection.querySelector(".product-preview__image");
  const caption = collection.querySelector("figcaption");
  let activeProduct = products.find((product) => product.classList.contains("is-active")) || products[0];
  let scrollFrame = 0;
  let imageRequest = 0;

  const showProduct = (product, immediate = false) => {
    if (!product || product === activeProduct) {
      return;
    }

    activeProduct = product;
    products.forEach((item) => {
      const isActive = item === product;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    const nextSource = product.dataset.preview;
    const nextAlt = product.dataset.alt || "Украшение";
    const useCover = product.dataset.fit === "cover";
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
});
