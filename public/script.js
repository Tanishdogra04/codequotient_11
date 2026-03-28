let start = 5;
let cache = {};

function loadMore() {
  fetch(`/products?start=${start}`)
    .then(res => res.json())
    .then(data => {
      const container = document.getElementById("products");

      data.forEach(p => {
        cache[p.id] = p;

        container.innerHTML += `
          <div>
            <img src="${p.image}" width="150">
            <h3>${p.name}</h3>
            <button onclick="viewDetails(${p.id})">View Details</button>
          </div>
        `;
      });

      start += 5;
    });
}

function viewDetails(id) {
  if (cache[id]) show(cache[id]);
  else {
    fetch(`/product/${id}`)
      .then(res => res.json())
      .then(p => {
        cache[id] = p;
        show(p);
      });
  }
}

function show(p) {
  document.getElementById("title").innerText = p.name;
  document.getElementById("desc").innerText = p.description;
  document.getElementById("modal").style.display = "block";
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
}