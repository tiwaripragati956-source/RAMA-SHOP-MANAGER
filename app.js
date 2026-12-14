"use strict";

const STORAGE_KEY = "rama-shop-manager-data-v1";
const now = new Date();
const dateOffset = (days) => { const d = new Date(now); d.setDate(d.getDate() - days); return d.toISOString().slice(0, 10); };
const demoData = {
  products:[
    {id:"p1",name:"Basmati Rice 5kg",sku:"RICE-5",category:"Groceries",cost:420,price:520,stock:24,lowStock:8},
    {id:"p2",name:"Sunflower Oil 1L",sku:"OIL-1",category:"Groceries",cost:135,price:165,stock:5,lowStock:8},
    {id:"p3",name:"Washing Powder 1kg",sku:"WASH-1",category:"Household",cost:95,price:130,stock:0,lowStock:6},
    {id:"p4",name:"Toothpaste 150g",sku:"DENT-150",category:"Personal Care",cost:72,price:95,stock:18,lowStock:5},
    {id:"p5",name:"Tea 250g",sku:"TEA-250",category:"Groceries",cost:105,price:145,stock:7,lowStock:10},
    {id:"p6",name:"Dish Wash Liquid",sku:"DISH-500",category:"Household",cost:82,price:115,stock:15,lowStock:5}
  ],
  customers:[
    {id:"c1",name:"Amit Sharma",phone:"9876543210",email:"amit@example.com",address:"Main Road, Rama Nagar"},
    {id:"c2",name:"Priya Verma",phone:"9123456780",email:"priya@example.com",address:"Station Road"},
    {id:"c3",name:"Rahul Gupta",phone:"9988776655",email:"",address:"Market Area"}
  ],
  sales:[
    {id:"s1",invoice:"INV-1001",customerId:"c1",items:[{productId:"p1",name:"Basmati Rice 5kg",quantity:2,price:520}],discount:20,payment:"UPI",date:dateOffset(0)},
    {id:"s2",invoice:"INV-1002",customerId:"c2",items:[{productId:"p4",name:"Toothpaste 150g",quantity:3,price:95},{productId:"p6",name:"Dish Wash Liquid",quantity:1,price:115}],discount:0,payment:"Cash",date:dateOffset(1)},
    {id:"s3",invoice:"INV-1003",customerId:"c3",items:[{productId:"p2",name:"Sunflower Oil 1L",quantity:2,price:165}],discount:10,payment:"Card",date:dateOffset(2)},
    {id:"s4",invoice:"INV-1004",customerId:"c1",items:[{productId:"p5",name:"Tea 250g",quantity:4,price:145}],discount:0,payment:"UPI",date:dateOffset(4)},
    {id:"s5",invoice:"INV-1005",customerId:"c2",items:[{productId:"p1",name:"Basmati Rice 5kg",quantity:1,price:520},{productId:"p6",name:"Dish Wash Liquid",quantity:2,price:115}],discount:25,payment:"Cash",date:dateOffset(6)}
  ],
  expenses:[
    {id:"e1",category:"Rent",description:"Shop monthly rent",amount:12000,date:dateOffset(1)},
    {id:"e2",category:"Utilities",description:"Electricity bill",amount:2400,date:dateOffset(3)},
    {id:"e3",category:"Transport",description:"Stock delivery",amount:850,date:dateOffset(5)},
    {id:"e4",category:"Other",description:"Cleaning supplies",amount:620,date:dateOffset(7)}
  ]
};

let state;
let storageSnapshot=null;
let storageHadData=false;
let storageBlocked=false;
try{
  state=loadData();
}catch(error){
  console.error("Could not load saved shop data:",error);
}
let toastTimer;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const currency = (value) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(value || 0);

function loadData(){
  const saved=localStorage.getItem(STORAGE_KEY);
  if(saved===null){
    if(storageHadData)throw new Error("Saved shop data was removed");
    storageSnapshot=null;
    return structuredClone(demoData);
  }
  const parsed=parseStoredData(saved);
  storageSnapshot=saved;
  storageHadData=true;
  storageBlocked=false;
  return parsed;
}

function parseStoredData(saved){
  const parsed=JSON.parse(saved);
  if(!parsed||!Array.isArray(parsed.products)||!Array.isArray(parsed.sales)||!Array.isArray(parsed.customers)||!Array.isArray(parsed.expenses)){
    throw new Error("Saved shop data has an invalid structure");
  }
  return parsed;
}

function saveData(data){
  const serialized=JSON.stringify(data);
  localStorage.setItem(STORAGE_KEY,serialized);
  return serialized;
}

function refreshFromStorageSnapshot(saved){
  if(saved===null){
    storageBlocked=true;
    closeModal();
    showToast("Saved shop data is missing. No changes were saved. Restore it from a backup before continuing.",8000);
    return false;
  }
  try{
    state=parseStoredData(saved);
    storageSnapshot=saved;
    storageHadData=true;
    storageBlocked=false;
    closeModal();
    refreshShopIdentity();
    render();
    showToast("Data changed in another tab. Latest data was loaded; review it and retry.",8000);
  }catch(error){
    console.error("Could not load the latest saved shop data:",error);
    storageBlocked=true;
    closeModal();
    showToast("Latest saved data is invalid. No changes were saved; restore from a backup before continuing.",8000);
  }
  return false;
}

async function commitState(update){
  const expectedSnapshot=storageSnapshot;
  if(storageBlocked){
    showToast("Safe saving is blocked because the saved data is unavailable or invalid. No changes were saved.",8000);
    return false;
  }
  if(!navigator.locks||typeof navigator.locks.request!=="function"){
    showToast("Safe saving is unavailable in this browser context because Web Locks are not supported. No changes were saved.",8000);
    return false;
  }
  try{
    return await navigator.locks.request(STORAGE_KEY,async()=>{
      const currentSnapshot=localStorage.getItem(STORAGE_KEY);
      if(currentSnapshot!==expectedSnapshot)return refreshFromStorageSnapshot(currentSnapshot);
      if(currentSnapshot===null&&storageHadData){
        storageBlocked=true;
        closeModal();
        showToast("Saved shop data is missing. No changes were saved. Restore it from a backup before continuing.",8000);
        return false;
      }
      let nextState;
      try{
        nextState=structuredClone(currentSnapshot===null?demoData:parseStoredData(currentSnapshot));
      }catch(error){
        console.error("Could not read the latest saved shop data:",error);
        storageBlocked=true;
        showToast("Latest saved data is invalid. No changes were saved; restore it from a backup before continuing.",8000);
        return false;
      }
      if(update(nextState)===false){
        showToast("This record is no longer available. Saved data was not changed.",8000);
        return false;
      }
      const serialized=saveData(nextState);
      state=nextState;
      storageSnapshot=serialized;
      storageHadData=true;
      storageBlocked=false;
      return true;
    });
  }catch(error){
    console.error("Could not save shop data:",error);
    showToast("Safe save failed or the cross-tab lock could not be acquired. Saved records are unchanged; no unlocked write was attempted.",8000);
    return false;
  }
}

function refreshStateFromStorage(){
  try{
    const saved=localStorage.getItem(STORAGE_KEY);
    if(saved===null&&storageHadData){
      storageBlocked=true;
      showToast("Saved shop data is missing. No changes were made. Restore it from a backup before continuing.",8000);
      return false;
    }
    state=loadData();
    return true;
  }catch(error){
    console.error("Could not refresh saved shop data:",error);
    showToast("Could not load the latest saved data. Sales were not changed.",8000);
    return false;
  }
}

function uid(prefix){ return `${prefix}${Date.now()}${Math.floor(Math.random()*1000)}`; }
function formatDate(value){ return value ? new Intl.DateTimeFormat("en-IN",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(`${value}T00:00:00`)) : "-"; }
function saleSubtotal(sale){ return sale.items.reduce((sum,item)=>sum+item.price*item.quantity,0); }
function saleTotal(sale){ return saleSubtotal(sale)-Number(sale.discount||0); }
function isSaleActive(sale){ return sale.status!=="CANCELLED"; }
function hasCostPriceSnapshot(item){ return typeof item.costPriceAtSale==="number"&&Number.isFinite(item.costPriceAtSale)&&item.costPriceAtSale>=0; }
function saleHasCostPriceSnapshots(sale){ return sale.items.every(hasCostPriceSnapshot); }
function historicalCostDisplay(item){ return hasCostPriceSnapshot(item)?currency(item.costPriceAtSale):"Not Available"; }
function itemRevenue(item){ return item.price*item.quantity; }
function itemProfit(item){ return hasCostPriceSnapshot(item)?itemRevenue(item)-item.costPriceAtSale*item.quantity:null; }
function itemProfitDisplay(item){ const profit=itemProfit(item); return profit===null?"Not Available":currency(profit); }
function saleCustomerName(sale){ return typeof sale.customerNameAtSale==="string"&&sale.customerNameAtSale.trim()?sale.customerNameAtSale:customerName(sale.customerId); }
function cancelSaleInState(data,saleId){
  const sale=data.sales.find(item=>item.id===saleId);
  if(!sale)return "This invoice is no longer available. Inventory was not changed.";
  if(!isSaleActive(sale))return "This sale is already cancelled. Inventory was not changed.";
  if(!Array.isArray(sale.items)||!sale.items.length)return "This invoice has no valid items. Inventory was not changed.";

  const quantitiesByProduct=new Map();
  for(const item of sale.items){
    const quantity=Number(item.quantity);
    if(!Number.isSafeInteger(quantity)||quantity<1)return "This invoice has an invalid quantity. Inventory was not changed.";
    const product=data.products.find(product=>product.id===item.productId);
    if(!product)return `Cannot cancel this invoice because "${item.name||item.productId}" is missing from inventory. No changes were saved.`;
    const quantityToRestore=(quantitiesByProduct.get(product.id)||0)+quantity;
    if(!Number.isSafeInteger(quantityToRestore))return "The invoice quantity is too large to restore safely. Inventory was not changed.";
    quantitiesByProduct.set(product.id,quantityToRestore);
  }

  for(const [productId,quantity] of quantitiesByProduct){
    const product=data.products.find(item=>item.id===productId);
    const stock=Number(product.stock);
    if(!Number.isSafeInteger(stock)||stock<0||!Number.isSafeInteger(stock+quantity)){
      return `Cannot cancel this invoice because stock for "${product.name}" is invalid. No changes were saved.`;
    }
  }

  quantitiesByProduct.forEach((quantity,productId)=>{
    const product=data.products.find(item=>item.id===productId);
    product.stock=Number(product.stock)+quantity;
  });
  sale.status="CANCELLED";
  return "";
}
function calculateProfitMetrics(data){
  const sales=data.sales.filter(isSaleActive);
  const totalSales=sales.reduce((sum,sale)=>sum+saleTotal(sale),0);
  let missingCostItemCount=0;
  let missingCostSaleCount=0;
  const salesWithCostSnapshots=sales.filter(sale=>{
    const missingItems=sale.items.filter(item=>!hasCostPriceSnapshot(item));
    missingCostItemCount+=missingItems.length;
    if(missingItems.length)missingCostSaleCount+=1;
    return missingItems.length===0;
  });
  const verifiedSalesRevenue=salesWithCostSnapshots.reduce((sum,sale)=>sum+saleTotal(sale),0);
  const costOfGoodsSold=salesWithCostSnapshots.reduce((sum,sale)=>sum+sale.items.reduce((saleCost,item)=>saleCost+item.costPriceAtSale*item.quantity,0),0);
  const totalExpenses=data.expenses.reduce((sum,expense)=>sum+Number(expense.amount||0),0);
  const grossProfit=verifiedSalesRevenue-costOfGoodsSold;
  return{totalSales,verifiedSalesRevenue,costOfGoodsSold,totalExpenses,grossProfit,netProfit:grossProfit-totalExpenses,missingCostItemCount,missingCostSaleCount,profitIsPartial:missingCostItemCount>0};
}
function customerName(id){ return state.customers.find(customer=>customer.id===id)?.name || "Walk-in Customer"; }
function stockStatus(product){ if(product.stock<=0)return{label:"Out of stock",className:"out"}; if(product.stock<=product.lowStock)return{label:"Low stock",className:"low"}; return{label:"In stock",className:""}; }
function escapeHtml(value){ return String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"); }

function refreshShopIdentity(){
  const shopName=state.settings?.shopName||"Rama Shop";
  $(".brand strong").textContent=shopName;
  $(".brand-mark").textContent=shopName.charAt(0).toUpperCase();
  document.title=`${shopName} - Manager`;
}

function invoiceNumber(sale){
  const match=String(sale.invoice||"").match(/\d+$/);
  return match?Number(match[0]):0;
}

function compareSalesNewestFirst(a,b){
  const aCreatedAt=Date.parse(a.createdAt||a.created_at||"");
  const bCreatedAt=Date.parse(b.createdAt||b.created_at||"");
  const aHasTimestamp=Number.isFinite(aCreatedAt);
  const bHasTimestamp=Number.isFinite(bCreatedAt);

  if(aHasTimestamp&&bHasTimestamp)return bCreatedAt-aCreatedAt;
  if(aHasTimestamp!==bHasTimestamp)return aHasTimestamp?-1:1;

  const dateOrder=String(b.date||"").localeCompare(String(a.date||""));
  if(dateOrder!==0)return dateOrder;
  return invoiceNumber(b)-invoiceNumber(a);
}

function showToast(message,duration=2400){
  const toast=$("#toast");
  toast.textContent=message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove("show"),duration);
}

function openModal(title,content){
  $("#modalTitle").textContent=title;
  $("#modalContent").innerHTML=content;
  $("#modalBackdrop").classList.add("open");
  $("#modalBackdrop").setAttribute("aria-hidden","false");
  const input=$("#modalContent input, #modalContent select, #modalContent textarea");
  if(input) input.focus();
}

function closeModal(){
  $("#modalBackdrop").classList.remove("open");
  $("#modalBackdrop").setAttribute("aria-hidden","true");
  $("#modalContent").innerHTML="";
}

function navigate(page,action){
  $$(".page").forEach(section=>section.classList.remove("active"));
  $(`#${page}-page`).classList.add("active");
  $$(".nav-item").forEach(item=>item.classList.toggle("active",item.dataset.page===page));
  $("#pageTitle").textContent=page==="sales"?"Sales & Billing":page.charAt(0).toUpperCase()+page.slice(1);
  $("#sidebar").classList.remove("open");
  render();
  if(action==="add-product")openProductModal();
  if(action==="new-sale")openSaleModal();
  if(action==="add-customer")openCustomerModal();
  if(action==="add-expense")openExpenseModal();
}

function render(){
  renderDashboard(); renderInventory(); renderSales(); renderCustomers(); renderExpenses(); renderReports(); renderCategories();
}

function renderDashboard(){
  const {totalSales,netProfit,missingCostItemCount,missingCostSaleCount,profitIsPartial}=calculateProfitMetrics(state);
  const sales=state.sales.filter(isSaleActive);
  const activeProducts=state.products.filter(product=>product.archived!==true);
  const stockValue=activeProducts.reduce((sum,product)=>sum+product.cost*product.stock,0);
  const lowStock=activeProducts.filter(product=>product.stock<=product.lowStock).length;
  const profitLabel=profitIsPartial?"Net Profit (partial)":"Net Profit";
  const profitDetail=profitIsPartial?`${missingCostSaleCount} sale(s), ${missingCostItemCount} item(s): Historical cost/profit Not Available without snapshots.`:"Gross Profit - Total Expenses";
  $("#dashboardStats").innerHTML=[["Total Sales",currency(totalSales),`${sales.length} invoices`],[profitLabel,currency(netProfit),profitDetail],["Stock Value",currency(stockValue),`${activeProducts.length} products`],["Low Stock",lowStock,"Needs attention"]].map(([label,value,detail])=>`<article class="stat-card"><p>${label}</p><strong>${value}</strong><small>${detail}</small></article>`).join("");
  const lowProducts=activeProducts.filter(product=>product.stock<=product.lowStock).slice(0,5);
  $("#lowStockList").innerHTML=lowProducts.length?lowProducts.map(product=>`<div class="alert-item"><div><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.sku)}</small></div><span class="badge ${stockStatus(product).className}">${product.stock} left</span></div>`).join(""):'<p class="empty-state">All products are well stocked.</p>';
  const recent=[...sales].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  $("#recentSalesTable").innerHTML=recent.length?recent.map(sale=>`<tr><td><strong>${escapeHtml(sale.invoice)}</strong></td><td>${escapeHtml(saleCustomerName(sale))}</td><td>${sale.items.reduce((sum,item)=>sum+item.quantity,0)}</td><td>${currency(saleTotal(sale))}</td><td>${formatDate(sale.date)}</td></tr>`).join(""):'<tr><td colspan="5" class="empty-state">No sales yet.</td></tr>';
  renderSalesChart();
}

function renderSalesChart(){
  const days=Number($("#chartRange").value);
  const data=[];
  const sales=state.sales.filter(isSaleActive);
  for(let index=days-1;index>=0;index-=1){const key=dateOffset(index);data.push({key,total:sales.filter(sale=>sale.date===key).reduce((sum,sale)=>sum+saleTotal(sale),0)});}
  const max=Math.max(...data.map(item=>item.total),1);
  $("#salesChart").innerHTML=data.map(item=>{const height=Math.max(3,item.total/max*100);const label=new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short"}).format(new Date(`${item.key}T00:00:00`));return `<div class="chart-column" title="${label}: ${currency(item.total)}"><strong>${item.total?currency(item.total):""}</strong><div class="chart-bar" style="height:${height}%"></div><span>${label}</span></div>`;}).join("");
}

function renderCategories(){
  const categories=[...new Set(state.products.filter(product=>product.archived!==true).map(product=>product.category))].sort();
  const current=$("#categoryFilter").value;
  $("#categoryFilter").innerHTML='<option value="">All categories</option>'+categories.map(category=>`<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  $("#categoryFilter").value=categories.includes(current)?current:"";
}

function renderInventory(){
  const query=$("#inventorySearch").value.trim().toLowerCase();
  const category=$("#categoryFilter").value;
  const stockFilter=$("#stockFilter").value;
  const products=state.products.filter(product=>{
    if(product.archived===true)return false;
    const matchesQuery=`${product.name} ${product.sku}`.toLowerCase().includes(query);
    const matchesCategory=!category||product.category===category;
    const matchesStock=!stockFilter||(stockFilter==="low"&&product.stock>0&&product.stock<=product.lowStock)||(stockFilter==="out"&&product.stock<=0);
    return matchesQuery&&matchesCategory&&matchesStock;
  });
  $("#inventoryTable").innerHTML=products.length?products.map(product=>{const status=stockStatus(product);return `<tr><td><strong>${escapeHtml(product.name)}</strong></td><td>${escapeHtml(product.sku)}</td><td>${escapeHtml(product.category)}</td><td>${currency(product.cost)}</td><td>${currency(product.price)}</td><td>${product.stock}</td><td><span class="badge ${status.className}">${status.label}</span></td><td><div class="table-actions"><button data-edit-product="${escapeHtml(product.id)}">Edit</button><button class="delete" data-delete-product="${escapeHtml(product.id)}">Delete</button></div></td></tr>`;}).join(""):'<tr><td colspan="8" class="empty-state">No products found.</td></tr>';
}

function renderSales(){
  const sales=[...state.sales].sort(compareSalesNewestFirst);
  $("#salesTable").innerHTML=sales.length?sales.map(sale=>`<tr><td><strong>${escapeHtml(sale.invoice)}</strong>${isSaleActive(sale)?(saleHasCostPriceSnapshots(sale)?"":' <span class="badge low">Historical cost/profit Not Available</span>'):' <span class="badge out">CANCELLED</span>'}</td><td>${escapeHtml(saleCustomerName(sale))}</td><td>${sale.items.reduce((sum,item)=>sum+item.quantity,0)}</td><td>${currency(saleSubtotal(sale))}</td><td>${currency(sale.discount)}</td><td><strong>${currency(saleTotal(sale))}</strong></td><td>${escapeHtml(sale.payment)}</td><td>${formatDate(sale.date)}</td><td><div class="table-actions"><button data-view-sale-history="${escapeHtml(sale.id)}">Details</button><button data-view-sale="${escapeHtml(sale.id)}">Invoice</button>${isSaleActive(sale)?`<button class="cancel" data-cancel-sale="${escapeHtml(sale.id)}">Cancel</button>`:""}</div></td></tr>`).join(""):'<tr><td colspan="9" class="empty-state">No sales yet.</td></tr>';
}

function renderCustomers(){
  const query=$("#customerSearch").value.trim().toLowerCase();
  const customers=state.customers.filter(customer=>`${customer.name} ${customer.phone} ${customer.email}`.toLowerCase().includes(query));
  $("#customerGrid").innerHTML=customers.length?customers.map(customer=>{
    const customerSales=state.sales.filter(sale=>isSaleActive(sale)&&sale.customerId===customer.id);
    const spent=customerSales.reduce((sum,sale)=>sum+saleTotal(sale),0);
    return `<article class="customer-card"><div class="customer-card-header"><span class="avatar">${escapeHtml(customer.name.charAt(0).toUpperCase())}</span><div><h3>${escapeHtml(customer.name)}</h3><small>${customerSales.length} purchases</small></div></div><p>☎ ${escapeHtml(customer.phone||"-")}</p><p>✉ ${escapeHtml(customer.email||"-")}</p><p>⌖ ${escapeHtml(customer.address||"-")}</p><div class="customer-card-footer"><span>Total spent</span><strong>${currency(spent)}</strong></div><div class="table-actions" style="margin-top:12px"><button data-edit-customer="${escapeHtml(customer.id)}">Edit</button><button class="delete" data-delete-customer="${escapeHtml(customer.id)}">Delete</button></div></article>`;
  }).join(""):'<p class="empty-state">No customers found.</p>';
}

function renderExpenses(){
  const total=state.expenses.reduce((sum,expense)=>sum+expense.amount,0);
  const thisMonth=state.expenses.filter(expense=>expense.date.slice(0,7)===dateOffset(0).slice(0,7)).reduce((sum,expense)=>sum+expense.amount,0);
  const highest=state.expenses.reduce((best,expense)=>expense.amount>(best?.amount||0)?expense:best,null);
  $("#expenseStats").innerHTML=[["Total Expenses",currency(total),`${state.expenses.length} entries`],["This Month",currency(thisMonth),"Current month"],["Highest Expense",currency(highest?.amount),highest?.category||"No expense"]].map(([label,value,detail])=>`<article class="stat-card"><p>${label}</p><strong>${value}</strong><small>${detail}</small></article>`).join("");
  const expenses=[...state.expenses].sort((a,b)=>b.date.localeCompare(a.date));
  $("#expensesTable").innerHTML=expenses.length?expenses.map(expense=>`<tr><td>${formatDate(expense.date)}</td><td>${escapeHtml(expense.category)}</td><td>${escapeHtml(expense.description)}</td><td><strong>${currency(expense.amount)}</strong></td><td><div class="table-actions"><button class="delete" data-delete-expense="${escapeHtml(expense.id)}">Delete</button></div></td></tr>`).join(""):'<tr><td colspan="5" class="empty-state">No expenses yet.</td></tr>';
}

function renderReports(){
  const {totalSales,costOfGoodsSold,totalExpenses,grossProfit,netProfit,missingCostItemCount,missingCostSaleCount,profitIsPartial}=calculateProfitMetrics(state);
  const soldCounts={};
  const sales=state.sales.filter(isSaleActive);
  sales.forEach(sale=>sale.items.forEach(item=>{soldCounts[item.productId]=(soldCounts[item.productId]||0)+item.quantity;}));
  const topProducts=Object.entries(soldCounts).map(([productId,quantity])=>({name:state.products.find(product=>product.id===productId)?.name||"Deleted product",quantity})).sort((a,b)=>b.quantity-a.quantity).slice(0,5);
  const partialDetail=profitIsPartial?`Partial: ${missingCostSaleCount} sale(s) / ${missingCostItemCount} item(s) lack historical cost snapshots; affected invoices are excluded.`:"Saved cost snapshot x quantity sold";
  const grossProfitLabel=profitIsPartial?"Gross Profit (partial)":"Gross Profit";
  const netProfitLabel=profitIsPartial?"Net Profit (partial)":"Net Profit";
  const costOfGoodsSoldLabel=profitIsPartial?"COGS (verified invoices, partial)":"Cost of Goods Sold";
  $("#reportStats").innerHTML=[["Gross Sales",currency(totalSales),`${sales.length} invoices`],[costOfGoodsSoldLabel,currency(costOfGoodsSold),partialDetail],[grossProfitLabel,currency(grossProfit),profitIsPartial?"Only fully snapshotted invoices are included.":grossProfit>=0?"Positive margin":"Loss"],["Expenses",currency(totalExpenses),`${state.expenses.length} entries`],[netProfitLabel,currency(netProfit),profitIsPartial?"Partial profit from fully snapshotted invoices less all recorded expenses.":netProfit>=0?"Profitable":"Loss"],["Average Sale",currency(sales.length?totalSales/sales.length:0),"Per invoice"]].map(([label,value,detail])=>`<article class="stat-card"><p>${label}</p><strong>${value}</strong><small>${detail}</small></article>`).join("");
  $("#comparisonChart").innerHTML=`<div class="comparison-item sales"><strong>${currency(totalSales)}</strong><span>Total Sales</span></div><div class="comparison-item expenses"><strong>${currency(costOfGoodsSold)}</strong><span>${costOfGoodsSoldLabel}</span></div><div class="comparison-item expenses"><strong>${currency(totalExpenses)}</strong><span>Total Expenses</span></div>`;
  $("#topProductsList").innerHTML=topProducts.length?topProducts.map((product,index)=>`<div class="rank-item"><div><strong>#${index+1} ${escapeHtml(product.name)}</strong><small>${product.quantity} units sold</small></div></div>`).join(""):'<p class="empty-state">No sales data available.</p>';
  const itemRows=[...sales].sort(compareSalesNewestFirst).flatMap(sale=>sale.items.map(item=>({sale,item})));
  $("#itemProfitTable").innerHTML=itemRows.length?itemRows.map(({sale,item})=>`<tr><td><strong>${escapeHtml(sale.invoice)}</strong></td><td>${formatDate(sale.date)}</td><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${currency(item.price)}</td><td>${historicalCostDisplay(item)}</td><td><strong>${itemProfitDisplay(item)}</strong></td></tr>`).join(""):'<tr><td colspan="7" class="empty-state">No sales data available.</td></tr>';
}

function openProductModal(productId=""){
  const product=state.products.find(item=>item.id===productId);
  openModal(product?"Edit Product":"Add Product",`<form id="productForm" class="form-grid"><div class="form-field full"><label>Product Name *</label><input name="name" required value="${escapeHtml(product?.name||"")}"></div><div class="form-field"><label>SKU *</label><input name="sku" required value="${escapeHtml(product?.sku||"")}"></div><div class="form-field"><label>Category *</label><input name="category" required value="${escapeHtml(product?.category||"")}"></div><div class="form-field"><label>Cost Price *</label><input name="cost" type="number" min="0" step="0.01" required value="${product?.cost??""}"></div><div class="form-field"><label>Selling Price *</label><input name="price" type="number" min="0" step="0.01" required value="${product?.price??""}"></div><div class="form-field"><label>Current Stock *</label><input name="stock" type="number" min="0" required value="${product?.stock??0}"></div><div class="form-field"><label>Low Stock Alert *</label><input name="lowStock" type="number" min="0" required value="${product?.lowStock??5}"></div><div class="form-actions full"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">${product?"Update":"Add"} Product</button></div></form>`);
  $("#productForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const data={name:values.name.trim(),sku:values.sku.trim().toUpperCase(),category:values.category.trim(),cost:Number(values.cost),price:Number(values.price),stock:Number(values.stock),lowStock:Number(values.lowStock)};
    if(data.price<data.cost){showToast("Selling price cost se kam nahi hona chahiye");return;}
    const saved=await commitState(nextState=>{
      if(product){
        const existing=nextState.products.find(item=>item.id===product.id);
        if(!existing)return false;
        Object.assign(existing,data);
        return true;
      }else nextState.products.push({id:uid("p"),...data});
    });
    if(!saved)return;
    closeModal();render();showToast(product?"Product updated":"Product added");
  });
}

function openCustomerModal(customerId=""){
  const customer=state.customers.find(item=>item.id===customerId);
  openModal(customer?"Edit Customer":"Add Customer",`<form id="customerForm" class="form-grid"><div class="form-field full"><label>Name *</label><input name="name" required value="${escapeHtml(customer?.name||"")}"></div><div class="form-field"><label>Phone *</label><input name="phone" required pattern="[0-9]{10}" maxlength="10" value="${escapeHtml(customer?.phone||"")}"></div><div class="form-field"><label>Email</label><input name="email" type="email" value="${escapeHtml(customer?.email||"")}"></div><div class="form-field full"><label>Address</label><textarea name="address" rows="3">${escapeHtml(customer?.address||"")}</textarea></div><div class="form-actions full"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">${customer?"Update":"Add"} Customer</button></div></form>`);
  $("#customerForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const data={name:values.name.trim(),phone:values.phone.trim(),email:values.email.trim(),address:values.address.trim()};
    const saved=await commitState(nextState=>{
      if(customer){
        const existing=nextState.customers.find(item=>item.id===customer.id);
        if(!existing)return false;
        Object.assign(existing,data);
        return true;
      }else nextState.customers.push({id:uid("c"),...data});
    });
    if(!saved)return;
    closeModal();render();showToast(customer?"Customer updated":"Customer added");
  });
}

function openExpenseModal(){
  openModal("Add Expense",`<form id="expenseForm" class="form-grid"><div class="form-field"><label>Date *</label><input name="date" type="date" required value="${dateOffset(0)}"></div><div class="form-field"><label>Category *</label><select name="category" required><option>Rent</option><option>Utilities</option><option>Transport</option><option>Inventory</option><option>Salary</option><option>Other</option></select></div><div class="form-field full"><label>Description *</label><input name="description" required></div><div class="form-field full"><label>Amount *</label><input name="amount" type="number" min="1" step="0.01" required></div><div class="form-actions full"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">Add Expense</button></div></form>`);
  $("#expenseForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const saved=await commitState(nextState=>{
      nextState.expenses.push({id:uid("e"),date:values.date,category:values.category,description:values.description.trim(),amount:Number(values.amount)});
    });
    if(!saved)return;
    closeModal();render();showToast("Expense added");
  });
}

function openSettingsModal(){
  const settings=state.settings||{shopName:"Rama Shop",mobile:"",address:""};
  openModal("Settings",`
    <form id="settingsForm" class="form-grid">
      <div class="form-field full"><label>Shop Name *</label><input name="shopName" required maxlength="80" value="${escapeHtml(settings.shopName)}"></div>
      <div class="form-field full"><label>Mobile Number *</label><input name="mobile" required pattern="[0-9]{10}" maxlength="10" value="${escapeHtml(settings.mobile)}"></div>
      <div class="form-field full"><label>Address *</label><textarea name="address" rows="3" required>${escapeHtml(settings.address)}</textarea></div>
      <div class="form-actions full"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">Save Settings</button></div>
    </form>
    <div class="settings-section">
      <div><strong>Backup &amp; Restore</strong><p>Download all shop data or merge a backup without replacing existing records.</p></div>
      <div class="form-actions">
        <button type="button" class="secondary-button" id="backupDataButton">Backup Data</button>
        <button type="button" class="secondary-button" id="restoreDataButton">Restore Data</button>
        <input type="file" id="restoreDataInput" accept=".json,application/json" hidden>
      </div>
    </div>
  `);

  $("#settingsForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const saved=await commitState(nextState=>{
      nextState.settings={
        shopName:values.shopName.trim(),
        mobile:values.mobile.trim(),
        address:values.address.trim()
      };
    });
    if(!saved)return;
    refreshShopIdentity();
    closeModal();
    showToast("Settings saved");
  });
  $("#backupDataButton").addEventListener("click",backupData);
  $("#restoreDataButton").addEventListener("click",()=>$("#restoreDataInput").click());
  $("#restoreDataInput").addEventListener("change",event=>restoreData(event.target.files[0]));
}

function openProfileModal(){
  const profile=state.profile||{name:"Shop Owner",email:"",role:"Owner"};
  openModal("Profile",`
    <form id="profileForm" class="form-grid">
      <div class="profile-summary full">
        <span class="avatar profile-avatar">${escapeHtml(profile.name.charAt(0).toUpperCase())}</span>
        <div><strong>${escapeHtml(profile.name)}</strong><small>${escapeHtml(profile.role||"Owner")}</small></div>
      </div>
      <div class="form-field full"><label>Full Name *</label><input name="name" required maxlength="80" value="${escapeHtml(profile.name)}"></div>
      <div class="form-field full"><label>Email</label><input name="email" type="email" value="${escapeHtml(profile.email)}"></div>
      <div class="form-field full"><label>Role *</label><input name="role" required maxlength="50" value="${escapeHtml(profile.role)}"></div>
      <div class="form-actions full"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">Save Profile</button></div>
    </form>
  `);

  $("#profileForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const saved=await commitState(nextState=>{
      nextState.profile={
        name:values.name.trim(),
        email:values.email.trim(),
        role:values.role.trim()
      };
    });
    if(!saved)return;
    closeModal();
    showToast("Profile saved");
  });
}

function backupData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(blob);
  link.download=`rama-shop-backup-${dateOffset(0)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Backup downloaded");
}

function mergeBackupData(current,backup){
  const addCollection=(existing,incoming,prefix)=>{
    const usedIds=new Set(existing.map(record=>String(record.id||"")));
    const idMap=new Map();
    const additions=incoming.map(record=>{
      const oldId=record.id===undefined||record.id===null?"":String(record.id);
      let id=oldId;
      if(!id||usedIds.has(id)){
        do{id=uid(prefix);}while(usedIds.has(id));
      }
      usedIds.add(id);
      if(oldId&&!idMap.has(oldId))idMap.set(oldId,id);
      return{...record,id};
    });
    return{records:[...existing,...additions],idMap,added:additions.length};
  };
  const archivedProductIds=new Set(current.products.filter(product=>product.archived===true&&product.id!==undefined&&product.id!==null).map(product=>String(product.id)));
  const importableProducts=backup.products.filter(product=>{
    const id=product.id===undefined||product.id===null?"":String(product.id);
    return !id||!archivedProductIds.has(id);
  });
  const products=addCollection(current.products,importableProducts,"p");
  archivedProductIds.forEach(id=>products.idMap.set(id,id));
  const customers=addCollection(current.customers,backup.customers,"c");
  const expenses=addCollection(current.expenses,backup.expenses,"e");
  const sales=addCollection(current.sales,backup.sales,"s");
  const usedInvoices=new Set(current.sales.map(sale=>String(sale.invoice||"")));
  let nextInvoiceNumber=Math.max(1000,...current.sales.map(invoiceNumber),...backup.sales.map(invoiceNumber));
  let reassignedInvoices=0;
  const importedSales=sales.records.slice(current.sales.length).map(sale=>{
    let invoice=String(sale.invoice||"");
    if(usedInvoices.has(invoice)){
      do{nextInvoiceNumber+=1;invoice=`INV-${nextInvoiceNumber}`;}while(usedInvoices.has(invoice));
      reassignedInvoices+=1;
    }
    usedInvoices.add(invoice);
    return{
      ...sale,
      invoice,
      customerId:customers.idMap.get(sale.customerId===undefined||sale.customerId===null?"":String(sale.customerId))||sale.customerId,
      items:sale.items.map(item=>({
        ...item,
        productId:products.idMap.get(item.productId===undefined||item.productId===null?"":String(item.productId))||item.productId
      }))
    };
  });
  return{
    data:{
      ...current,
      products:products.records,
      customers:customers.records,
      expenses:expenses.records,
      sales:[...current.sales,...importedSales],
      settings:current.settings||backup.settings,
      profile:current.profile||backup.profile
    },
    added:{products:products.added,customers:customers.added,expenses:expenses.added,sales:importedSales.length},
    reassignedInvoices
  };
}

function validateBackupData(backup){
  const fail=(path,message)=>{throw new Error(`Backup ${path}: ${message}`);};
  const hasOwn=(value,key)=>Object.prototype.hasOwnProperty.call(value,key);
  const isObject=value=>Boolean(value)&&typeof value==="object"&&!Array.isArray(value);
  const requireString=(record,key,path,allowEmpty=false)=>{
    if(!hasOwn(record,key)||typeof record[key]!=="string"||(!allowEmpty&&!record[key].trim())){
      fail(`${path}.${key}`,"must be a string"+(allowEmpty?"":" with a value")+".");
    }
  };
  const requireNullableString=(record,key,path)=>{
    if(!hasOwn(record,key)||(record[key]!==null&&typeof record[key]!=="string")){
      fail(`${path}.${key}`,"must be a string or null.");
    }
  };
  const requireNumber=(record,key,path,min,integer=false)=>{
    const value=record[key];
    if(!hasOwn(record,key)||typeof value!=="number"||!Number.isFinite(value)||value<min||(integer&&!Number.isSafeInteger(value))){
      fail(`${path}.${key}`,`must be a finite ${integer?"integer":"number"} greater than or equal to ${min}.`);
    }
  };
  const requireRecordId=(record,path)=>{
    if(hasOwn(record,"id")&&record.id!==null&&(typeof record.id!=="string"||record.id.length>200)){
      fail(`${path}.id`,"must be a string of at most 200 characters or null.");
    }
  };
  const validDate=value=>{
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const parsed=new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
  };
  const validateJsonValue=(value,path,depth=0)=>{
    if(depth>50)fail(path,"contains data nested too deeply.");
    if(value===null||typeof value==="boolean")return;
    if(typeof value==="string"){
      if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value))fail(path,"contains unsupported control characters.");
      return;
    }
    if(typeof value==="number"){
      if(!Number.isFinite(value))fail(path,"contains a non-finite number.");
      return;
    }
    if(Array.isArray(value)){
      value.forEach((item,index)=>validateJsonValue(item,`${path}[${index}]`,depth+1));
      return;
    }
    if(!isObject(value)||Object.getPrototypeOf(value)!==Object.prototype)fail(path,"contains an unsupported value.");
    Object.entries(value).forEach(([key,item])=>{
      if(key==="__proto__"||key==="prototype"||key==="constructor")fail(`${path}.${key}`,"uses a reserved property name.");
      validateJsonValue(item,`${path}.${key}`,depth+1);
    });
  };
  const requireArray=(key)=>{
    if(!Array.isArray(backup[key]))fail(key,"must be an array.");
  };
  const requireCollectionRecords=(key)=>{
    backup[key].forEach((record,index)=>{
      if(!isObject(record)||Object.getPrototypeOf(record)!==Object.prototype)fail(`${key}[${index}]`,"must be an object.");
      requireRecordId(record,`${key}[${index}]`);
    });
  };

  if(!isObject(backup)||Object.getPrototypeOf(backup)!==Object.prototype)fail("root","must be a JSON object.");
  validateJsonValue(backup,"root");
  ["products","sales","customers","expenses"].forEach(requireArray);
  ["products","sales","customers","expenses"].forEach(requireCollectionRecords);

  backup.products.forEach((product,index)=>{
    const path=`products[${index}]`;
    requireString(product,"name",path);
    requireString(product,"sku",path);
    requireString(product,"category",path);
    requireNumber(product,"cost",path,0);
    requireNumber(product,"price",path,0);
    requireNumber(product,"stock",path,0,true);
    requireNumber(product,"lowStock",path,0,true);
    if(hasOwn(product,"archived")&&typeof product.archived!=="boolean")fail(`${path}.archived`,"must be a boolean when present.");
  });
  backup.customers.forEach((customer,index)=>{
    const path=`customers[${index}]`;
    requireString(customer,"name",path);
    requireString(customer,"phone",path,true);
    requireString(customer,"email",path,true);
    requireString(customer,"address",path,true);
  });
  backup.sales.forEach((sale,index)=>{
    const path=`sales[${index}]`;
    requireString(sale,"invoice",path);
    requireNullableString(sale,"customerId",path);
    if(hasOwn(sale,"customerNameAtSale"))requireString(sale,"customerNameAtSale",path,true);
    requireString(sale,"payment",path);
    if(!hasOwn(sale,"date")||!validDate(sale.date))fail(`${path}.date`,"must be a valid YYYY-MM-DD date.");
    requireNumber(sale,"discount",path,0);
    if(!Array.isArray(sale.items)||sale.items.length===0)fail(`${path}.items`,"must be a non-empty array.");
    let subtotal=0;
    sale.items.forEach((item,itemIndex)=>{
      const itemPath=`${path}.items[${itemIndex}]`;
      if(!isObject(item)||Object.getPrototypeOf(item)!==Object.prototype)fail(itemPath,"must be an object.");
      requireString(item,"productId",itemPath);
      requireString(item,"name",itemPath);
      requireNumber(item,"quantity",itemPath,1,true);
      requireNumber(item,"price",itemPath,0);
      if(hasOwn(item,"costPriceAtSale"))requireNumber(item,"costPriceAtSale",itemPath,0);
      subtotal+=item.quantity*item.price;
      if(!Number.isFinite(subtotal))fail(`${path}.items`,"subtotal is too large.");
    });
    if(sale.discount>subtotal)fail(`${path}.discount`,"cannot exceed the sale subtotal.");
    if(hasOwn(sale,"status")&&sale.status!=="CANCELLED")fail(`${path}.status`,"must be CANCELLED when present.");
    ["createdAt","created_at"].forEach(key=>{
      if(hasOwn(sale,key)&&(typeof sale[key]!=="string"||!Number.isFinite(Date.parse(sale[key])))){
        fail(`${path}.${key}`,"must be a valid timestamp string.");
      }
    });
  });
  backup.expenses.forEach((expense,index)=>{
    const path=`expenses[${index}]`;
    requireString(expense,"category",path);
    requireString(expense,"description",path);
    requireNumber(expense,"amount",path,0);
    if(expense.amount===0)fail(`${path}.amount`,"must be greater than zero.");
    if(!hasOwn(expense,"date")||!validDate(expense.date))fail(`${path}.date`,"must be a valid YYYY-MM-DD date.");
  });
  if(hasOwn(backup,"settings")){
    const settings=backup.settings;
    if(!isObject(settings)||Object.getPrototypeOf(settings)!==Object.prototype)fail("settings","must be an object when present.");
    requireString(settings,"shopName","settings");
    requireString(settings,"mobile","settings",true);
    requireString(settings,"address","settings",true);
  }
  if(hasOwn(backup,"profile")){
    const profile=backup.profile;
    if(!isObject(profile)||Object.getPrototypeOf(profile)!==Object.prototype)fail("profile","must be an object when present.");
    requireString(profile,"name","profile");
    requireString(profile,"email","profile",true);
    requireString(profile,"role","profile");
  }
}

function restoreData(file){
  if(!file)return;
  const reader=new FileReader();
  reader.addEventListener("load",async()=>{
    let restored;
    try{
      restored=JSON.parse(String(reader.result));
      validateBackupData(restored);
    }catch(error){
      console.error("Could not restore backup:",error);
      const reason=error instanceof SyntaxError?"the file does not contain valid JSON.":error.message;
      showToast(`Backup rejected: ${reason} Existing saved data was not changed.`,8000);
      return;
    }
    let merged;
    const saved=await commitState(nextState=>{
      merged=mergeBackupData(nextState,restored);
      Object.assign(nextState,merged.data);
    });
    if(!saved)return;
    closeModal();
    render();
    const {products,customers,sales,expenses}=merged.added;
    const invoiceNote=merged.reassignedInvoices?` ${merged.reassignedInvoices} duplicate invoice number(s) were changed.`:"";
    showToast(`Backup merged: ${products} products, ${customers} customers, ${sales} sales, ${expenses} expenses added. Existing settings and records were kept.${invoiceNote}`,7000);
  });
  reader.addEventListener("error",()=>{
    console.error("Could not read selected backup file:",reader.error);
    showToast("Could not read backup file. Existing saved data was not changed.",8000);
  });
  reader.readAsText(file);
}

function openSaleModal(){
  if(!refreshStateFromStorage())return;
  if(!state.products.some(product=>product.archived!==true&&product.stock>0)){showToast("Sale ke liye available stock add karein");return;}
  const customerOptions=state.customers.map(customer=>`<option value="${escapeHtml(customer.id)}">${escapeHtml(customer.name)}</option>`).join("");
  openModal("Create New Sale",`<form id="saleForm"><div class="form-grid"><div class="form-field"><label>Customer</label><select name="customerId"><option value="">Walk-in Customer</option>${customerOptions}</select></div><div class="form-field"><label>Payment Method *</label><select name="payment" required><option>Cash</option><option>UPI</option><option>Card</option><option>Credit</option></select></div><div class="form-field full"><label>Sale Date *</label><input name="date" type="date" required value="${dateOffset(0)}"></div><div class="form-field full"><label>Search Products</label><input id="saleProductSearch" type="search" placeholder="Search by product name or SKU"></div></div><div class="sale-lines" id="saleLines"></div><button type="button" class="secondary-button" id="addSaleLine">+ Add Item</button><div class="form-grid" style="margin-top:14px"><div class="form-field"><label>Discount (₹)</label><input id="saleDiscount" name="discount" type="number" min="0" value="0"></div></div><div class="sale-summary"><div><span>Subtotal</span><strong id="saleSubtotal">₹0</strong></div><div><span>Total</span><strong id="saleTotal">₹0</strong></div></div><div class="form-actions"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button class="primary-button" type="submit">Complete Sale</button></div></form>`);
  const updateSummary=()=>{let subtotal=0;$$("#saleLines .sale-line").forEach(line=>{const product=state.products.find(item=>item.id===line.querySelector(".sale-product").value);const quantity=Number(line.querySelector(".sale-quantity").value||0);if(product)subtotal+=product.price*quantity;});const discount=Number($("#saleDiscount").value||0);$("#saleSubtotal").textContent=currency(subtotal);$("#saleTotal").textContent=currency(Math.max(0,subtotal-discount));};
  const updateProductOptions=()=>{
    const query=$("#saleProductSearch").value.trim().toLowerCase();
    const lines=$$("#saleLines .sale-line");
    const selectedIds=new Set(lines.map(line=>line.querySelector(".sale-product").value).filter(Boolean));
    const products=state.products.filter(product=>product.archived!==true&&Number(product.stock)>0&&(selectedIds.has(product.id)||`${product.name} ${product.sku}`.toLowerCase().includes(query)));
    const options=products.length?products.map(product=>`<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} - ${currency(product.price)} (${product.stock} left)</option>`).join(""):'<option value="" disabled>No matching in-stock products</option>';
    lines.forEach(line=>{
      const select=line.querySelector(".sale-product");
      const selected=select.value;
      select.innerHTML=`<option value="">Select product</option>${options}`;
      if(products.some(product=>product.id===selected))select.value=selected;
    });
  };
  const addLine=()=>{const line=document.createElement("div");line.className="sale-line";line.innerHTML='<select class="sale-product" required><option value="">Select product</option></select><input class="sale-quantity" type="number" min="1" value="1" required aria-label="Quantity"><button type="button" class="remove-sale-line" aria-label="Remove item" title="Remove item"><span aria-hidden="true">&#128465;</span> Remove</button>';$("#saleLines").append(line);updateProductOptions();updateSummary();};
  addLine();
  $("#addSaleLine").addEventListener("click",addLine);
  $("#saleProductSearch").addEventListener("input",updateProductOptions);
  $("#saleLines").addEventListener("change",updateSummary);
  $("#saleLines").addEventListener("input",updateSummary);
  $("#saleDiscount").addEventListener("input",updateSummary);
  $("#saleLines").addEventListener("click",event=>{
    if(!event.target.closest(".remove-sale-line"))return;
    event.target.closest(".sale-line").remove();
    updateProductOptions();
    updateSummary();
  });
  $("#saleForm").addEventListener("submit",async event=>{
    event.preventDefault();
    if(!$("#saleLines").children.length){showToast("Sale mein kam se kam ek product chunein");return;}
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const quantitiesByProduct=new Map();
    const cartItems=[];
    for(const line of $$("#saleLines .sale-line")){
      const productId=line.querySelector(".sale-product").value;
      const quantity=Number(line.querySelector(".sale-quantity").value);
      const product=state.products.find(item=>item.id===productId);
      if(!product||!Number.isSafeInteger(quantity)||quantity<1){showToast("Har item ke liye valid product aur quantity chunein");return;}
      const combinedQuantity=(quantitiesByProduct.get(productId)||0)+quantity;
      if(!Number.isSafeInteger(combinedQuantity)){showToast("The combined quantity is too large. No changes were saved.");return;}
      quantitiesByProduct.set(productId,combinedQuantity);
      cartItems.push({productId,quantity});
    }
    for(const [productId,quantity] of quantitiesByProduct){
      const product=state.products.find(item=>item.id===productId);
      if(!product){showToast("This record is no longer available. Saved data was not changed.",8000);return;}
      if(quantity>product.stock){showToast(`${product.name} mein combined quantity ke liye sirf ${product.stock} stock hai`);return;}
    }
    const items=cartItems.map(item=>{
      const product=state.products.find(product=>product.id===item.productId);
      return{...item,name:product.name,price:product.price};
    });
    const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
    const discount=Number(values.discount);
    if(discount>subtotal){showToast("Discount subtotal se zyada nahi ho sakta");return;}
    let saleValidationError="";
    const saved=await commitState(nextState=>{
      const quantitiesByProduct=new Map();
      for(const item of items){
        if(!Number.isSafeInteger(item.quantity)||item.quantity<1){
          saleValidationError="Product availability changed while creating this sale. Refresh the page and reopen Billing before trying again.";
          return false;
        }
        const combinedQuantity=(quantitiesByProduct.get(item.productId)||0)+item.quantity;
        if(!Number.isSafeInteger(combinedQuantity)){
          saleValidationError="Product availability changed while creating this sale. Refresh the page and reopen Billing before trying again.";
          return false;
        }
        quantitiesByProduct.set(item.productId,combinedQuantity);
      }

      const productsById=new Map();
      for(const [productId,quantity] of quantitiesByProduct){
        const product=nextState.products.find(item=>item.id===productId);
        if(!product||product.archived===true||!Number.isSafeInteger(product.stock)||product.stock<0||quantity>product.stock||typeof product.cost!=="number"||!Number.isFinite(product.cost)||product.cost<0){
          saleValidationError="Product availability changed while creating this sale. Refresh the page and reopen Billing before trying again.";
          return false;
        }
        productsById.set(productId,product);
      }

      const saleItems=[];
      for(const item of items){
        const product=productsById.get(item.productId);
        saleItems.push({...item,costPriceAtSale:product.cost});
      }
      quantitiesByProduct.forEach((quantity,productId)=>{
        productsById.get(productId).stock-=quantity;
      });
      const nextNumber=Math.max(1000,...nextState.sales.map(sale=>Number(sale.invoice.replace(/\D/g,""))||1000))+1;
      const customerNameAtSale=nextState.customers.find(customer=>customer.id===values.customerId)?.name||"Walk-in Customer";
      nextState.sales.push({id:uid("s"),invoice:`INV-${nextNumber}`,customerId:values.customerId,customerNameAtSale,items:saleItems,discount,payment:values.payment,date:values.date,createdAt:new Date().toISOString()});
    });
    if(!saved){
      if(saleValidationError)showToast(saleValidationError,8000);
      return;
    }
    closeModal();render();showToast("Sale completed");
  });
}

function openInvoiceModal(saleId){
  const sale=state.sales.find(item=>item.id===saleId);
  if(!sale)return;
  const cancelled=!isSaleActive(sale);
  openModal(`Invoice ${sale.invoice}`,`<div class="invoice">${cancelled?'<p><span class="badge out">CANCELLED</span></p>':""}<div class="invoice-head"><div><h3>Rama Shop Manager</h3><span class="invoice-meta">Retail Invoice</span></div><div class="invoice-meta">${formatDate(sale.date)}<br>${escapeHtml(sale.payment)}</div></div><p><strong>Customer:</strong> ${escapeHtml(saleCustomerName(sale))}</p><div class="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>${sale.items.map(item=>`<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${currency(item.price)}</td><td>${currency(item.price*item.quantity)}</td></tr>`).join("")}</tbody></table></div><p>Subtotal: ${currency(saleSubtotal(sale))}<br>Discount: ${currency(sale.discount)}</p><div class="invoice-total"><strong>Total: ${currency(saleTotal(sale))}</strong></div><div class="form-actions"><button type="button" class="secondary-button" data-close-modal>Close</button>${cancelled?"":`<button type="button" class="danger-button" data-cancel-sale="${escapeHtml(sale.id)}">Cancel Sale</button>`}<button type="button" class="primary-button" id="printInvoice">Print</button></div></div>`);
  $("#printInvoice").addEventListener("click",()=>window.print());
}

function openSalesHistoryModal(saleId){
  const sale=state.sales.find(item=>item.id===saleId);
  if(!sale)return;
  const cancelled=!isSaleActive(sale);
  const itemRows=sale.items.map(item=>{
    const profit=itemProfit(item);
    return `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${currency(item.price)}</td><td>${historicalCostDisplay(item)}</td><td>${profit===null?"Not Available":currency(profit)}</td></tr>`;
  }).join("");
  openModal(`Sales History - ${sale.invoice}`,`<div>${cancelled?'<p><span class="badge out">CANCELLED</span></p>':""}<p class="invoice-meta">${formatDate(sale.date)} - ${escapeHtml(saleCustomerName(sale))}</p><div class="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Sale Price</th><th>Cost at Sale</th><th>Profit</th></tr></thead><tbody>${itemRows}</tbody></table></div><p><small>Cost and profit use the saved cost snapshot for each sale item. Missing snapshots are never replaced with the current product cost.</small></p><div class="form-actions"><button type="button" class="secondary-button" data-close-modal>Close</button><button type="button" class="primary-button" data-view-sale="${escapeHtml(sale.id)}">View Invoice</button></div></div>`);
}

function confirmCancelSale(saleId){
  const sale=state.sales.find(item=>item.id===saleId);
  if(!sale){showToast("This invoice is no longer available. Inventory was not changed.",8000);return;}
  if(!isSaleActive(sale)){showToast("This sale is already cancelled. Inventory was not changed.",8000);return;}
  openModal("Confirm Sale Cancellation",`<p>Cancel invoice <strong>${escapeHtml(sale.invoice)}</strong>?</p><p>The original invoice will be retained and marked CANCELLED. Its sold quantities will be restored to inventory. This action cannot be undone.</p><div class="form-actions"><button type="button" class="secondary-button" data-close-modal>Keep Sale</button><button type="button" class="danger-button" id="confirmCancelSaleButton">Cancel Sale</button></div>`);
  $("#confirmCancelSaleButton").addEventListener("click",async()=>{
    const latestSale=state.sales.find(item=>item.id===saleId);
    if(!latestSale){
      closeModal();
      showToast("This invoice is no longer available. Inventory was not changed.",8000);
      return;
    }
    if(!isSaleActive(latestSale)){
      closeModal();
      render();
      showToast("This sale is already cancelled. Inventory was not changed.",8000);
      return;
    }
    let cancellationError="";
    const saved=await commitState(nextState=>{
      cancellationError=cancelSaleInState(nextState,saleId);
      return !cancellationError;
    });
    if(!saved){
      if(cancellationError)showToast(cancellationError,8000);
      return;
    }
    closeModal();
    render();
    showToast(`Invoice ${latestSale.invoice} cancelled. Inventory restored.`);
  });
}

function confirmDelete(message,callback){
  openModal("Confirm Delete",`<p>${escapeHtml(message)}</p><div class="form-actions"><button type="button" class="secondary-button" data-close-modal>Cancel</button><button type="button" class="danger-button" id="confirmDeleteButton">Delete</button></div>`);
  $("#confirmDeleteButton").addEventListener("click",async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    const saved=await callback();
    if(saved===false){button.disabled=false;return;}
    closeModal();
    render();
  });
}

function csvCell(value){
  if(typeof value==="number"&&Number.isFinite(value))return `"${String(value)}"`;
  const text=String(value);
  const formulaPrefix=/^[\s\u0000-\u001F\u007F-\u009F]*[=+\-@]/.test(text);
  const leadingTabOrCarriageReturn=/^[\t\r]/.test(text);
  const safeText=formulaPrefix||leadingTabOrCarriageReturn?`'${text}`:text;
  return `"${safeText.replaceAll('"','""')}"`;
}

function exportCsv(){
  const rows=[["Invoice","Customer","Item","Quantity","Sale Price","Cost at Sale","Profit","Subtotal","Discount","Total","Payment","Date"]];
  state.sales.filter(isSaleActive).forEach(sale=>{
    sale.items.forEach(item=>{
      const profit=itemProfit(item);
      rows.push([
        sale.invoice,
        saleCustomerName(sale),
        item.name,
        item.quantity,
        item.price,
        hasCostPriceSnapshot(item)?item.costPriceAtSale:"Not Available",
        profit===null?"Not Available":profit,
        saleSubtotal(sale),
        sale.discount,
        saleTotal(sale),
        sale.payment,
        sale.date
      ]);
    });
  });
  const csv=rows.map(row=>row.map(csvCell).join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(blob);link.download=`rama-shop-sales-${dateOffset(0)}.csv`;link.click();URL.revokeObjectURL(link.href);
  showToast("CSV exported");
}

function bindEvents(){
  $$(".nav-item").forEach(item=>item.addEventListener("click",()=>navigate(item.dataset.page)));
  $$("[data-go-to]").forEach(item=>item.addEventListener("click",()=>navigate(item.dataset.goTo,item.dataset.action)));
  $("#menuButton").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
  $("#closeModalButton").addEventListener("click",closeModal);
  $("#modalBackdrop").addEventListener("click",event=>{if(event.target===$("#modalBackdrop"))closeModal();});
  $("#modalContent").addEventListener("click",event=>{if(event.target.closest("[data-close-modal]"))closeModal();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closeModal();});
  $("#quickSaleButton").addEventListener("click",openSaleModal);
  $("#addProductButton").addEventListener("click",()=>openProductModal());
  $("#newSaleButton").addEventListener("click",openSaleModal);
  $("#addCustomerButton").addEventListener("click",()=>openCustomerModal());
  $("#addExpenseButton").addEventListener("click",openExpenseModal);
  $("#exportButton").addEventListener("click",exportCsv);
  $("#settingsButton").addEventListener("click",openSettingsModal);
  $("#profileButton").addEventListener("click",openProfileModal);
  $("#chartRange").addEventListener("change",renderSalesChart);
  $("#inventorySearch").addEventListener("input",renderInventory);
  $("#categoryFilter").addEventListener("change",renderInventory);
  $("#stockFilter").addEventListener("change",renderInventory);
  $("#customerSearch").addEventListener("input",renderCustomers);
  $("#globalSearch").addEventListener("input",event=>{
    if($("#sales-page").classList.contains("active")){
      if(!$("#saleForm"))openSaleModal();
      const productSearch=$("#saleProductSearch");
      if(productSearch){
        productSearch.value=event.target.value;
        productSearch.dispatchEvent(new Event("input",{bubbles:true}));
      }
      return;
    }
    $("#inventorySearch").value=event.target.value;
    navigate("inventory");
  });
  document.addEventListener("click",event=>{
    const editProduct=event.target.closest("[data-edit-product]");
    const deleteProduct=event.target.closest("[data-delete-product]");
    const editCustomer=event.target.closest("[data-edit-customer]");
    const deleteCustomer=event.target.closest("[data-delete-customer]");
    const deleteExpense=event.target.closest("[data-delete-expense]");
    const viewSaleHistory=event.target.closest("[data-view-sale-history]");
    const viewSale=event.target.closest("[data-view-sale]");
    const cancelSale=event.target.closest("[data-cancel-sale]");
    if(editProduct)openProductModal(editProduct.dataset.editProduct);
    if(deleteProduct){
      const product=state.products.find(item=>item.id===deleteProduct.dataset.deleteProduct);
      if(product)confirmDelete(`"${product.name}" archive hoga. Ye active inventory aur new sales se hide hoga, lekin historical invoices aur cancellation ke liye retained rahega.`,async()=>{
        const saved=await commitState(nextState=>{
          const current=nextState.products.find(item=>item.id===product.id);
          if(!current||current.archived===true)return false;
          current.archived=true;
          return true;
        });
        if(saved)showToast("Product archived. Historical records were retained.");
        return saved;
      });
    }
    if(editCustomer)openCustomerModal(editCustomer.dataset.editCustomer);
    if(deleteCustomer){const customer=state.customers.find(item=>item.id===deleteCustomer.dataset.deleteCustomer);confirmDelete(`"${customer.name}" delete karna hai?`,async()=>{const saved=await commitState(nextState=>{const current=nextState.customers.find(item=>item.id===customer.id);if(!current)return false;nextState.sales.forEach(sale=>{if(sale.customerId===current.id&&!(typeof sale.customerNameAtSale==="string"&&sale.customerNameAtSale.trim()))sale.customerNameAtSale=current.name;});nextState.customers=nextState.customers.filter(item=>item.id!==current.id);});if(saved)showToast("Customer deleted");return saved;});}
    if(deleteExpense){const expense=state.expenses.find(item=>item.id===deleteExpense.dataset.deleteExpense);confirmDelete("Ye expense delete karna hai?",async()=>{const saved=await commitState(nextState=>{nextState.expenses=nextState.expenses.filter(item=>item.id!==expense.id);});if(saved)showToast("Expense deleted");return saved;});}
    if(viewSaleHistory)openSalesHistoryModal(viewSaleHistory.dataset.viewSaleHistory);
    if(viewSale)openInvoiceModal(viewSale.dataset.viewSale);
    if(cancelSale)confirmCancelSale(cancelSale.dataset.cancelSale);
  });
  $("#resetDataButton").addEventListener("click",()=>confirmDelete("Saara data reset karke demo data restore karna hai?",async()=>{const saved=await commitState(nextState=>{Object.keys(nextState).forEach(key=>delete nextState[key]);Object.assign(nextState,structuredClone(demoData));});if(saved)showToast("Demo data restored");return saved;}));
  window.addEventListener("storage",event=>{
    if(event.key!==STORAGE_KEY&&event.key!==null)return;
    let currentSnapshot;
    try{
      currentSnapshot=localStorage.getItem(STORAGE_KEY);
    }catch(error){
      console.error("Could not read shop data after another tab changed storage:",error);
      storageBlocked=true;
      closeModal();
      showToast("Could not safely read data changed in another tab. Saving is blocked until storage is available.",8000);
      return;
    }
    if(currentSnapshot===null){
      if(storageHadData||event.oldValue!==null||event.newValue!==null||event.key===null){
        storageBlocked=true;
        closeModal();
        showToast("Saved shop data was removed in another tab. Saving is blocked; restore it from a backup before continuing.",8000);
      }
      return;
    }
    if(currentSnapshot!==storageSnapshot)refreshFromStorageSnapshot(currentSnapshot);
  });
}

function initialize(){
  if(!state){
    window.alert("Saved shop data could not be loaded. No demo data was substituted and no saved records were changed. Check browser storage or restore from a backup before reopening the app.");
    return;
  }
  $("#todayLabel").textContent=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  bindEvents();
  refreshShopIdentity();
  render();
}

initialize();
