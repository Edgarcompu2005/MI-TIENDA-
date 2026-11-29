
const WHATSAPP = "525626678721";

async function cargarProductos() {
  const catalogo = document.getElementById("catalogo");

  if (!catalogo) return;

  catalogo.textContent = "Cargando productos...";

  const { data, error } = await supabaseClient
    .from("productos")
    .select("*")
    .eq("disponible", true)
    .order("created_at", { ascending: false });

  if (error) {
    catalogo.textContent = "No se pudieron cargar los productos.";
    console.error("Error al cargar productos:", error);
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

    // GALERÍA DE IMÁGENES
    const galeria = document.createElement("div");
    galeria.className = "galeria-producto";

    const imagenPrincipal = document.createElement("img");
    imagenPrincipal.className = "imagen-principal";
    imagenPrincipal.alt = producto.nombre;
    imagenPrincipal.loading = "lazy";

    // Admite imágenes actuales y futuras.
    // El campo imagen sigue funcionando como antes.
    let imagenes = [];

    if (Array.isArray(producto.imagenes)) {
      imagenes = producto.imagenes;
    } else if (typeof producto.imagenes === "string" && producto.imagenes.trim()) {
      try {
        const resultado = JSON.parse(producto.imagenes);
        imagenes = Array.isArray(resultado) ? resultado : [producto.imagenes];
      } catch {
        imagenes = producto.imagenes.split(",").map(url => url.trim());
      }
    }

    if (imagenes.length === 0 && producto.imagen) {
      imagenes = [producto.imagen];
    }

    imagenes = [...new Set(imagenes.filter(url =>
      typeof url === "string" && url.trim() !== ""
    ))];

    let imagenActual = 0;

    function mostrarImagen(indice) {
      if (imagenes.length === 0) {
        imagenPrincipal.removeAttribute("src");
        imagenPrincipal.alt = "Imagen no disponible";
        return;
      }

      imagenActual = (indice + imagenes.length) % imagenes.length;
      imagenPrincipal.src = imagenes[imagenActual];

      galeria.querySelectorAll(".miniatura").forEach((miniatura, i) => {
        miniatura.classList.toggle("activa", i === imagenActual);
      });
    }

    galeria.appendChild(imagenPrincipal);

    if (imagenes.length > 1) {
      const controles = document.createElement("div");
      controles.className = "controles-galeria";

      const anterior = document.createElement("button");
      anterior.type = "button";
      anterior.className = "flecha-galeria";
      anterior.textContent = "‹";
      anterior.setAttribute("aria-label", "Imagen anterior");

      const siguiente = document.createElement("button");
      siguiente.type = "button";
      siguiente.className = "flecha-galeria";
      siguiente.textContent = "›";
      siguiente.setAttribute("aria-label", "Imagen siguiente");

      anterior.addEventListener("click", () => {
        mostrarImagen(imagenActual - 1);
      });

      siguiente.addEventListener("click", () => {
        mostrarImagen(imagenActual + 1);
      });

      controles.append(anterior, siguiente);
      galeria.appendChild(controles);

      const miniaturas = document.createElement("div");
      miniaturas.className = "miniaturas";

      imagenes.forEach((url, indice) => {
        const miniatura = document.createElement("button");
        miniatura.type = "button";
        miniatura.className = "miniatura";
        miniatura.setAttribute("aria-label", `Ver imagen ${indice + 1}`);

        const miniaturaImg = document.createElement("img");
        miniaturaImg.src = url;
        miniaturaImg.alt = "";

        miniatura.appendChild(miniaturaImg);

        miniatura.addEventListener("click", () => {
          mostrarImagen(indice);
        });

        miniaturas.appendChild(miniatura);
      });

      galeria.appendChild(miniaturas);
    }

    mostrarImagen(0);

    // INFORMACIÓN DEL PRODUCTO
    const info = document.createElement("div");
    info.className = "info";

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const descripcion = document.createElement("p");
    descripcion.className = "descripcion";
    descripcion.textContent = producto.descripcion || "Consulta más información por WhatsApp.";

    const precio = document.createElement("p");
    precio.className = "precio";
    precio.textContent = `$${Number(producto.precio).toFixed(2)} MXN`;

    const boton = document.createElement("a");
    boton.className = "comprar";
    boton.textContent = "Comprar por WhatsApp";
    boton.href = `https://wa.me/${WHATSAPP}?text=${mensaje}`;
    boton.target = "_blank";
    boton.rel = "noopener noreferrer";

    info.append(nombre, descripcion, precio, boton);
    tarjeta.append(galeria, info);
    catalogo.appendChild(tarjeta);
  });
}

cargarProductos();

