
const login = document.getElementById("login");
const administracion = document.getElementById("administracion");
const mensaje = document.getElementById("mensaje");

async function comprobarSesion() {

  const { data } = await supabaseClient.auth.getSession();

  if (data.session) {
    login.hidden = true;
    administracion.hidden = false;
    listarProductos();
  }

}

async function iniciarSesion() {

  const correo = document.getElementById("correo").value;
  const password = document.getElementById("password").value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: correo,
    password: password
  });

  if (error) {
    mensaje.textContent = "Correo o contraseña incorrectos.";
    return;
  }

  login.hidden = true;
  administracion.hidden = false;

  listarProductos();
}

async function cerrarSesion() {

  await supabaseClient.auth.signOut();
  location.reload();

}

// AGREGAR PRODUCTOS
document.getElementById("formProducto").addEventListener("submit", async (e) => {

  e.preventDefault();

  const boton = e.submitter;
  boton.disabled = true;

  try {

    const nombre = document.getElementById("nombre").value.trim();
    const precio = Number(document.getElementById("precio").value);
    const descripcion = document.getElementById("descripcion").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const archivo = document.getElementById("imagen").files[0];

    if (!nombre || !archivo || !Number.isFinite(precio) || precio < 0) {
      alert("Revisa los datos del producto.");
      return;
    }

    if (!archivo.type.startsWith("image/") || archivo.size > 5 * 1024 * 1024) {
      alert("Selecciona una imagen válida de máximo 5 MB.");
      return;
    }

    const extension = archivo.name.split(".").pop().toLowerCase();
    const nombreArchivo = `${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabaseClient
      .storage
      .from("productos")
      .upload(nombreArchivo, archivo, {
        contentType: archivo.type
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabaseClient
      .storage
      .from("productos")
      .getPublicUrl(nombreArchivo);

    const { error } = await supabaseClient
      .from("productos")
      .insert({
        nombre,
        precio,
        descripcion,
        categoria,
        imagen: urlData.publicUrl,
        disponible: true
      });

    if (error) throw error;

    alert("¡Producto agregado correctamente!");

    e.target.reset();
    listarProductos();

  } catch (error) {

    console.error(error);
    alert("Error al guardar: " + error.message);

  } finally {
    boton.disabled = false;
  }

});

// LISTAR PRODUCTOS
async function listarProductos() {

  const contenedor = document.getElementById("listaProductos");

  const { data, error } = await supabaseClient
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    contenedor.textContent = "Error al cargar productos.";
    return;
  }

  contenedor.innerHTML = "";

  data.forEach(p => {

    const caja = document.createElement("div");
    caja.className = "admin-producto";

    const titulo = document.createElement("h3");
    titulo.textContent = p.nombre;

    const imagen = document.createElement("img");
    imagen.src = p.imagen || "";
    imagen.alt = p.nombre;

    const precio = document.createElement("p");
    precio.textContent = `$${Number(p.precio).toFixed(2)} MXN`;

    const estado = document.createElement("p");
    estado.textContent = p.disponible ? "Disponible" : "Oculto";

    const editar = document.createElement("button");
    editar.textContent = "Editar";
    editar.onclick = () => editarProducto(p);

    const ocultar = document.createElement("button");
    ocultar.textContent = p.disponible ? "Ocultar" : "Mostrar";
    ocultar.onclick = () => cambiarDisponibilidad(p);

    const eliminar = document.createElement("button");
    eliminar.textContent = "Eliminar";
    eliminar.onclick = () => eliminarProducto(p);

    caja.append(imagen, titulo, precio, estado, editar, ocultar, eliminar);
    contenedor.appendChild(caja);

  });

}

// EDITAR
async function editarProducto(p) {

  const nombre = prompt("Nombre:", p.nombre);
  if (nombre === null) return;

  const precio = prompt("Precio:", p.precio);
  if (precio === null) return;

  const descripcion = prompt("Descripción:", p.descripcion || "");
  if (descripcion === null) return;

  const nuevoPrecio = Number(precio);

  if (!nombre.trim() || !Number.isFinite(nuevoPrecio) || nuevoPrecio < 0) {
    alert("Datos inválidos.");
    return;
  }

  const { error } = await supabaseClient
    .from("productos")
    .update({
      nombre: nombre.trim(),
      precio: nuevoPrecio,
      descripcion: descripcion
    })
    .eq("id", p.id);

  if (error) {
    alert(error.message);
    return;
  }

  listarProductos();
}

// OCULTAR O MOSTRAR
async function cambiarDisponibilidad(p) {

  const { error } = await supabaseClient
    .from("productos")
    .update({ disponible: !p.disponible })
    .eq("id", p.id);

  if (error) {
    alert(error.message);
    return;
  }

  listarProductos();
}

// ELIMINAR
async function eliminarProducto(p) {

  if (!confirm(`¿Eliminar ${p.nombre}?`)) return;

  const { error } = await supabaseClient
    .from("productos")
    .delete()
    .eq("id", p.id);

  if (error) {
    alert(error.message);
    return;
  }

  listarProductos();
}

comprobarSesion();
