const priceText = value => value == null ? "цена по запросу" : new Intl.NumberFormat("ru-RU").format(value) + " ₽";
const collectionNames = { ginger: "джинжер", jewelry: "джулери", nurofen: "нурофен", kruzhevo: "кружево" };
const assetUrl = path => "../../" + path.replace(/^\.\//, "");
const items = [...document.querySelectorAll("[data-collection]:not(.collection--kruzhevo) .product")].map((button, index) => {
  const image = button.querySelector("img").getAttribute("src");
  const data = (window.PRODUCTS || []).find(p => [p.image, ...(p.images || [])].some(src => assetUrl(src) === image));
  const collection = new URL(button.closest("[data-collection]").dataset.catalog, location.href).searchParams.get("collection");
  const label = button.dataset.alt.toLowerCase();
  return { id: String(index), code: data?.name || label, label, image, price: data?.price ?? [10000, 5000, 15000, 15000, 10000, 5000, 10000, 15000, 5000, 15000, 5000, 10000][index], collection, kind: /кольцо/.test(label) ? "кольцо" : label.split(" ")[0], images: [...new Set([image, ...(data?.images || []).map(assetUrl)])], ring: /кольцо/.test(label) };
});
items.push(...(window.KRUZHEVO_PRODUCTS || []).map(p => ({...p, sizeOnRequest: true})));
function itemForButton(button) { return items.find(item => item.image === button.querySelector("img").getAttribute("src")); }
let cart = [];
try { const saved = JSON.parse(localStorage.getItem("december-cart") || "[]"); if(Array.isArray(saved)) cart = saved.filter(row => items.some(item => item.id === row.id) && typeof row.size === "string"); } catch {}
function saveCart() { try { localStorage.setItem("december-cart", JSON.stringify(cart)); } catch {} document.querySelector("[data-count]").textContent = cart.length; }
function makeDialog(className, label) {
  const dialog = document.createElement("dialog"); dialog.className = className; dialog.setAttribute("aria-label", label); document.body.append(dialog);
  dialog.addEventListener("click", e => { if(e.target !== dialog) return; const r = dialog.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); });
  dialog.addEventListener("click", e => { if(e.target.closest("[data-close]")) dialog.close(); });
  dialog.addEventListener("close", () => { if(!document.querySelector("dialog[open]")) document.body.classList.remove("modal-open"); });
  return dialog;
}
function returnHome(e) {
  e.preventDefault();
  document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
  document.body.classList.remove("modal-open");
  menu.setAttribute("aria-expanded", "false");
  document.querySelector(".site-nav").classList.remove("is-open");
  const url = new URL(location.href);
  url.searchParams.delete("collection");
  url.hash = "top";
  history.replaceState(null, "", url);
  document.querySelector(".site-header .site-brand").focus({preventScroll:true});
  window.scrollTo({top:0, behavior:"instant"});
}
function showDialog(dialog) {
  if (dialog !== productDialog && !dialog.querySelector(".dialog-header")) {
    const header = document.createElement("header");
    header.className = "dialog-header";
    const brand = document.querySelector(".site-header .site-brand").cloneNode(true);
    brand.onclick = returnHome;
    header.append(brand);
    dialog.prepend(header);
  }
  document.body.classList.add("modal-open");
  if(!dialog.open) dialog.showModal();
}
const closeMarkup = '<button class="close" data-close aria-label="Закрыть">×</button>';
const productDialog = makeDialog("product-dialog", "карточка изделия");
const catalogDialog = makeDialog("catalog-dialog", "каталог");
const cartDialog = makeDialog("cart-dialog", "корзина");
const infoDialog = makeDialog("info-dialog", "информация");
function openItem(button) { openProduct(itemForButton(button)); }
function openProduct(item) {
  if(!item) return;
  productDialog.innerHTML = `${closeMarkup}<div class="product-layout"><div class="item-gallery"><img src="${item.image}" alt="${item.label}"><div class="gallery-thumbs">${item.images.map((src,i)=>`<button data-photo="${i}" aria-label="Ракурс ${i+1}" aria-pressed="${i===0}"><img src="${src}" alt=""></button>`).join("")}</div></div><div class="item-info"><button class="text-link" data-item-catalog>${collectionNames[item.collection]} ↗</button><h1>${item.label}</h1><p class="item-material">${item.material || "серебро"}</p><p class="item-price">${priceText(item.price)}</p>${item.description ? `<p>${item.description}</p>` : ""}<form>${item.ring ? "" : '<label for="item-size">параметры изделия</label>'}${item.ring ? '<div class="size-picker"><input id="item-size" name="size" type="text" placeholder="размер" readonly role="spinbutton" aria-valuemin="14" aria-valuemax="21" aria-label="размер кольца" aria-required="true"><div class="size-picker__arrows"><button type="button" data-size-step="1" aria-label="увеличить размер">▴</button><button type="button" data-size-step="-1" aria-label="уменьшить размер">▾</button></div></div><details><summary>как узнать свой размер</summary><p>измерьте внутренний диаметр подходящего кольца в миллиметрах. для точного подбора примерьте кольцемер у ювелира. доступность размера уточним.</p></details>' : item.sizeOnRequest ? '<input id="item-size" name="size" type="text" maxlength="80" placeholder="s / m или уточнить">' : '<p>размер и посадку согласуем перед заказом.</p>'}${item.sizeOnRequest ? '<p class="fine">наличие и размер уточняются. желаемый размер не означает, что изделие есть в наличии.</p>' : ""}<p class="form-error" role="alert"></p><button class="primary" type="submit">заказать</button><p class="fine">заявка без оплаты · цену и параметры подтвердим</p></form><details><summary>материалы и уход</summary><p>${"материал: " + (item.material || "серебро") + ". рекомендации по уходу уточним при согласовании заявки."}</p></details><button class="text-link back" data-close>← назад</button></div></div>`;
  const mainImage = productDialog.querySelector(".item-gallery > img");
  let photoIndex = 0;
  function selectPhoto(index) { photoIndex=(index+item.images.length)%item.images.length; mainImage.src=item.images[photoIndex]; productDialog.querySelectorAll("[data-photo]").forEach((b,i)=>b.setAttribute("aria-pressed",i===photoIndex)); }
  productDialog.querySelectorAll("[data-photo]").forEach(b=>b.onclick=()=>selectPhoto(Number(b.dataset.photo)));
  productDialog.onkeydown=e=>{if(e.target.matches("input"))return;if(e.key==="ArrowRight")selectPhoto(photoIndex+1);if(e.key==="ArrowLeft")selectPhoto(photoIndex-1);};
  let touchStart=0;mainImage.ontouchstart=e=>touchStart=e.changedTouches[0].clientX;mainImage.ontouchend=e=>{const delta=e.changedTouches[0].clientX-touchStart;if(Math.abs(delta)>45)selectPhoto(photoIndex+(delta<0?1:-1));};
  productDialog.querySelector("[data-item-catalog]").onclick=()=>{productDialog.close();openCatalogView(item.collection);};
  const form=productDialog.querySelector("form");
  form.addEventListener("invalid",()=>{form.querySelector(".form-error").textContent="укажите размер кольца";},true);
  form.addEventListener("input",()=>{form.querySelector(".form-error").textContent="";});
  if (item.ring) {
    const size = form.elements.size;
    function changeSize(direction) {
      const current = size.value ? Number(size.value.replace(",", ".")) : null;
      const next = current === null ? (direction > 0 ? 14 : 21) : Math.max(14, Math.min(21, current + direction * 0.5));
      size.value = String(next).replace(".", ",");
      size.setAttribute("aria-valuenow", next);
      size.setAttribute("aria-valuetext", size.value);
      size.removeAttribute("aria-invalid");
      form.querySelector(".form-error").textContent = "";
      form.querySelectorAll("[data-size-step]").forEach(button => {
        button.disabled = Number(button.dataset.sizeStep) > 0 ? next === 21 : next === 14;
      });
    }
    form.querySelectorAll("[data-size-step]").forEach(button => button.onclick = () => changeSize(Number(button.dataset.sizeStep)));
    size.onkeydown = event => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        changeSize(event.key === "ArrowUp" ? 1 : -1);
      }
    };
  }
  form.onsubmit=e=>{e.preventDefault();if(item.ring && !form.elements.size.value){form.querySelector(".form-error").textContent="выберите размер кольца";form.elements.size.setAttribute("aria-invalid","true");form.elements.size.focus();return;}if(!form.reportValidity())return;cart.push({id:item.id,size:item.ring?form.elements.size.value.replace(",", "."):item.sizeOnRequest?(form.elements.size.value.trim()||"уточнить"):"уточнить"});saveCart();productDialog.close();openCartView();};
  showDialog(productDialog);
  fitProduct();
}
function fitProduct() {
  const layout = productDialog.querySelector(".product-layout");
  if (!productDialog.open || !layout) return;
  const style = getComputedStyle(productDialog);
  const available = productDialog.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  const scale = Math.min(1, available / layout.scrollHeight);
  layout.style.transform = `scale(${scale})`;
}
const productResize = new ResizeObserver(fitProduct);
productResize.observe(productDialog);
new MutationObserver(() => {
  const layout = productDialog.querySelector(".product-layout");
  if (layout) productResize.observe(layout);
  fitProduct();
}).observe(productDialog, {childList:true, subtree:true, characterData:true});
productDialog.addEventListener("toggle", fitProduct, true);
window.addEventListener("resize", fitProduct);
function openCatalogView(collection="all") {
  catalogDialog.innerHTML=`<header class="dialog-header catalog-header"><a class="site-brand" href="#top">kruzhilinajewellery</a><nav aria-label="навигация каталога"><button data-catalog-info="about">абаут</button><button data-catalog-info="delivery">доставка</button><button data-catalog-cart>корзина</button></nav></header><div class="catalog-toolbar"><div class="filters"><nav aria-label="коллекции">${["all","ginger","jewelry","nurofen","kruzhevo"].map(key=>`<button data-filter="${key}" aria-pressed="${collection===key}">${key === "ginger" ? "джинжер" : collectionNames[key]||"все"}</button>`).join("")}</nav><label hidden>тип изделия <select><option value="all">все</option>${[...new Set(items.map(i=>i.kind))].map(kind=>`<option>${kind}</option>`).join("")}</select></label></div></div><div class="catalog-grid"></div>`;
  catalogDialog.querySelector(".site-brand").onclick=returnHome;
  let filter=collection;
  const select=catalogDialog.querySelector("select");
  const render=()=>{const visible=items.filter(i=>(filter==="all"||i.collection===filter)&&(select.value==="all"||i.kind===select.value));catalogDialog.querySelector(".catalog-grid").innerHTML=visible.length?visible.map(i=>`<button class="catalog-card" data-item="${i.id}" aria-label="${i.label}"><span class="catalog-image"><img src="${i.image}" alt="" loading="lazy">${i.images[1]?`<img class="alternate" src="${i.images[1]}" alt="" loading="lazy">`:""}</span><span>${i.code || i.label}</span></button>`).join(""):'<div class="empty">ничего не нашлось <button data-reset>сбросить фильтры</button></div>';};
  catalogDialog.onclick=e=>{
    if(e.target.closest("[data-close]"))catalogDialog.close();
    const b=e.target.closest("[data-filter]");
    if(b){filter=b.dataset.filter;catalogDialog.querySelectorAll("[data-filter]").forEach(x=>x.setAttribute("aria-pressed",x===b));render();}
    const card=e.target.closest("[data-item]");if(card)openProduct(items.find(i=>i.id===card.dataset.item));
    if(e.target.closest("[data-reset]"))openCatalogView();
    const more=e.target.closest(".catalog-more");if(more){const label=select.closest("label");label.hidden=!label.hidden;more.setAttribute("aria-expanded",String(!label.hidden));}
    if(e.target.closest("[data-catalog-cart]"))openCartView();
    const info=e.target.closest("[data-catalog-info]");if(info)document.querySelector(`.site-header [data-info="${info.dataset.catalogInfo}"]`).click();
  };
  select.onchange=render;render();showDialog(catalogDialog);
}
function openCartView() {
  cartDialog.dataset.density = cart.length >= 5 ? "compact" : cart.length >= 3 ? "medium" : "comfortable";
  cartDialog.innerHTML=`${closeMarkup}<h1>корзина</h1><div class="cart-rows"></div><p class="cart-total">${cart.length?"итого: " + priceText(cart.reduce((sum, row) => sum + items.find(item => item.id === row.id).price, 0)):"пока пусто"}</p>${cart.length?'<button class="primary" data-copy>скопировать заявку</button><p class="fine">отправьте её мастеру для согласования стоимости, размера и доставки.</p><p data-copy-status role="status"></p>':'<button class="text-link" data-browse>выбрать украшение ↗</button>'}`;
  const rows=cartDialog.querySelector(".cart-rows");
  cart.forEach((row,index)=>{const item=items.find(i=>i.id===row.id);const el=document.createElement("article");el.className="cart-row";el.innerHTML=`<img src="${item.image}" alt="${item.label}"><div><button class="text-link" data-view>${item.label}</button><p>${collectionNames[item.collection]}</p><label>размер <input aria-label="Размер ${item.label}" value="" ${item.sizeOnRequest?'type="text" maxlength="80"':item.ring?'type="number" step="0.1" min="1" max="40"':'readonly'}></label><p>${priceText(item.price)}</p></div><button data-remove aria-label="Удалить ${item.label}">×</button>`;const input=el.querySelector("input");input.value=row.size;input.onchange=()=>{if(input.checkValidity()&&input.value){row.size=input.value;saveCart();}};el.querySelector("[data-remove]").onclick=()=>{cart.splice(index,1);saveCart();openCartView();};el.querySelector("[data-view]").onclick=()=>openProduct(item);rows.append(el);});
  const browse=cartDialog.querySelector("[data-browse]");if(browse)browse.onclick=()=>{cartDialog.close();openCatalogView();};
  const copy=cartDialog.querySelector("[data-copy]");if(copy)copy.onclick=async()=>{const message=cart.map((row,index)=>{const i=items.find(item=>item.id===row.id);return `${index+1}. ${i.label}${i.collection === "kruzhevo" ? " ["+i.id+"]; коллекция кружево; материал: "+i.material : ""}; желаемый размер: ${row.size}; ${priceText(i.price)}${i.availability ? "; "+i.availability : ""}`;}).join("\n");const status=cartDialog.querySelector("[data-copy-status]");try{await navigator.clipboard.writeText(message);status.textContent="заявка скопирована";}catch{const area=document.createElement("textarea");area.value=message;area.readOnly=true;status.replaceChildren(area);area.select();}};
  showDialog(cartDialog);
}
document.querySelectorAll("[data-catalog-open]").forEach(a=>a.onclick=e=>{e.preventDefault();openCatalogView();});
document.querySelector("[data-cart-open]").onclick=e=>{e.preventDefault();openCartView();};
document.querySelectorAll("[data-info]").forEach(a=>a.onclick=e=>{e.preventDefault();infoDialog.innerHTML=closeMarkup+(a.dataset.info==="about"?'<h1>kruzhilinajewellery</h1><p>джинжер · джулери · нурофен · кружево</p>':'<h1>доставка</h1><p>способ, стоимость и срок доставки согласуем при подтверждении заявки.</p>');showDialog(infoDialog);});
const menu=document.querySelector(".menu-toggle");menu.onclick=()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",open);document.querySelector(".site-nav").classList.toggle("is-open",open);};
document.querySelector(".site-nav").addEventListener("click",()=>{menu.setAttribute("aria-expanded","false");document.querySelector(".site-nav").classList.remove("is-open");});
saveCart();

document.querySelectorAll("[data-collection-open]").forEach(a=>a.onclick=e=>{e.preventDefault();openCatalogView(a.dataset.collectionOpen);});
const initialCollection = new URLSearchParams(location.search).get("collection");
document.querySelector(".site-header .site-brand").onclick = returnHome;
if(initialCollection && collectionNames[initialCollection]) openCatalogView(initialCollection);
