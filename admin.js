
const login = document.getElementById("login");
const administracion = document.getElementById("administracion");
const mensaje = document.getElementById("mensaje");

const MAX_IMAGENES = 6;
const MAX_TAMANO = 5 * 1024 * 1024;

const formulario = document.getElementById("formProducto");
const selectorImagenes = document.getElementById("imagenes");
const vistaPrevia = document.getElementById("vistaPreviaImagenes");

let archivosSeleccionados = [];

async function comprobarSesion() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    return;
  }

  if (data.session) {
    login.hidden = true;
    administracion.hidden = false;
    listarProductos();
  }
}

async function iniciarSesion() {
  const correo = document.getElementById("correo").value.trim();
  const password = document.getElementById("password").value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: correo,
    password
  });

  if (error) {
    mensaje.textContent = "Correo o contraseña incorrectos.";
    return;
  }

  mensaje.textContent = "";
  login.hidden = true;
  administracion.hidden = false;

  listarProductos();
}

async function cerrarSesion() {
  await supabaseClient.auth.signOut();
  location.reload();
}

// SELECCIÓN Y VISTA PREVIA DE IMÁGENES

selectorImagenes.addEventListener("change", () => {
  archivosSeleccionados = Array.from(selectorImagenes.files);

  if (archivosSeleccionados.length > MAX_IMAGENES) {
    alert(`Solo puedes seleccionar ${MAX_IMAGENES} fotografías.`);
    archivosSeleccionados = [];
    selectorImagenes.value = "";
    vistaPrevia.innerHTML = "";
    return;
  }

  const archivoInvalido = archivosSeleccionados.find(archivo =>
    !archivo.type.startsWith("image/") ||
    archivo.size > MAX_TAMANO
  );

  if (archivoInvalido) {
    alert("Todas las fotografías deben ser imágenes válidas de máximo 5 MB.");
    archivosSeleccionados = [];
    selectorImagenes.value = "";
    vistaPrevia.innerHTML = "";
    return;
  }

  mostrarVistaPrevia();
});

function mostrarVistaPrevia() {
  vistaPrevia.innerHTML = "";

  archivosSeleccionados.forEach((archivo, indice) => {
    const caja = document.createElement("div");
    caja.className = "imagen-previa";

    const imagen = document.createElement("img");
    imagen.alt = archivo.name;

    const urlTemporal = URL.createObjectURL(archivo);
    imagen.src = urlTemporal;

    imagen.onload = () => URL.revokeObjectURL(urlTemporal);

    const nombre = document.createElement("span");
    nombre.textContent = archivo.name;

    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.textContent = "Quitar";

    quitar.addEventListener("click", () => {
      archivosSeleccionados.splice(indice, 1);
      actualizarSelector();
      mostrarVistaPrevia();
    });

    caja.append(imagen, nombre, quitar);
    vistaPrevia.appendChild(caja);
  });
}

function actualizarSelector() {
  const transferencia = new DataTransfer();

  archivosSeleccionados.forEach(archivo => {
    transferencia.items.add(archivo);
  });

  selectorImagenes.files = transferencia.files;
}

// SUBIR FOTOGRAFÍAS A SUPABASE

async function subirImagenes(archivos) {
  const urls = [];
  const rutasSubidas = [];

  for (const archivo of archivos) {
    const extension = archivo.name.split(".").pop().toLowerCase();
    const nombreArchivo = `${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabaseClient
      .storage
      .from("productos")
      .upload(nombreArchivo, archivo, {
        contentType: archivo.type
      });

    if (uploadError) {
      if (rutasSubidas.length) {
        await supabaseClient.storage
          .from("productos")
          .remove(rutasSubidas);
      }

      throw uploadError;
    }

    rutasSubidas.push(nombreArchivo);

    const { data } = supabaseClient
      .storage
      .from("productos")
      .getPublicUrl(nombreArchivo);

    urls.push(data.publicUrl);
  }

  return urls;
}

// AGREGAR PRODUCTO

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();

  const boton = document.getElementById("guardarProducto");
  boton.disabled = true;
  boton.textContent = "Guardando producto...";

  try {
    const nombre = document.getElementById("nombre").value.trim();
    const precio = Number(document.getElementById("precio").value);
    const descripcion = document.getElementById("descripcion").value.trim();
    const categoria = document.getElementById("categoria").value.trim();

    if (
      !nombre ||
      !Number.isFinite(precio) ||
      precio < 0 ||
      archivosSeleccionados.length === 0
    ) {
      throw new Error("Revisa los datos y selecciona al menos una fotografía.");
    }

    if (archivosSeleccionados.length > MAX_IMAGENES) {
      throw new Error(`Puedes subir máximo ${MAX_IMAGENES} fotografías.`);
    }

    const urls = await subirImagenes(archivosSeleccionados);

    const { error } = await supabaseClient
      .from("productos")
      .insert({
        nombre,
        precio,
        descripcion,
        categoria,
        imagen: urls[0],
        imagenes: urls,
        disponible: true
      });

    if (error) {
      throw error;
    }

    alert("¡Producto agregado correctamente!");

    formulario.reset();
    archivosSeleccionados = [];
    vistaPrevia.innerHTML = "";

    await listarProductos();

  } catch (error) {
    console.error(error);
    alert("No se pudo guardar el producto: " + error.message);

  } finally {
    boton.disabled = false;
    boton.textContent = "Guardar producto";
  }
});

// OBTENER IMÁGENES DE PRODUCTOS NUEVOS Y ANTIGUOS

function obtenerImagenes(producto) {
  if (Array.isArray(producto.imagenes) && producto.imagenes.length) {
    return producto.imagenes;
  }

  return producto.imagen ? [producto.imagen] : [];
}

// LISTAR PRODUCTOS

async function listarProductos() {
  const contenedor = document.getElementById("listaProductos");

  contenedor.textContent = "Cargando productos...";

  const { data, error } = await supabaseClient
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    contenedor.textContent = "Error al cargar productos.";
    console.error(error);
    return;
  }

  contenedor.innerHTML = "";

  if (!data || data.length === 0) {
    contenedor.textContent = "Todavía no tienes productos.";
    return;
  }

  data.forEach(producto => {
    const caja = document.createElement("div");
    caja.className = "admin-producto";

    const imagenes = obtenerImagenes(producto);

    const imagen = document.createElement("img");
    imagen.src = imagenes[0] || "";
    imagen.alt = producto.nombre;

    const titulo = document.createElement("h3");
    titulo.textContent = producto.nombre;

    const precio = document.createElement("p");
    precio.textContent = `$${Number(producto.precio).toFixed(2)} MXN`;

    const cantidad = document.createElement("p");
    cantidad.textContent = `${imagenes.length} fotografía(s)`;

    const estado = document.createElement("p");
    estado.textContent = producto.disponible ? "Disponible" : "Oculto";

    const editar = document.createElement("button");
    editar.textContent = "Editar";
    editar.onclick = () => editarProducto(producto);

    const ocultar = document.createElement("button");
    ocultar.textContent = producto.disponible ? "Ocultar" : "Mostrar";
    ocultar.onclick = () => cambiarDisponibilidad(producto);

    const eliminar = document.createElement("button");
    eliminar.textContent = "Eliminar";
    eliminar.onclick = () => eliminarProducto(producto);

    caja.append(
      imagen,
      titulo,
      precio,
      cantidad,
      estado,
      editar,
      ocultar,
      eliminar
    );

    contenedor.appendChild(caja);
  });
}

// EDITAR INFORMACIÓN DEL PRODUCTO
// Las fotografías existentes se conservan.

async function editarProducto(producto) {
  const nombre = prompt("Nombre:", producto.nombre);
  if (nombre === null) return;

  const precio = prompt("Precio:", producto.precio);
  if (precio === null) return;

  const descripcion = prompt("Descripción:", producto.descripcion || "");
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
      descripcion
    })
    .eq("id", producto.id);

  if (error) {
    alert(error.message);
    return;
  }

  alert("Producto actualizado.");
  listarProductos();
}

// OCULTAR O MOSTRAR

async function cambiarDisponibilidad(producto) {
  const { error } = await supabaseClient
    .from("productos")
    .update({ disponible: !producto.disponible })
    .eq("id", producto.id);

  if (error) {
    alert(error.message);
    return;
  }

  listarProductos();
}

// ELIMINAR PRODUCTO

async function eliminarProducto(producto) {
  if (!confirm(`¿Eliminar ${producto.nombre}?`)) return;

  const { error } = await supabaseClient
    .from("productos")
    .delete()
    .eq("id", producto.id);

  if (error) {
    alert(error.message);
    return;
  }

  alert("Producto eliminado.");
  listarProductos();
}

comprobarSesion();
