
import { useEffect, useRef, useState } from 'react'
import catalogo from './data/catalogo.json'
import catalogoManuales from './data/catalogo-manuales.json'
import { exportarExcel } from './utils/exportarExcel'
import './App.css'
import {
  procesarMarbete,
  buscarProductoPorCodigo,
  buscarProductoManual,
} from './utils/procesarMarbete'

function App() {
  const [productos, setProductos] = useState([])
  const [productoSeleccionado, setProductoSeleccionado] = useState(null)
  const [marbete, setMarbete] = useState('')
  const [resultadosBusqueda, setResultadosBusqueda] = useState([])
  const [indiceBusqueda, setIndiceBusqueda] = useState(0)
  const resultadosBusquedaRef = useRef(null)
  const [cliente, setCliente] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [clientesRecientes, setClientesRecientes] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('clientesRecientes') || '[]')
  } catch {
    return []
  }
})
const [mostrarCapturaManual, setMostrarCapturaManual] = useState(false)
const [mostrarConfirmarLimpieza, setMostrarConfirmarLimpieza] = useState(false)
const [mostrarResumen, setMostrarResumen] = useState(false)
const [productoManual, setProductoManual] = useState(null)
const [pesoManual, setPesoManual] = useState('')
const [catalogoNuevos, setCatalogoNuevos] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('catalogoNuevos') || '[]')
  } catch {
    return []
  }
})

const [mostrarAgregarProducto, setMostrarAgregarProducto] = useState(false)
const [nuevoCodigo, setNuevoCodigo] = useState('')
const [nuevoNombre, setNuevoNombre] = useState('')


  const [mensaje, setMensaje] = useState({
    texto: 'Esperando lectura del producto.',
    tipo: 'info',
  })

  const inputRef = useRef(null)
  function buscarProductos(texto) {
  const termino = texto.trim().toLowerCase()

  if (termino.length < 2) {
    setResultadosBusqueda([])
    return
  }

  const normalizar = (valor) =>
    String(valor || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()

  const todosLosProductos = [
    ...catalogo.base.map((p) => ({
      codigo: p.material,
      nombre: p.producto,
    })),
    ...catalogoManuales.productos.map((p) => ({
      codigo: p.material,
      nombre: p.producto,
    })),
    ...catalogoNuevos.map((p) => ({
      codigo: p.codigo,
      nombre: p.nombre,
    })),
  ]

  const coincidencias = todosLosProductos
    .filter((p) =>
      normalizar(p.nombre).includes(normalizar(termino)) ||
      normalizar(p.codigo).includes(normalizar(termino))
    )
    .filter(
      (p, indice, lista) =>
        lista.findIndex(
          (otro) => otro.codigo === p.codigo
        ) === indice
    )
    .slice(0, 15)

    setIndiceBusqueda(0)

  setResultadosBusqueda(coincidencias)
}
function seleccionarProductoBusqueda(producto) {
  setProductoManual({
    codigoSucursal: producto.codigo,
    nombre: producto.nombre,
    tipoRegistro: 'busqueda_manual',
  })

  setPesoManual('')
  setMostrarCapturaManual(true)
  setResultadosBusqueda([])
  setMarbete('')
}

  const pesoTotal = productos.reduce(
    (total, producto) => total + producto.peso,
    0,
  )

  const resumenProductos = Object.values(
  productos.reduce((grupos, producto) => {
    const clave = `${producto.codigoSucursal}-${producto.nombre}`

    if (!grupos[clave]) {
      grupos[clave] = {
        codigoSucursal: producto.codigoSucursal,
        nombre: producto.nombre,
        cajas: 0,
        peso: 0,
        capturasManuales: 0,
      }
    }

    grupos[clave].peso += producto.peso

    if (
  producto.tipoRegistro === 'sucursal_manual' ||
  producto.tipoRegistro === 'catalogo_manual' ||
  producto.tipoRegistro === 'nuevo_manual'
) {
      grupos[clave].capturasManuales += 1
    } else {
      grupos[clave].cajas += 1
    }

    return grupos
  }, {}),
)

const totalCajasResumen = resumenProductos.reduce(
  (total, producto) => total + producto.cajas,
  0,
)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
  localStorage.setItem(
    'catalogoNuevos',
    JSON.stringify(catalogoNuevos),
  )
}, [catalogoNuevos])
useEffect(() => {
  localStorage.setItem(
    'clientesRecientes',
    JSON.stringify(clientesRecientes)
  )
}, [clientesRecientes])
function guardarNuevoProducto() {
  const codigo = nuevoCodigo.trim()
  const nombre = nuevoNombre.trim().toUpperCase()

  if (!codigo || !nombre) {
    setMensaje({
      texto: 'Ingresa el código y el nombre del producto.',
      tipo: 'error',
    })
    return
  }

  const existe = catalogoNuevos.some(
    (producto) => producto.codigo === codigo,
  )

  const existeSucursal = buscarProductoPorCodigo(codigo)
  const existeManual = buscarProductoManual(codigo)

  if (existe || existeSucursal || existeManual) {
    setMensaje({
      texto: 'Ese código ya existe en alguno de los catálogos.',
      tipo: 'error',
    })
    return
  }

  const nuevoProducto = { codigo, nombre }

  setCatalogoNuevos((actuales) => [...actuales, nuevoProducto])

  setMensaje({
    texto: `${nombre} agregado correctamente al catálogo nuevo.`,
    tipo: 'success',
  })

  setNuevoCodigo('')
  setNuevoNombre('')
  setMostrarAgregarProducto(false)
}
  function registrarProducto() {
    
    const lectura = marbete.trim()

    if (!lectura) return

    const productoNuevo = catalogoNuevos.find(
  (producto) => producto.codigo === lectura,
)

if (productoNuevo) {
  setProductoManual({
    codigoSucursal: productoNuevo.codigo,
    nombre: productoNuevo.nombre,
    tipoRegistro: 'nuevo_manual',
  })

  setPesoManual('')
  setMostrarCapturaManual(true)
  setMarbete('')
  return
}

if (/^\d{8}$/.test(lectura)) {
  const encontrado = buscarProductoPorCodigo(lectura)

  if (encontrado) {
    setProductoManual({
      ...encontrado,
      tipoRegistro: 'sucursal_manual',
    })
    setPesoManual('')
    setMostrarCapturaManual(true)
    setMarbete('')
    return
  }
}

// NUEVA BÚSQUEDA DEL CATÁLOGO DE 163 PRODUCTOS
const productoCatalogo = buscarProductoManual(lectura)

if (productoCatalogo) {
  setProductoManual({
    ...productoCatalogo,
    codigoSucursal: productoCatalogo.codigo,
    tipoRegistro: 'catalogo_manual',
  })

  setPesoManual('')
  setMostrarCapturaManual(true)
  setMarbete('')
  return
}

const resultado = procesarMarbete(lectura)
    if (!resultado.ok) {
      setMensaje({
        texto: resultado.mensaje,
        tipo: 'error',
      })
      setMarbete('')
      inputRef.current?.focus()
      return
    }

    const nuevoProducto = resultado.producto

    const duplicado = productos.some((producto) => {
      if (nuevoProducto.hu) {
        return producto.hu === nuevoProducto.hu
      }

      return producto.marbete === nuevoProducto.marbete
    })

    if (duplicado) {
      setMensaje({
        texto: nuevoProducto.hu
          ? `HU ${nuevoProducto.hu} ya fue registrada en esta entrega.`
          : 'Este marbete ya fue registrado en esta entrega.',
        tipo: 'error',
      })
      setMarbete('')
      inputRef.current?.focus()
      return
    }

    setProductos((actuales) => [...actuales, nuevoProducto])

    setMensaje({
  producto: nuevoProducto.nombre,
  texto: 'Registrado correctamente.',
  tipo: 'success',
})

    setMarbete('')
    inputRef.current?.focus()
  }

  
function manejarTecla(evento) {
  if (evento.key === 'Escape') {
    setResultadosBusqueda([])
    setIndiceBusqueda(0)
    setMarbete('')
    inputRef.current?.focus()
    return
  }

  if (resultadosBusqueda.length > 0 && evento.key === 'ArrowDown') {
    evento.preventDefault()

    const nuevoIndice = Math.min(
      indiceBusqueda + 1,
      resultadosBusqueda.length - 1
    )

    setIndiceBusqueda(nuevoIndice)

    requestAnimationFrame(() => {
      const lista = resultadosBusquedaRef.current
      const elemento = lista?.children[nuevoIndice + 1]

      elemento?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      })
    })

    return
  }

  if (resultadosBusqueda.length > 0 && evento.key === 'ArrowUp') {
    evento.preventDefault()

    const nuevoIndice = Math.max(indiceBusqueda - 1, 0)

    setIndiceBusqueda(nuevoIndice)

    requestAnimationFrame(() => {
      const lista = resultadosBusquedaRef.current
      const elemento = lista?.children[nuevoIndice + 1]

      elemento?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      })
    })

    return
  }

  if (resultadosBusqueda.length > 0 && evento.key === 'Enter') {
    evento.preventDefault()
    seleccionarProductoBusqueda(resultadosBusqueda[indiceBusqueda])
    return
  }

  if (evento.key === 'Enter') {
    evento.preventDefault()
    registrarProducto()
  }
}

  function registrarCapturaManual() {
  const peso = Number(pesoManual)

  if (!productoManual) return

  if (!Number.isFinite(peso) || peso <= 0) {
    setMensaje({
      texto: 'Ingresa un peso válido en kilogramos.',
      tipo: 'error',
    })
    return
  }

  const nuevoProducto = {
    marbete: `MANUAL-${Date.now()}`,
    codigo: productoManual.codigoSucursal,
    codigoSucursal: productoManual.codigoSucursal,
    nombre: productoManual.nombre,
    peso: Number(peso.toFixed(2)),
    hu: '',
    unidadBase: 'KG',
    unidadValoracion: 'KG',
    tipoRegistro: productoManual.tipoRegistro,
  }

  setProductos((actuales) => [...actuales, nuevoProducto])

  setMensaje({
    texto: `${nuevoProducto.nombre} registrado correctamente.`,
    tipo: 'success',
  })

  setMostrarCapturaManual(false)
  setProductoManual(null)
  setPesoManual('')
  inputRef.current?.focus()
}
function eliminarProductoSeleccionado() {
  if (productoSeleccionado === null) return

  setProductos((actuales) =>
    actuales.filter((_, index) => index !== productoSeleccionado),
  )

  setProductoSeleccionado(null)

  setMensaje({
    texto: 'Producto eliminado correctamente.',
    tipo: 'success',
  })

  inputRef.current?.focus()
}
function limpiarTodaLaEntrega() {
  setProductos([])
  setProductoSeleccionado(null)
  setMostrarConfirmarLimpieza(false)
  setMarbete('')

  setMensaje({
    texto: 'La entrega se limpió correctamente.',
    tipo: 'success',
  })

  inputRef.current?.focus()
}  
  function abrirFormularioEntrega() {
    setCliente('')
    setMostrarFormulario(true)
  }

  function escaparHtml(texto) {
    return String(texto).replace(/[&<>"']/g, (caracter) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    })[caracter])
  }

  function generarExcelEntrega() {
    const nombre = cliente.trim()

    if (!nombre) {
      setMensaje({
        texto: 'Escribe el nombre del cliente o repartidor.',
        tipo: 'error',
      })
      return
    }

    setClientesRecientes((actuales) => [
  nombre,
  ...actuales.filter(
    (clienteGuardado) =>
      clienteGuardado.toLowerCase() !== nombre.toLowerCase()
  ),
].slice(0, 10))

    const fecha = new Date()

    const fechaTexto = fecha.toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

    const peso = productos.reduce(
      (total, producto) => total + producto.peso,
      0,
    )

    const agrupados = Object.values(
      productos.reduce((grupos, producto) => {
        const clave = `${producto.codigoSucursal}-${producto.nombre}`

        if (!grupos[clave]) {
          grupos[clave] = {
            codigo: producto.codigoSucursal,
            nombre: producto.nombre,
            peso: 0,
          }
        }

        grupos[clave].peso += producto.peso
        return grupos
      }, {}),
    )

    const filasResumen = agrupados.map((producto) => `
      <tr>
        <td>${escaparHtml(producto.codigo)}</td>
        <td>${escaparHtml(producto.nombre)}</td>
        <td class="numero">${producto.peso.toFixed(2)} kg</td>
      </tr>
    `).join('')

    const filasDetalle = productos.map((producto) => `
      <tr>
        <td>${escaparHtml(producto.codigoSucursal)}</td>
        <td>${escaparHtml(producto.nombre)}</td>
        <td class="numero">${producto.peso.toFixed(2)} kg</td>
      </tr>
    `).join('')

    const contenidoTicket = `
      <img src="/logo.webp" class="logo" alt="Papaloapan desde 1995">

      <h2>TICKET DE TRASPASO</h2>

      <p><strong>CLIENTE:</strong> ${escaparHtml(nombre)}</p>
      <p><strong>FECHA:</strong> ${fechaTexto}</p>

      <hr>

      <h3>Resumen de productos escaneados</h3>
      <p><strong>Total de cajas:</strong> ${productos.length}</p>
      <p><strong>Peso total:</strong> ${peso.toFixed(2)} kg</p>

      <hr>

      <h3>Desglose por producto</h3>
      <table>
        <thead>
          <tr>
            <th>CÓDIGO</th>
            <th>PRODUCTO</th>
            <th>PESO</th>
          </tr>
        </thead>
        <tbody>${filasResumen}</tbody>
      </table>

      <hr>

      <h3>Detalle de productos escaneados</h3>
      <table>
        <thead>
          <tr>
            <th>CÓDIGO</th>
            <th>PRODUCTO</th>
            <th>PESO</th>
          </tr>
        </thead>
        <tbody>${filasDetalle}</tbody>
      </table>

      <hr>
      <p class="centrado">FIN DEL TICKET</p>
    `

    const ventana = window.open('', '_blank', 'width=800,height=900')

    if (!ventana) {
      setMensaje({
        texto: 'Permite las ventanas emergentes para imprimir el ticket.',
        tipo: 'error',
      })
      return
    }

    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Ticket de traspaso</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 3mm;
          }

          body {
            width: 74mm;
            margin: 0 auto;
            font-family: Arial, sans-serif;
            font-size: 11px;
            color: #000;
          }

          .ticket-copy {
            padding: 4px;
          }

          .segunda-copia {
            break-before: page;
            page-break-before: always;
          }
.logo {
  display: block;
  width: 100%;
  max-width: 65mm;
  max-height: 22mm;
  height: auto;
  object-fit: contain;
  margin: 0 auto 8px;
}

          h2, h3, .centrado {
            text-align: center;
          }

          h2 {
            font-size: 15px;
          }

          h3 {
            font-size: 12px;
            margin-bottom: 6px;
          }

          p {
            margin: 6px 0;
          }

          hr {
            border: 0;
            border-top: 1px dashed #000;
            margin: 10px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9px;
          }

          th, td {
            text-align: left;
            padding: 4px 2px;
            border-bottom: 1px solid #ccc;
            overflow-wrap: anywhere;
          }

          .numero {
            text-align: right;
            white-space: nowrap;
          }

          @media screen {
            body {
              padding: 15px;
            }

            .ticket-copy {
              border: 1px solid #ccc;
              margin-bottom: 20px;
            }
          }
        </style>
      </head>
      <body>
        <section class="ticket-copy">
          ${contenidoTicket}
        </section>

        <section class="ticket-copy segunda-copia">
          ${contenidoTicket}
        </section>

        <script>
          window.onload = function() {
            window.focus();
            window.print();
          };
        <\/script>
      </body>
      </html>
    `)

    ventana.document.close()

    exportarExcel(productos, nombre)

    setMostrarFormulario(false)
    setProductos([])
    setMarbete('')

    setMensaje({
      texto: 'Entrega generada. Excel descargado y ticket preparado para imprimir.',
      tipo: 'success',
    })

    inputRef.current?.focus()
  }
    return (
    <>
    <main className="app">
      <header className="topbar topbar-logo">
  <div className="brand brand-logo">
    <img
      src="/logo.webp"
      alt="Papaloapan"
      className="logo-empresa"
    />
    <div>
      <h1>ENTREGA DE MERCANCÍA</h1>
      <p>Control de entregas a repartidores</p>
    </div>
  </div>

  <div className="status">
    <span className="status-dot"></span>
    Sistema listo
  </div>
</header>

      

      <section className="summary">
        <article className="summary-card">
          <div className="summary-icon blue">▤</div>
          <div>
            <span>Productos escaneados</span>
            <strong>{productos.length}</strong>
          </div>
        </article>

        <article className="summary-card">
          <div className="summary-icon green">⚖</div>
          <div>
            <span>Peso acumulado</span>
            <strong>{pesoTotal.toFixed(2)} <small>KG</small></strong>
          </div>
        </article>

        <article className="summary-card">
          <div className="summary-icon orange">🚚</div>
          <div>
            <span>Estado de entrega</span>
            <strong className="ready">Pendiente</strong>
          </div>
        </article>
      </section>

      <section className="scan-panel">
        <div className="section-heading">
          <div>
            <h3>Escaneo de mercancía</h3>
            <p>Utiliza el lector de códigos de tu Zebra.</p>
          </div>
          <span className="scan-label">LECTOR LISTO</span>
        </div>

        <div className="scan-area">
          <div className="scan-symbol">▥</div>
          <div className="scan-input-area">
            <strong>Escanea el marbete del producto</strong>
            <input
              ref={inputRef}
              type="text"
              value={marbete}
              onChange={(evento) => {
  const valor = evento.target.value
  setMarbete(valor)

  if (valor.length < 40) {
    buscarProductos(valor)
  } else {
    setResultadosBusqueda([])
  }
}}
              onKeyDown={manejarTecla}
              placeholder="Esperando código del lector..."
              autoComplete="off"
              autoCapitalize="off"
            />
            <p>Al terminar la lectura, el producto se registrará automáticamente.</p>
          </div>
          {resultadosBusqueda.length > 0 && (
  <div className="resultados-busqueda" ref={resultadosBusquedaRef}>
    <div className="busqueda-encabezado">
  <strong>PRODUCTOS ENCONTRADOS</strong>
  <button
    type="button"
    onClick={() => {
      setResultadosBusqueda([])
      setMarbete('')
      inputRef.current?.focus()
    }}
  >
    CERRAR ✕
  </button>
</div>
    {resultadosBusqueda.map((producto, index) => (
      <button
  key={producto.codigo}
  type="button"
  className={indiceBusqueda === index ? 'producto-resaltado' : ''}
  onMouseEnter={() => setIndiceBusqueda(index)}
  onClick={() => seleccionarProductoBusqueda(producto)}
>
    <strong>{producto.nombre}</strong>
        <span>Código: {producto.codigo}</span>
      </button>
    ))}
  </div>
)}
        </div>

       <div className={`scan-message ${mensaje.tipo}`} role="status">
  {mensaje.producto && (
    <strong className="scan-product-name">{mensaje.producto}</strong>
  )}
  <span className="scan-message-text">{mensaje.texto}</span>
</div>
        <div className="acciones-productos">
  <button
    type="button"
    onClick={() => setMostrarAgregarProducto(true)}
  >
    + AGREGAR PRODUCTO
  </button>
</div>
      </section>

      <section className="inventory-panel">
        <div className="section-heading">
          <div>
            <h3>Mercancía registrada</h3>
            <p>Detalle de los productos de esta entrega.</p>
          </div>
          <span className="count">{productos.length} registros</span>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
  <tr>
    <th>SELECCIONAR</th>
    <th>CÓDIGO SUCURSAL</th>
    <th>NOMBRE DEL PRODUCTO</th>
    <th className="right">PESO (KG)</th>
  </tr>
</thead>
            <tbody>
              {productos.length === 0 ? (
                <tr>
                  <td colSpan="4" className="empty">
                    <div className="empty-icon">📋</div>
                    <strong>Sin mercancía registrada</strong>
                    <p>Escanea el primer producto para comenzar.</p>
                  </td>
                </tr>
              ) : (
                productos.map((producto, index) => (
                  <tr
  key={`${producto.marbete}-${index}`}
  className={productoSeleccionado === index ? 'fila-seleccionada' : ''}
>
  <td>
    <input
      type="radio"
      name="productoSeleccionado"
      checked={productoSeleccionado === index}
      onChange={() => setProductoSeleccionado(index)}
    />
  </td>
  <td>{producto.codigoSucursal}</td>
  <td>{producto.nombre}</td>
  <td className="right">{producto.peso.toFixed(2)}</td>
</tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>HU: almacenamiento interno en Excel</span>
          <strong>Total: {pesoTotal.toFixed(2)} KG</strong>
        </div>
      </section>
      


      <section className="actions">
        <div>
          <h3>Finalizar entrega</h3>
          <p>El cliente se solicitará al preparar el documento.</p>
        </div>
        <button
  type="button"
  disabled={productoSeleccionado === null}
  onClick={eliminarProductoSeleccionado}
>
  ELIMINAR SELECCIONADO
</button>

<button
  type="button"
  disabled={productos.length === 0}
  onClick={() => setMostrarConfirmarLimpieza(true)}
>
  LIMPIAR TODO
</button>
<button
  type="button"
  disabled={productos.length === 0}
  onClick={() => setMostrarResumen(true)}
>
  RESUMEN
</button>
        <button
  type="button"
  disabled={productos.length === 0}
  onClick={abrirFormularioEntrega}
>
          <span>▣</span> PREPARAR E IMPRIMIR ENTREGA
        </button>
      </section>

      <footer>
        ENTREGA DE MERCANCÍA · CONTROL DE INVENTARIO
      </footer>
    </main>
    {mostrarFormulario && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>Preparar entrega</h3>
      <p>Ingresa los datos para generar el ticket y el Excel.</p>

      <label>Nombre del cliente o repartidor</label>

      <input
        type="text"
        value={cliente}
        onChange={(evento) => setCliente(evento.target.value)}
        onKeyDown={(evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault()
    generarExcelEntrega()
  }
}}
        placeholder="Escribe el nombre aquí..."
        autoFocus
      />
<datalist id="clientes-recientes">
  {clientesRecientes.map((nombreGuardado) => (
    <option key={nombreGuardado} value={nombreGuardado} />
  ))}
</datalist>
      <div className="modal-actions">
        <button
          type="button"
          className="modal-cancelar"
          onClick={() => setMostrarFormulario(false)}
        >
          CANCELAR
        </button>

        <button
          type="button"
          className="modal-aceptar"
          onClick={generarExcelEntrega}
        >
          ACEPTAR
        </button>
      </div>
    </div>
  </div>
)}
{mostrarCapturaManual && productoManual && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>Captura manual de producto</h3>

      <p><strong>Producto:</strong> {productoManual.nombre}</p>
      <p><strong>Código:</strong> {productoManual.codigoSucursal}</p>

      <label>Peso en kilogramos (KG)</label>

      <input
        type="number"
        min="0.01"
        step="0.01"
        value={pesoManual}
        onChange={(evento) => setPesoManual(evento.target.value)}
        placeholder="Ejemplo: 25.50"
        onKeyDown={(evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault()
    registrarCapturaManual()
  }
}}
        autoFocus
      />

      <div className="modal-actions">
        <button
          type="button"
          className="modal-cancelar"
          onClick={() => {
            setMostrarCapturaManual(false)
            setProductoManual(null)
            setPesoManual('')
            inputRef.current?.focus()
          }}
        >
          CANCELAR
        </button>

        <button
          type="button"
          className="modal-aceptar"
          onClick={registrarCapturaManual}
        >
          REGISTRAR
        </button>
      </div>
    </div>
  </div>
)}
{mostrarConfirmarLimpieza && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>¿Limpiar toda la entrega?</h3>

      <p>
        Se eliminarán todos los productos registrados.
        Esta acción no se puede deshacer.
      </p>

      <div className="modal-actions">
        <button
          type="button"
          className="modal-cancelar"
          onClick={() => setMostrarConfirmarLimpieza(false)}
        >
          CANCELAR
        </button>

        <button
          type="button"
          className="modal-aceptar"
          onClick={limpiarTodaLaEntrega}
        >
          SÍ, LIMPIAR TODO
        </button>
      </div>
    </div>
  </div>
)}
{mostrarResumen && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>RESUMEN DE LA ENTREGA</h3>

      <p>Productos agrupados por código y nombre.</p>

      <div className="tabla-contenedor">
        <table>
          <thead>
            <tr>
              <th>PRODUCTO</th>
              <th>CAJAS</th>
              <th>PESO (KG)</th>
            </tr>
          </thead>

          <tbody>
            {resumenProductos.map((producto, index) => (
              <tr key={`${producto.codigoSucursal}-${index}`}>
                <td>
                  <strong>{producto.nombre}</strong>
                  <br />
                  <small>{producto.codigoSucursal}</small>
                  {producto.capturasManuales > 0 && (
                    <>
                      <br />
                      <small>Capturas manuales: {producto.capturasManuales}</small>
                    </>
                  )}
                </td>

                <td>{producto.cajas}</td>

                <td>{producto.peso.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <th>TOTAL</th>
              <th>{totalCajasResumen}</th>
              <th>{pesoTotal.toFixed(2)} KG</th>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="modal-actions">
        <button
          type="button"
          className="modal-aceptar"
          onClick={() => setMostrarResumen(false)}
        >
          CERRAR
        </button>
      </div>
    </div>
  </div>
)}
{mostrarAgregarProducto && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>AGREGAR PRODUCTO NUEVO</h3>

      <p>
        Registra un código que todavía no exista en los catálogos.
      </p>

      <label>Código del producto</label>

      <input
        type="text"
        value={nuevoCodigo}
        onChange={(evento) => setNuevoCodigo(evento.target.value)}
        placeholder="Escribe el código..."
        autoComplete="off"
      />

      <label>Nombre del producto</label>

      <input
        type="text"
        value={nuevoNombre}
        onChange={(evento) => setNuevoNombre(evento.target.value)}
        placeholder="Escribe el nombre..."
        autoComplete="off"
      />

      <div className="modal-actions">
        <button
          type="button"
          className="modal-cancelar"
          onClick={() => {
            setMostrarAgregarProducto(false)
            setNuevoCodigo('')
            setNuevoNombre('')
          }}
        >
          CANCELAR
        </button>

        <button
          type="button"
          className="modal-aceptar"
          onClick={guardarNuevoProducto}
        >
          GUARDAR PRODUCTO
        </button>
      </div>
    </div>
  </div>
)}
    </>
  )
}


export default App
