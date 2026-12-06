// 1. Verificar sesión de administrador
const sesion = JSON.parse(sessionStorage.getItem("sesionRecetas") || "null");
if (!sesion || sesion.rol !== "admin") {
  window.location.href = "login.html";
}

document.getElementById("infoUsuario").textContent = `Hola, ${sesion.nombre}`;
document.getElementById("cerrarSesion").addEventListener("click", () => {
  sessionStorage.removeItem("sesionRecetas");
  window.location.href = "login.html";
});

// 2. Manejo de datos en localStorage
const STORAGE_RECETAS = "recetasGestionadas";

function obtenerRecetas() {
  return JSON.parse(localStorage.getItem(STORAGE_RECETAS) || "[]");
}

function guardarRecetas(lista) {
  localStorage.setItem(STORAGE_RECETAS, JSON.stringify(lista));
}

// 3. Elementos del DOM
const formReceta = document.getElementById("formReceta");
const tituloForm = document.getElementById("tituloForm");
const recetaIdInput = document.getElementById("recetaId");
const nombreInput = document.getElementById("nombre");
const categoriaInput = document.getElementById("categoria");
const porcionesInput = document.getElementById("porciones");
const imagenInput = document.getElementById("imagen");
const instruccionesInput = document.getElementById("instrucciones");
const contenedorIngredientes = document.getElementById("contenedorIngredientes");
const btnAgregarIngrediente = document.getElementById("btnAgregarIngrediente");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
const listaRecetasAdmin = document.getElementById("listaRecetasAdmin");
const contadorRecetas = document.getElementById("contadorRecetas");

// Agregar fila dinámica de ingrediente (nombre, medida, precio)
function agregarFilaIngrediente(nombre = "", medida = "", precio = 0) {
  const fila = document.createElement("div");
  fila.className = "row g-1 mb-2 fila-ingrediente";
  fila.innerHTML = `
    <div class="col-5">
      <input type="text" class="form-control form-control-sm ing-nombre" placeholder="Ingrediente" value="${nombre}" required>
    </div>
    <div class="col-3">
      <input type="text" class="form-control form-control-sm ing-medida" placeholder="Cantidad" value="${medida}" required>
    </div>
    <div class="col-3">
      <input type="number" step="0.01" min="0" class="form-control form-control-sm ing-precio" placeholder="$ Precio" value="${precio}" required>
    </div>
    <div class="col-1 d-grid">
      <button type="button" class="btn btn-sm btn-outline-danger btn-quitar">X</button>
    </div>
  `;

  fila.querySelector(".btn-quitar").addEventListener("click", () => {
    fila.remove();
  });

  contenedorIngredientes.appendChild(fila);
}

btnAgregarIngrediente.addEventListener("click", () => agregarFilaIngrediente());

// Limpiar formulario
function limpiarFormulario() {
  formReceta.reset();
  recetaIdInput.value = "";
  tituloForm.textContent = "Agregar Nueva Receta";
  btnCancelarEdicion.classList.add("d-none");
  contenedorIngredientes.innerHTML = "";
  agregarFilaIngrediente();
}

btnCancelarEdicion.addEventListener("click", limpiarFormulario);

// Guardar (Crear o Editar) receta
formReceta.addEventListener("submit", (e) => {
  e.preventDefault();

  const filas = document.querySelectorAll(".fila-ingrediente");
  const ingredientes = Array.from(filas).map((fila) => ({
    nombre: fila.querySelector(".ing-nombre").value.trim(),
    medida: fila.querySelector(".ing-medida").value.trim(),
    precio: parseFloat(fila.querySelector(".ing-precio").value) || 0
  }));

  const recetas = obtenerRecetas();
  const idExistente = recetaIdInput.value;

  const nuevaData = {
    id: idExistente || `custom-${Date.now()}`,
    nombre: nombreInput.value.trim(),
    categoria: categoriaInput.value.trim(),
    porciones: parseInt(porcionesInput.value, 10) || 1,
    imagen: imagenInput.value.trim(),
    instrucciones: instruccionesInput.value.trim(),
    ingredientes
  };

  if (idExistente) {
    const idx = recetas.findIndex((r) => r.id === idExistente);
    if (idx !== -1) recetas[idx] = nuevaData;
  } else {
    recetas.unshift(nuevaData);
  }

  guardarRecetas(recetas);
  limpiarFormulario();
  renderizarRecetasAdmin();
});

// Cargar receta en formulario para editar
window.editarReceta = function (id) {
  const receta = obtenerRecetas().find((r) => r.id === id);
  if (!receta) return;

  recetaIdInput.value = receta.id;
  nombreInput.value = receta.nombre;
  categoriaInput.value = receta.categoria;
  porcionesInput.value = receta.porciones;
  imagenInput.value = receta.imagen;
  instruccionesInput.value = receta.instrucciones;

  contenedorIngredientes.innerHTML = "";
  receta.ingredientes.forEach((ing) => {
    agregarFilaIngrediente(ing.nombre, ing.medida, ing.precio);
  });

  tituloForm.textContent = "Editando Receta";
  btnCancelarEdicion.classList.remove("d-none");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

// Eliminar receta
window.eliminarReceta = function (id) {
  const filtradas = obtenerRecetas().filter((r) => r.id !== id);
  guardarRecetas(filtradas);
  renderizarRecetasAdmin();
};

// Renderizar tarjetas de recetas administradas
function renderizarRecetasAdmin() {
  const recetas = obtenerRecetas();
  contadorRecetas.textContent = recetas.length;

  if (recetas.length === 0) {
    listaRecetasAdmin.innerHTML = `<p class="text-muted mb-0">Aún no hay recetas guardadas. Agrega una nueva o importa desde TheMealDB.</p>`;
    return;
  }

  listaRecetasAdmin.innerHTML = recetas
    .map((receta) => {
      const costoTotal = receta.ingredientes.reduce((sum, i) => sum + Number(i.precio || 0), 0);
      const costoPorcion = receta.porciones > 0 ? costoTotal / receta.porciones : 0;

      return `
        <div class="border rounded p-3 mb-3">
          <div class="d-flex justify-content-between align-items-start">
            <div class="d-flex gap-3">
              <img src="${receta.imagen}" alt="${receta.nombre}" style="width: 75px; height: 75px; object-fit: cover;" class="rounded">
              <div>
                <h6 class="mb-1">${receta.nombre} <span class="badge bg-secondary">${receta.categoria}</span></h6>
                <p class="small mb-1">
                  <strong>Rinde:</strong> ${receta.porciones} porciones |
                  <strong>Costo total:</strong> $${costoTotal.toFixed(2)} |
                  <strong>Por porción:</strong> $${costoPorcion.toFixed(2)}
                </p>
                <p class="small text-muted mb-0">${receta.ingredientes.length} ingredientes registrados</p>
              </div>
            </div>
            <div class="btn-group btn-group-sm">
              <button class="btn btn-warning" onclick="editarReceta('${receta.id}')">Editar</button>
              <button class="btn btn-danger" onclick="eliminarReceta('${receta.id}')">Eliminar</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

// 4. Buscar e importar recetas desde TheMealDB
const buscarApiInput = document.getElementById("buscarApiInput");
const btnBuscarApi = document.getElementById("btnBuscarApi");
const resultadosApi = document.getElementById("resultadosApi");

btnBuscarApi.addEventListener("click", async () => {
  const query = buscarApiInput.value.trim();
  if (!query) return;

  resultadosApi.innerHTML = `<p class="text-muted small">Buscando en TheMealDB...</p>`;

  try {
    const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`);
    const data = await res.json();

    if (!data.meals) {
      resultadosApi.innerHTML = `<p class="text-muted small">Sin resultados en la API.</p>`;
      return;
    }

    resultadosApi.innerHTML = data.meals
      .slice(0, 4)
      .map(
        (meal) => `
        <div class="col-md-6">
          <div class="border rounded p-2 d-flex justify-content-between align-items-center">
            <span class="small text-truncate me-2">${meal.strMeal}</span>
            <button class="btn btn-sm btn-outline-success" onclick="importarMeal('${meal.idMeal}')">Importar</button>
          </div>
        </div>
      `
      )
      .join("");
  } catch (error) {
    console.error(error);
    resultadosApi.innerHTML = `<p class="text-danger small">Error al consultar TheMealDB.</p>`;
  }
});

window.importarMeal = async function (idMeal) {
  try {
    const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${idMeal}`);
    const data = await res.json();
    const meal = data.meals?.[0];
    if (!meal) return;

    const ingredientes = [];
    for (let i = 1; i <= 20; i++) {
      const ing = meal[`strIngredient${i}`];
      const med = meal[`strMeasure${i}`];
      if (ing && ing.trim()) {
        ingredientes.push({
          nombre: ing.trim(),
          medida: (med || "Al gusto").trim(),
          precio: 15.0 // Precio base editable por el admin
        });
      }
    }

    const recetas = obtenerRecetas();
    if (!recetas.some((r) => r.id === meal.idMeal)) {
      recetas.unshift({
        id: meal.idMeal,
        nombre: meal.strMeal,
        categoria: meal.strCategory || "General",
        porciones: 4,
        imagen: meal.strMealThumb,
        instrucciones: meal.strInstructions,
        ingredientes
      });
      guardarRecetas(recetas);
      renderizarRecetasAdmin();
    }
  } catch (error) {
    console.error("Error al importar receta:", error);
  }
};

// Inicialización
limpiarFormulario();
renderizarRecetasAdmin();