// 1. Verificar sesión de usuario
const sesion = JSON.parse(sessionStorage.getItem("sesionRecetas") || "null");
if (!sesion || sesion.rol !== "user") {
  window.location.href = "login.html";
}

document.getElementById("infoUsuario").textContent = `Hola, ${sesion.nombre}`;
document.getElementById("cerrarSesion").addEventListener("click", () => {
  sessionStorage.removeItem("sesionRecetas");
  window.location.href = "login.html";
});

// 2. Almacenamiento compartido con Admin y reseñas
const STORAGE_RECETAS = "recetasGestionadas";
const STORAGE_RESENAS = "resenasRecetas";

function obtenerRecetasAdmin() {
  return JSON.parse(localStorage.getItem(STORAGE_RECETAS) || "[]");
}

function obtenerResenas() {
  return JSON.parse(localStorage.getItem(STORAGE_RESENAS) || "{}");
}

function guardarResenas(data) {
  localStorage.setItem(STORAGE_RESENAS, JSON.stringify(data));
}

// 3. Elementos del DOM
const busquedaInput = document.getElementById("busquedaInput");
const origenSelect = document.getElementById("origenSelect");
const btnBuscar = document.getElementById("btnBuscar");
const gridRecetas = document.getElementById("gridRecetas");
const modalElement = document.getElementById("modalReceta");
const modalBootstrap = new bootstrap.Modal(modalElement);
const modalTitulo = document.getElementById("modalTitulo");
const modalCuerpo = document.getElementById("modalCuerpo");

let catalogoActual = [];

// Normalizar receta de TheMealDB al formato unificado
function normalizarMealApi(meal) {
  const ingredientes = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const med = meal[`strMeasure${i}`];
    if (ing && ing.trim()) {
      ingredientes.push({
        nombre: ing.trim(),
        medida: (med || "Al gusto").trim(),
        precio: null
      });
    }
  }

  return {
    id: meal.idMeal,
    nombre: meal.strMeal,
    categoria: meal.strCategory || "General",
    porciones: 4,
    imagen: meal.strMealThumb,
    instrucciones: meal.strInstructions,
    ingredientes,
    origen: "TheMealDB"
  };
}

// Calcular promedio de calificación
function calcularPromedio(idReceta) {
  const resenas = obtenerResenas()[idReceta] || [];
  if (resenas.length === 0) return "Sin calificaciones";
  const suma = resenas.reduce((acc, r) => acc + Number(r.estrellas), 0);
  return `${(suma / resenas.length).toFixed(1)} / 5 (${resenas.length})`;
}

// Consultar recetas según filtro
async function cargarRecetas() {
  const texto = busquedaInput.value.trim().toLowerCase();
  const origen = origenSelect.value;

  gridRecetas.innerHTML = `<p class="text-muted">Cargando recetas...</p>`;

  const locales = obtenerRecetasAdmin().map((r) => ({ ...r, origen: "Admin" }));
  let deApi = [];

  if (origen === "todas" || origen === "api") {
    try {
      const query = texto || "Chicken";
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.meals) {
        deApi = data.meals
          .filter((m) => !locales.some((loc) => loc.id === m.idMeal))
          .map(normalizarMealApi);
      }
    } catch (error) {
      console.error("Error consultando TheMealDB:", error);
    }
  }

  let combinadas = [];
  if (origen === "admin") combinadas = locales;
  else if (origen === "api") combinadas = deApi;
  else combinadas = [...locales, ...deApi];

  if (texto) {
    combinadas = combinadas.filter((r) => r.nombre.toLowerCase().includes(texto));
  }

  catalogoActual = combinadas;
  renderizarCatalogo(combinadas);
}

function renderizarCatalogo(lista) {
  if (lista.length === 0) {
    gridRecetas.innerHTML = `<p class="text-muted">No se encontraron recetas.</p>`;
    return;
  }

  gridRecetas.innerHTML = lista
    .map(
      (receta) => `
      <div class="col-12 col-sm-6 col-md-4 col-lg-3">
        <div class="card h-100 shadow-sm">
          <img src="${receta.imagen}" class="card-img-top" alt="${receta.nombre}" style="height: 180px; object-fit: cover;">
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <span class="badge bg-info text-dark">${receta.categoria}</span>
              <span class="badge ${receta.origen === "Admin" ? "bg-primary" : "bg-secondary"}">${receta.origen}</span>
            </div>
            <h6 class="card-title mt-1">${receta.nombre}</h6>
            <p class="small text-muted mb-1">Rinde: ${receta.porciones} porciones</p>
            <p class="small text-warning fw-bold mb-3">★ ${calcularPromedio(receta.id)}</p>
            <button class="btn btn-outline-primary btn-sm mt-auto w-100" onclick="abrirDetalle('${receta.id}')">
              Ver receta y opinar
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

// Abrir modal con detalle, calificación y comentarios multimedia
window.abrirDetalle = function (idReceta) {
  const receta = catalogoActual.find((r) => r.id === idReceta);
  if (!receta) return;

  modalTitulo.textContent = `${receta.nombre} (${receta.porciones} porciones)`;

  const tienePrecios = receta.ingredientes.some((i) => i.precio !== null);
  const costoTotal = receta.ingredientes.reduce((acc, i) => acc + Number(i.precio || 0), 0);

  const listaIngHtml = receta.ingredientes
    .map(
      (i) => `
      <li class="list-group-item d-flex justify-content-between">
        <span>${i.nombre} - <small class="text-muted">${i.medida}</small></span>
        ${i.precio !== null ? `<span class="fw-bold">$${Number(i.precio).toFixed(2)}</span>` : ""}
      </li>
    `
    )
    .join("");

  modalCuerpo.innerHTML = `
    <div class="row mb-3">
      <div class="col-md-5">
        <img src="${receta.imagen}" class="img-fluid rounded mb-2" alt="${receta.nombre}">
        <p class="small mb-1"><strong>Categoría:</strong> ${receta.categoria}</p>
        <p class="small mb-1"><strong>Rendimiento:</strong> ${receta.porciones} porciones</p>
        ${tienePrecios ? `<p class="small text-success fw-bold">Costo estimado: $${costoTotal.toFixed(2)} ($${(costoTotal / receta.porciones).toFixed(2)} / porción)</p>` : ""}
      </div>
      <div class="col-md-7">
        <h6>Ingredientes</h6>
        <ul class="list-group list-group-flush mb-3">${listaIngHtml}</ul>
      </div>
    </div>

    <h6>Preparación</h6>
    <p class="small" style="white-space: pre-line;">${receta.instrucciones}</p>
    <hr>

    <h6>Calificar y comentar con multimedia</h6>
    <form id="formResena" class="bg-light p-3 rounded border mb-3">
      <div class="row g-2 mb-2">
        <div class="col-md-4">
          <label class="form-label small">Calificación</label>
          <select id="estrellasInput" class="form-select form-select-sm" required>
            <option value="5">5 - Excelente</option>
            <option value="4">4 - Muy buena</option>
            <option value="3">3 - Buena</option>
            <option value="2">2 - Regular</option>
            <option value="1">1 - Mala</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label small">Archivo multimedia (imagen o video corto, opcional)</label>
          <input type="file" id="archivoMedia" class="form-control form-control-sm" accept="image/*,video/*">
        </div>
      </div>

      <div class="mb-2">
        <label class="form-label small">O pega una URL de imagen/video (opcional)</label>
        <input type="url" id="urlMedia" class="form-control form-control-sm" placeholder="https://...">
      </div>

      <div class="mb-2">
        <label class="form-label small">Comentario</label>
        <textarea id="comentarioInput" class="form-control form-control-sm" rows="2" placeholder="¿Qué tal te quedó la receta?" required></textarea>
      </div>

      <button type="submit" class="btn btn-success btn-sm">Publicar opinión</button>
    </form>

    <h6>Opiniones de usuarios</h6>
    <div id="listaComentarios"></div>
  `;

  renderizarComentarios(idReceta);

  document.getElementById("formResena").addEventListener("submit", async (e) => {
    e.preventDefault();

    const estrellas = parseInt(document.getElementById("estrellasInput").value, 10);
    const comentario = document.getElementById("comentarioInput").value.trim();
    const urlMedia = document.getElementById("urlMedia").value.trim();
    const archivoInput = document.getElementById("archivoMedia");

    let mediaData = urlMedia;
    let tipoMedia = urlMedia ? detectarTipoMedia(urlMedia) : "";

    if (archivoInput.files && archivoInput.files[0]) {
      const file = archivoInput.files[0];
      mediaData = await leerArchivoComoDataURL(file);
      tipoMedia = file.type.startsWith("video/") ? "video" : "imagen";
    }

    const todasResenas = obtenerResenas();
    if (!todasResenas[idReceta]) todasResenas[idReceta] = [];

    todasResenas[idReceta].unshift({
      autor: sesion.nombre,
      estrellas,
      comentario,
      mediaData,
      tipoMedia,
      fecha: new Date().toLocaleDateString()
    });

    guardarResenas(todasResenas);
    renderizarComentarios(idReceta);
    renderizarCatalogo(catalogoActual);
    e.target.reset();
  });

  modalBootstrap.show();
};

function leerArchivoComoDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function detectarTipoMedia(url) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url) ? "video" : "imagen";
}

function renderizarComentarios(idReceta) {
  const contenedor = document.getElementById("listaComentarios");
  const lista = obtenerResenas()[idReceta] || [];

  if (lista.length === 0) {
    contenedor.innerHTML = `<p class="text-muted small">Sé el primero en comentar esta receta.</p>`;
    return;
  }

  contenedor.innerHTML = lista
    .map((item) => {
      let mediaHtml = "";
      if (item.mediaData) {
        mediaHtml =
          item.tipoMedia === "video"
            ? `<video src="${item.mediaData}" controls class="img-fluid rounded mt-2" style="max-height: 220px;"></video>`
            : `<img src="${item.mediaData}" alt="Adjunto" class="img-fluid rounded mt-2" style="max-height: 220px;">`;
      }

      return `
        <div class="border rounded p-2 mb-2 bg-white">
          <div class="d-flex justify-content-between small">
            <strong>${item.autor}</strong>
            <span class="text-warning">★ ${item.estrellas}/5 · <span class="text-muted">${item.fecha}</span></span>
          </div>
          <p class="small mb-1 mt-1">${item.comentario}</p>
          ${mediaHtml}
        </div>
      `;
    })
    .join("");
}

btnBuscar.addEventListener("click", cargarRecetas);
cargarRecetas();