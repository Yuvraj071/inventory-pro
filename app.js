const $ = id => document.getElementById(id);
const page = location.pathname.split("/").pop() || "index.html";
const id = new URLSearchParams(location.search).get("id");
const form = $("form");
const rupees = n => "₹" + Number(n).toLocaleString("en-IN");
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const colors = ["av-blue", "av-violet", "av-green", "av-orange"];
const avatar = (name, i, extra = "") =>
  `<span class="product-avatar ${colors[i % 4]} ${extra}">${esc((extra || !name.includes(" ") ? name.slice(0, 2) : name.split(" ").slice(0, 2).map(w => w[0]).join("")).toUpperCase())}</span>`;
const isLow = p => p.quantity < p.reorder_level;
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const set = (i, v) => { $(i).textContent = v; };

// Data is saved in this browser (localStorage). Demo login only, no server.
const KEY = "inventorypro-data";
const day = n => Date.now() - n * 86400000;
const seed = () => ({
  categories: [
    { id: 1, name: "Electronics", description: "Electronic devices and cables" },
    { id: 2, name: "Accessories", description: "Computer and desk accessories" },
    { id: 3, name: "Stationery", description: "Everyday office supplies" }
  ],
  suppliers: [
    { id: 1, name: "TechSource", email: "hello@techsource.example", phone: "+91 98765 43210" },
    { id: 2, name: "Paper House", email: "sales@paperhouse.example", phone: "+91 98765 12345" },
    { id: 3, name: "WireWorld", email: "contact@wireworld.example", phone: "+91 98765 67890" }
  ],
  products: [
    ["Epson EcoTank Printer", 1, 1, 24, 10, 14500],
    ["Wireless Keyboard", 2, 1, 4, 10, 1250],
    ["Notebook A4 Pack", 3, 2, 86, 10, 180],
    ["Wireless Mouse", 2, 1, 6, 12, 650],
    ["HDMI Cable 2m", 1, 3, 3, 15, 320],
    ["Blue Ball Pen (Pack)", 3, 2, 120, 10, 90]
  ].map(([name, category_id, supplier_id, quantity, reorder_level, price], i) =>
    ({ id: i + 1, name, sku: "PRD-" + (1001 + i), category_id, supplier_id, quantity, reorder_level, price, created: day(i) }))
});
const load = () => JSON.parse(localStorage.getItem(KEY)) || seed();

function fail(message) {
  alert(message);
  throw new Error(message);
}

async function api(url, method = "GET", body) {
  if (url === "login") {
    if (body.email !== "admin@example.com" || body.password !== "admin123") fail("Wrong email or password");
    (body.remember ? localStorage : sessionStorage).setItem(KEY + "-user", body.email);
    return;
  }
  if (url === "logout") {
    localStorage.removeItem(KEY + "-user");
    sessionStorage.removeItem(KEY + "-user");
    return;
  }
  if (!localStorage.getItem(KEY + "-user") && !sessionStorage.getItem(KEY + "-user")) {
    location.href = "login.html";
    throw new Error("login");
  }

  const db = load();
  if (url === "data") {
    const find = (list, itemId) => list.find(x => x.id === itemId);
    return {
      products: db.products.map(p => ({ ...p,
        category: find(db.categories, p.category_id).name,
        supplier: find(db.suppliers, p.supplier_id).name,
        age: Math.floor((Date.now() - p.created) / 86400000) })),
      categories: db.categories.map(c => ({ ...c, products: db.products.filter(p => p.category_id === c.id).length })),
      suppliers: db.suppliers.map(s => ({ ...s, products: db.products.filter(p => p.supplier_id === s.id).length }))
    };
  }

  const [table, itemId] = url.split("/");
  const list = db[table];
  const index = list.findIndex(x => x.id === Number(itemId));
  if (method === "DELETE") {
    const link = { categories: "category_id", suppliers: "supplier_id" }[table];
    if (link && db.products.some(p => p[link] === Number(itemId))) fail("Is record se products jude hain, pehle unhe delete karo.");
    list.splice(index, 1);
  } else {
    const item = { ...body };
    ["category_id", "supplier_id", "quantity", "reorder_level", "price"].forEach(k => {
      if (k in item) item[k] = Number(item[k]);
    });
    const unique = { products: "sku", categories: "name" }[table];
    if (unique && list.some((x, i) => i !== index && x[unique].toLowerCase() === item[unique].toLowerCase())) fail("Ye naam ya SKU pehle se hai.");
    if (method === "PUT") list[index] = { ...list[index], ...item };
    else list.push({ ...item, id: Math.max(0, ...list.map(x => x.id)) + 1, created: Date.now() });
  }
  localStorage.setItem(KEY, JSON.stringify(db));
}
async function logout() {
  await api("logout", "POST");
  location.href = "login.html";
}
async function removeItem(table, itemId) {
  if (!confirm("Delete this record?")) return;
  await api(table + "/" + itemId, "DELETE");
  location.reload();
}
const actions = (formPage, table, itemId) =>
  `<a class="btn btn-sm btn-light border" href="${formPage}?id=${itemId}">Edit</a>
   <button class="btn btn-sm btn-outline-danger" type="button" onclick="removeItem('${table}', ${itemId})">Delete</button>`;
const options = (list, first) =>
  `<option value="">${first}</option>` + list.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("");

function dashboard({ products }) {
  const low = products.filter(isLow);
  const value = sum(products, p => p.quantity * p.price);
  set("total", products.length);
  set("units", sum(products, p => p.quantity).toLocaleString("en-IN"));
  set("value", value >= 100000 ? "₹" + (value / 100000).toFixed(2) + "L" : rupees(value));
  set("lowCount", low.length);
  set("badge", low.length);
  $("rows").innerHTML = [...products].sort((a, b) => a.age - b.age || a.id - b.id).slice(0, 4).map(p => {
    const added = p.age === 0 ? "today" : p.age === 1 ? "yesterday" : p.age + " days ago";
    return `<tr><td><div class="product-cell">${avatar(p.name, p.id - 1)}<span><strong>${esc(p.name)}</strong><small>Added ${added}</small></span></div></td>
      <td>${esc(p.sku)}</td><td>${esc(p.category)}</td>
      <td><span class="quantity-pill ${isLow(p) ? "low" : "good"}">${p.quantity} units</span></td><td>${rupees(p.price)}</td></tr>`;
  }).join("");
  $("alerts").innerHTML = low.map(p =>
    `<div class="alert-row">${avatar(p.name, p.id - 1)}<div class="flex-grow-1"><strong>${esc(p.name)}</strong><small>${esc(p.category)}</small></div>
     <span class="text-danger fw-semibold small">${p.quantity} left</span></div>`).join("");
}

function productList({ products, categories }) {
  $("fCat").innerHTML = options(categories, "All categories");
  const draw = () => {
    const word = $("search").value.trim().toLowerCase();
    const list = products.filter(p =>
      (p.name + " " + p.sku).toLowerCase().includes(word) &&
      (!$("fCat").value || p.category_id == $("fCat").value) &&
      ($("fStock").value !== "Low stock only" || isLow(p)));
    set("count", "(" + list.length + ")");
    set("showing", `Showing ${list.length} of ${products.length} products`);
    $("rows").innerHTML = list.map(p =>
      `<tr><td><div class="product-cell">${avatar(p.name, p.id - 1)}<strong>${esc(p.name)}</strong></div></td>
       <td>${esc(p.sku)}</td><td>${esc(p.category)}</td><td>${esc(p.supplier)}</td>
       <td><span class="quantity-pill ${isLow(p) ? "low" : "good"}">${p.quantity}</span></td>
       <td>${rupees(p.price)}</td><td>${actions("product-form.html", "products", p.id)}</td></tr>`).join("");
  };
  $("filter").onsubmit = e => { e.preventDefault(); draw(); };
  $("search").oninput = $("fCat").onchange = $("fStock").onchange = draw;
  draw();
}

function categoryList({ categories }) {
  set("count", categories.length + " categories");
  $("rows").innerHTML = categories.map((c, i) =>
    `<tr><td>${avatar(c.name, i, "me-2")}<strong>${esc(c.name)}</strong></td><td>${esc(c.description)}</td>
     <td>${c.products}</td><td>${actions("category-form.html", "categories", c.id)}</td></tr>`).join("");
}

function supplierList({ suppliers }) {
  set("count", suppliers.length + " suppliers");
  $("rows").innerHTML = suppliers.map(s =>
    `<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.email)}</td><td>${esc(s.phone)}</td>
     <td>${s.products}</td><td>${actions("supplier-form.html", "suppliers", s.id)}</td></tr>`).join("");
}

function report({ products, categories }) {
  set("total", products.length);
  set("units", sum(products, p => p.quantity));
  set("value", rupees(sum(products, p => p.quantity * p.price)));
  $("rows").innerHTML = categories.map(c => {
    const list = products.filter(p => p.category_id === c.id);
    const units = sum(list, p => p.quantity);
    const reorder = units < sum(list, p => p.reorder_level);
    return `<tr><td><strong>${esc(c.name)}</strong></td><td>${list.length}</td><td>${units}</td>
      <td>${rupees(sum(list, p => p.quantity * p.price))}</td>
      <td><span class="quantity-pill ${reorder ? "low" : "good"}">${reorder ? "Reorder" : "In stock"}</span></td></tr>`;
  }).join("");
  const low = products.filter(isLow);
  set("badge", low.length + " items");
  $("reorder").innerHTML = low.map(p =>
    `<tr><td>${esc(p.name)}</td><td>${esc(p.sku)}</td><td>${p.quantity}</td><td>${p.reorder_level}</td>
     <td><span class="text-danger fw-semibold">Order more</span></td></tr>`).join("");
}

// Add / edit forms
function setupForm(data, table, back) {
  if (table === "products") {
    form.category_id.innerHTML = options(data.categories, "Choose category");
    form.supplier_id.innerHTML = options(data.suppliers, "Choose supplier");
  }
  const item = data[table].find(x => x.id == id);
  if (item) {
    [...form.elements].forEach(el => { if (el.name) el.value = item[el.name] ?? ""; });
    const title = document.querySelector(".page-title");
    title.textContent = title.textContent.replace("Add", "Edit");
  }
  form.onsubmit = async e => {
    e.preventDefault();
    await api(item ? table + "/" + id : table, item ? "PUT" : "POST", Object.fromEntries(new FormData(form)));
    alert("Saved successfully");
    location.href = back;
  };
}

if (page === "login.html") {
  form.onsubmit = async e => {
    e.preventDefault();
    await api("login", "POST", { email: form.email.value, password: form.password.value, remember: form.remember.checked });
    location.href = "index.html";
  };
} else {
  const pages = {
    "index.html": dashboard,
    "products.html": productList,
    "categories.html": categoryList,
    "suppliers.html": supplierList,
    "report.html": report,
    "product-form.html": d => setupForm(d, "products", "products.html"),
    "category-form.html": d => setupForm(d, "categories", "categories.html"),
    "supplier-form.html": d => setupForm(d, "suppliers", "suppliers.html")
  };
  api("data").then(pages[page]);
}
