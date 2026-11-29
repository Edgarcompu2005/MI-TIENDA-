
const WHATSAPP = "525626678721";
// Reemplaza por tu numero de WhatsApp.
// Ejemplo: 5215512345678

async function cargarProductos() {

  const catalogo = document.getElementById("catalogo");

  const { data, error } = await supabaseClient
    .from("productos")
    .select("*")
    .eq("disponible", true)
    .order("created_at", { ascending: false });

  if (error) {
    catalogo.textContent = "No se pudieron cargar los productos.";
    console.error(error);
    return;
  }

  catalogo.innerHTML = "";

  if (!data || data.length === 0) {
    catalogo.textContent = "Próximamente tendremos productos.";
    return;
  }

  data.forEach(producto => {

    const mensaje = encodeURIComponent(
      `Hola, me interesa comprar: ${producto.nombre}. Precio: $${producto.precio} MXN`
    );

    const tarjeta = document.createElement("article");
    tarjeta.className = "producto";

    const imagen = document.createElement("img");
    imagen.src = producto.imagen || "";
    imagen.alt = producto.nombre;
    imagen.loading = "lazy";

    const info = document.createElement("div");
    info.className = "info";

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const descripcion = document.createElement("p");
    descripcion.className = "descripcion";
    descripcion.textContent = producto.descripcion || "";

    const precio = document.createElement("p");
    precio.className = "precio";
    precio.textContent =
      `$${Number(producto.precio).toFixed(2)} MXN`;

    const boton = document.createElement("a");
    boton.className = "comprar";
    boton.textContent = "Comprar por WhatsApp";
    boton.href =
      `https://wa.me/${WHATSAPP}?text=${mensaje}`;
    boton.target = "_blank";
    boton.rel = "noopener noreferrer";

    info.append(nombre, descripcion, precio, boton);
    tarjeta.append(imagen, info);
    catalogo.appendChild(tarjeta);

  });
}

cargarProductos();
