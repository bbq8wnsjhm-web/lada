const priceText = value => value == null ? "цена по запросу" : new Intl.NumberFormat("ru-RU").format(value) + " ₽";
const collectionNames = { ginger: "джинжер", jewelry: "джулери", nurofen: "нурофен", kruzhevo: "кружево" };
const assetUrl = path => "../../" + path.replace(/^\.\//, "");
const items = [...document.querySelectorAll("[data-collection]:not(.collection--kruzhevo) .product")].map((button, index) => {
  const image = button.querySelector("img").getAttribute("src");
  const data = (window.PRODUCTS || []).find(p => [p.image, ...(p.images || [])].some(src => assetUrl(src) === image));
  const collection = new URL(button.closest("[data-collection]").dataset.catalog, location.href).searchParams.get("collection");
  const label = button.dataset.alt.toLowerCase();
  return { id: String(index), label, image, price: data?.price ?? [10000, 5000, 15000, 15000, 10000, 5000, 10000, 15000, 5000, 15000, 5000, 10000][index], collection, kind: /кольцо/.test(label) ? "кольцо" : label.split(" ")[0], images: [...new Set([image, ...(data?.images || []).map(assetUrl)])], ring: /кольцо/.test(label) };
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
function showDialog(dialog) { document.body.classList.add("modal-open"); if(!dialog.open) dialog.showModal(); }
const closeMarkup = '<button class="close" data-close aria-label="Закрыть">×</button>';
const productDialog = makeDialog("product-dialog", "карточка изделия");
const catalogDialog = makeDialog("catalog-dialog", "каталог");
const cartDialog = makeDialog("cart-dialog", "корзина");
const infoDialog = makeDialog("info-dialog", "информация");
function openItem(button) { openProduct(itemForButton(button)); }
function openProduct(item) {
  if(!item) return;
  productDialog.innerHTML = `${closeMarkup}<div class="item-gallery"><img src="${item.image}" alt="${item.label}"><div class="gallery-thumbs">${item.images.map((src,i)=>`<button data-photo="${i}" aria-label="Ракурс ${i+1}" aria-pressed="${i===0}"><img src="${src}" alt=""></button>`).join("")}</div></div><div class="item-info"><button class="text-link" data-item-catalog>коллекция ${collectionNames[item.collection]} ↗</button><h1>${item.label}</h1><p>${priceText(item.price)}</p><dl><div><dt>материал</dt><dd>${item.material || "уточняется"}</dd></div><div><dt>наличие и срок</dt><dd>${item.availability || "уточняются при заказе"}</dd></div></dl>${item.description ? `<p>${item.description}</p>` : ""}<form><label for="item-size">${item.ring ? "ваш размер кольца" : "параметры изделия"}</label>${item.sizeOnRequest ? `<input id="item-size" name="size" type="text" maxlength="80" placeholder="${item.ring ? "желаемый размер или уточнить" : "s / m или уточнить"}"><p class="fine">наличие и размер уточняются. желаемый размер не означает, что изделие есть в наличии.</p>` : item.ring ? '<input id="item-size" name="size" type="number" step="0.1" min="1" max="40" placeholder="например, 17.5" required><details><summary>как узнать свой размер</summary><p>измерьте внутренний диаметр подходящего кольца в миллиметрах. для точного подбора примерьте кольцемер у ювелира. доступность размера уточним.</p></details>' : '<p>размер и посадку согласуем перед заказом.</p>'}<p class="form-error" role="alert"></p><button class="primary" type="submit">заказать</button><p class="fine">заявка без оплаты · цену и параметры подтвердим</p></form><details><summary>материалы и уход</summary><p>${item.material ? "материал: " + item.material + ". рекомендации по уходу уточним при согласовании заявки." : "точный состав и рекомендации по уходу для этого изделия пока не указаны."}</p></details><button class="text-link back" data-close>← назад</button></div>`;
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
  form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;cart.push({id:item.id,size:item.sizeOnRequest?(form.elements.size.value.trim()||"уточнить"):item.ring?form.elements.size.value:"уточнить"});saveCart();productDialog.close();openCartView();};
  showDialog(productDialog);
}
function openCatalogView(collection="all") {
  catalogDialog.innerHTML=`${closeMarkup}<h1>каталог</h1><div class="filters"><nav>${["all",...Object.keys(collectionNames)].map(key=>`<button data-filter="${key}" aria-pressed="${collection===key}">${collectionNames[key]||"все"}</button>`).join("")}</nav><label>тип изделия <select><option value="all">все</option>${[...new Set(items.map(i=>i.kind))].map(kind=>`<option>${kind}</option>`).join("")}</select></label></div><div class="catalog-grid"></div>`;
  let filter=collection;
  const select=catalogDialog.querySelector("select");
  const render=()=>{const visible=items.filter(i=>(filter==="all"||i.collection===filter)&&(select.value==="all"||i.kind===select.value));catalogDialog.querySelector(".catalog-grid").innerHTML=visible.length?visible.map(i=>`<button class="catalog-card" data-item="${i.id}"><span class="catalog-image"><img src="${i.image}" alt="${i.label}" loading="lazy">${i.images[1]?`<img class="alternate" src="${i.images[1]}" alt="" loading="lazy">`:""}</span><span>${i.label}</span><small>${collectionNames[i.collection]}</small><span>${priceText(i.price)}</span></button>`).join(""):'<div class="empty">ничего не нашлось <button data-reset>сбросить фильтры</button></div>';};
  catalogDialog.onclick=e=>{if(e.target.closest("[data-close]"))catalogDialog.close();const b=e.target.closest("[data-filter]");if(b){filter=b.dataset.filter;catalogDialog.querySelectorAll("[data-filter]").forEach(x=>x.setAttribute("aria-pressed",x===b));render();}const card=e.target.closest("[data-item]");if(card)openProduct(items.find(i=>i.id===card.dataset.item));if(e.target.closest("[data-reset]"))openCatalogView();};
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
if(initialCollection && collectionNames[initialCollection]) openCatalogView(initialCollection);
