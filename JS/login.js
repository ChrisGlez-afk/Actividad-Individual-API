const USUARIOS_VALIDOS = [
  { usuario: "admin", clave: "admin123", rol: "admin", nombre: "Administrador" },
  { usuario: "user", clave: "user123", rol: "user", nombre: "Usuario Invitado" }
];

document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const user = document.getElementById("usuario").value.trim();
  const pass = document.getElementById("clave").value.trim();
  const mensaje = document.getElementById("mensaje");
  mensaje.textContent = "";

  const encontrado = USUARIOS_VALIDOS.find(
    (u) => u.usuario === user && u.clave === pass
  );

  if (!encontrado) {
    mensaje.textContent = "Usuario o contraseña incorrectos.";
    return;
  }

  sessionStorage.setItem("sesionRecetas", JSON.stringify(encontrado));

  if (encontrado.rol === "admin") {
    window.location.href = "admin.html";
  } else {
    window.location.href = "user.html";
  }
});