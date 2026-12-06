
let products = JSON.parse(localStorage.getItem("jnk_v2_products")) || [];
let transactions = JSON.parse(localStorage.getItem("jnk_v2_transactions")) || [];
let cart = [];

const $ = id => document.getElementById(id);

function save() {
  localStorage.setItem("jnk_v2_products", JSON.stringify(products));
  localStorage.setItem("jnk_v2_transactions", JSON.stringify(transactions));
}

function money(value) {
  return "₱" + Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.remove("active");
  });

  $(page).classList.add("active");

  document.querySelector(`[data-page="${page}"]`)
    .classList.add("active");

  $("pageTitle").textContent =
    page.charAt(0).toUpperCase() + page.slice(1);

  renderAll();
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// INVENTORY

function renderInventory() {
  const search = $("searchProduct").value.toLowerCase();

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(search) ||
    product.category.toLowerCase().includes(search)
  );

  $("productTable").innerHTML = "";

  if (!filtered.length) {
    $("productTable").innerHTML =
      `<tr><td colspan="6" class="empty">No products found.</td></tr>`;
    return;
  }

  filtered.forEach(product => {
    $("productTable").innerHTML += `
      <tr>
        <td>${escapeHTML(product.name)}</td>
        <td>${escapeHTML(product.category)}</td>
        <td>${product.quantity}</td>
        <td>${money(product.capital)}</td>
        <td>${money(product.price)}</td>
        <td>
          <button class="action-btn edit-btn"
            onclick="editProduct('${product.id}')">Edit</button>
          <button class="action-btn delete-btn"
            onclick="deleteProduct('${product.id}')">Delete</button>
        </td>
      </tr>
    `;
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function openModal() {
  $("productModal").classList.add("show");
}

function closeModal() {
  $("productModal").classList.remove("show");
  $("productForm").reset();
  $("productId").value = "";
  $("modalTitle").textContent = "Add Product";
}

$("addProductBtn").addEventListener("click", openModal);
$("closeModal").addEventListener("click", closeModal);

$("productForm").addEventListener("submit", event => {
  event.preventDefault();

  const id = $("productId").value;
  const name = $("productName").value.trim();
  const category = $("productCategory").value.trim();
  const quantity = Number($("productQuantity").value);
  const totalCapital = Number($("productCapital").value);
  const price = Number($("productPrice").value);

  if (
    !name || !category ||
    quantity < 0 || totalCapital < 0 || price < 0
  ) {
    notify("Please enter valid product details.");
    return;
  }

  const capital = quantity > 0
    ? totalCapital / quantity
    : 0;

  if (id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    product.name = name;
    product.category = category;
    product.quantity = quantity;
    product.capital = capital;
    product.price = price;

    notify("Product updated!");
  } else {
    products.push({
      id: Date.now().toString(),
      name,
      category,
      quantity,
      capital,
      price
    });

    notify("Product added!");
  }

  save();
  closeModal();
  renderAll();
});

function editProduct(id) {
  const product = products.find(item => item.id === id);

  if (!product) return;

  $("productId").value = product.id;
  $("productName").value = product.name;
  $("productCategory").value = product.category;
  $("productQuantity").value = product.quantity;
  $("productCapital").value =
    (product.capital * product.quantity).toFixed(2);
  $("productPrice").value = product.price;

  $("modalTitle").textContent = "Edit Product";
  openModal();
}

function deleteProduct(id) {
  const product = products.find(item => item.id === id);

  if (!product) return;

  if (confirm(`Permanently delete ${product.name}?`)) {
    products = products.filter(item => item.id !== id);
    cart = cart.filter(item => item.id !== id);

    save();
    renderAll();
    notify("Product deleted.");
  }
}

$("searchProduct").addEventListener("input", renderInventory);

// POINT OF SALE

function renderPOS() {
  $("posProducts").innerHTML = "";

  const available = products.filter(product =>
    product.quantity > 0
  );

  if (!available.length) {
    $("posProducts").innerHTML =
      `<p class="empty">No available products. Add stock first.</p>`;
  }

  available.forEach(product => {
    $("posProducts").innerHTML += `
      <div class="product-card">
        <h4>${escapeHTML(product.name)}</h4>
        <p>${money(product.price)}</p>
        <small>Stock: ${product.quantity}</small>
        <br><br>
        <button class="primary-btn"
          onclick="addToCart('${product.id}')">Add to Cart</button>
      </div>
    `;
  });

  renderCart();
}

function addToCart(id) {
  const product = products.find(item => item.id === id);

  if (!product || product.quantity <= 0) {
    notify("Product is out of stock.");
    return;
  }

  const existing = cart.find(item => item.id === id);

  if (existing) {
    if (existing.quantity >= product.quantity) {
      notify("Not enough stock.");
      return;
    }

    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      capital: product.capital,
      quantity: 1
    });
  }

  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  renderCart();
}

function renderCart() {
  $("cartItems").innerHTML = "";

  if (!cart.length) {
    $("cartItems").innerHTML =
      `<p class="empty">Your cart is empty.</p>`;
  }

  cart.forEach(item => {
    $("cartItems").innerHTML += `
      <div class="cart-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <br>
          ${item.quantity} × ${money(item.price)}
        </div>
        <div>
          <strong>${money(item.quantity * item.price)}</strong>
          <br>
          <button onclick="removeFromCart('${item.id}')">Remove</button>
        </div>
      </div>
    `;
  });

  $("cartTotal").textContent = money(
    cart.reduce((sum, item) =>
      sum + item.price * item.quantity, 0)
  );
}

$("checkoutBtn").addEventListener("click", checkout);

function checkout() {
  if (!cart.length) {
    notify("Your cart is empty.");
    return;
  }

  const insufficient = cart.find(item => {
    const product = products.find(p => p.id === item.id);
    return !product || product.quantity < item.quantity;
  });

  if (insufficient) {
    notify("Insufficient stock. Please check inventory.");
    renderAll();
    return;
  }

  const items = cart.map(item => ({
    ...item
  }));

  const total = items.reduce((sum, item) =>
    sum + item.price * item.quantity, 0);

  const profit = items.reduce((sum, item) =>
    sum + (item.price - item.capital) * item.quantity, 0);

  items.forEach(item => {
    const product = products.find(p => p.id === item.id);
    product.quantity -= item.quantity;
  });

  const transaction = {
    id: Date.now().toString(),
    date: new Date().toLocaleString(),
    items,
    total,
    profit
  };

  transactions.unshift(transaction);

  save();
  cart = [];

  renderAll();
  notify("Transaction completed!");

  printReceipt(transaction);
}

// RECEIPT

function printReceipt(transaction) {
  const receiptWindow = window.open("", "_blank");

  if (!receiptWindow) {
    notify("Allow pop-ups to print your receipt.");
    return;
  }

  const rows = transaction.items.map(item => `
    <tr>
      <td>${escapeHTML(item.name)}</td>
      <td>${item.quantity}</td>
      <td>${money(item.price * item.quantity)}</td>
    </tr>
  `).join("");

  receiptWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>JNK Motor Shop Receipt</title>
      <style>
        body { font-family: Arial; padding: 25px; }
        h2, p { text-align: center; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 10px; border-bottom: 1px solid #ddd; }
        .total { text-align: right; margin-top: 20px; }
      </style>
    </head>
    <body>
      <h2>JNK MOTOR SHOP</h2>
      <p>Ride with passion. Shop with confidence.</p>
      <hr>
      <p>Transaction: ${transaction.id}</p>
      <p>${escapeHTML(transaction.date)}</p>
      <table>
        <thead>
          <tr><th>Product</th><th>Qty</th><th>Amount</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <h3 class="total">TOTAL: ${money(transaction.total)}</h3>
      <p>Thank you for shopping!</p>
      <script>
        window.onload = () => window.print();
      <\/script>
    </body>
    </html>
  `);

  receiptWindow.document.close();
}

// TRANSACTIONS

function renderTransactions() {
  $("transactionList").innerHTML = "";

  if (!transactions.length) {
    $("transactionList").innerHTML =
      `<p class="empty">No transactions yet.</p>`;
    return;
  }

  transactions.forEach(transaction => {
    $("transactionList").innerHTML += `
      <div class="cart-item">
        <div>
          <strong>Transaction #${transaction.id}</strong>
          <p>${escapeHTML(transaction.date)}</p>
          <small>${transaction.items.length} product type(s)</small>
        </div>
        <div>
          <strong>${money(transaction.total)}</strong>
          <br>
          <button class="action-btn edit-btn"
            onclick="reprintReceipt('${transaction.id}')">
            Receipt
          </button>
        </div>
      </div>
    `;
  });
}

function reprintReceipt(id) {
  const transaction = transactions.find(item => item.id === id);

  if (transaction) {
    printReceipt(transaction);
  }
}

// DASHBOARD AND REPORTS

function renderDashboard() {
  $("totalProducts").textContent = products.length;

  $("totalStock").textContent = products.reduce(
    (sum, product) => sum + product.quantity, 0
  );

  const sales = transactions.reduce(
    (sum, transaction) => sum + transaction.total, 0
  );

  $("totalSales").textContent = money(sales);
  $("totalTransactions").textContent = transactions.length;

  $("recentTransactions").innerHTML = "";

  if (!transactions.length) {
    $("recentTransactions").innerHTML =
      `<p class="empty">No transactions yet.</p>`;
  }

  transactions.slice(0, 5).forEach(transaction => {
    $("recentTransactions").innerHTML += `
      <div class="cart-item">
        <span>${escapeHTML(transaction.date)}</span>
        <strong>${money(transaction.total)}</strong>
      </div>
    `;
  });
}

function renderReports() {
  const revenue = transactions.reduce(
    (sum, transaction) => sum + transaction.total, 0
  );

  const profit = transactions.reduce(
    (sum, transaction) => sum + transaction.profit, 0
  );

  $("reportRevenue").textContent = money(revenue);
  $("reportProfit").textContent = money(profit);
}

// CSV EXPORT

$("exportBtn").addEventListener("click", () => {
  if (!transactions.length) {
    notify("No transactions to export.");
    return;
  }

  const rows = [
    ["Transaction ID", "Date", "Total", "Profit"]
  ];

  transactions.forEach(transaction => {
    rows.push([
      transaction.id,
      transaction.date,
      transaction.total,
      transaction.profit
    ]);
  });

  const csv = rows.map(row =>
    row.map(value =>
      `"${String(value).replace(/"/g, '""')}"`
    ).join(",")
  ).join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "jnk-motor-shop-reports.csv";
  link.click();

  URL.revokeObjectURL(url);
  notify("Report exported!");
});

// THEME

$("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");

  localStorage.setItem(
    "jnk_v2_theme",
    document.body.classList.contains("light") ? "light" : "dark"
  );
});

// RENDER EVERYTHING

function renderAll() {
  renderInventory();
  renderPOS();
  renderTransactions();
  renderDashboard();
  renderReports();
}

if (localStorage.getItem("jnk_v2_theme") === "light") {
  document.body.classList.add("light");
}

renderAll();
$("resetBtn").addEventListener("click", () => {
  const confirmReset = confirm(
    "WARNING! This will permanently erase ALL products and transactions. Continue?"
  );

  if (!confirmReset) return;

  const doubleCheck = confirm(
    "Are you REALLY sure? This action cannot be undone!"
  );

  if (!doubleCheck) return;

  products = [];
  transactions = [];
  cart = [];

  save();
  renderAll();

  notify("System successfully reset!");
});