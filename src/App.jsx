
import { useEffect, useRef, useState } from 'react'
import { exportarExcel } from './utils/exportarExcel'
import './App.css'
import { procesarMarbete } from './utils/procesarMarbete'

function App() {
  const [productos, setProductos] = useState([])
  const [marbete, setMarbete] = useState('')
  const [cliente, setCliente] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [mensaje, setMensaje] = useState({
    texto: 'Esperando lectura del producto.',
    tipo: 'info',
  })

  const inputRef = useRef(null)

  const pesoTotal = productos.reduce(
    (total, producto) => total + producto.peso,
    0,
  )

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function registrarProducto() {
    const lectura = marbete.trim()

    if (!lectura) return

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
      texto: `${nuevoProducto.nombre} registrado correctamente.`,
      tipo: 'success',
    })

    setMarbete('')
    inputRef.current?.focus()
  }

  function manejarTecla(evento) {
    if (evento.key === 'Enter') {
      evento.preventDefault()
      registrarProducto()
    }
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
      <div class="logo">LOGO DE LA EMPRESA</div>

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
            height: 65px;
            border: 1px dashed #777;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 12px;
            font-weight: bold;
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
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">EM</div>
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

      <section className="welcome">
        <div>
          <span className="eyebrow">CONTROL DE INVENTARIO</span>
          <h2>Registro de mercancía</h2>
          <p>
            Escanea los productos y prepara la entrega
            correspondiente al repartidor.
          </p>
        </div>
        <div className="welcome-icon">📦</div>
      </section>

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
              onChange={(evento) => setMarbete(evento.target.value)}
              onKeyDown={manejarTecla}
              placeholder="Esperando código del lector..."
              autoComplete="off"
              autoCapitalize="off"
            />
            <p>Al terminar la lectura, el producto se registrará automáticamente.</p>
          </div>
        </div>

        <div className={`scan-message ${mensaje.tipo}`} role="status">
          {mensaje.texto}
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
                <th>CÓDIGO SUCURSAL</th>
                <th>NOMBRE DEL PRODUCTO</th>
                <th className="right">PESO (KG)</th>
              </tr>
            </thead>
            <tbody>
              {productos.length === 0 ? (
                <tr>
                  <td colSpan="3" className="empty">
                    <div className="empty-icon">📋</div>
                    <strong>Sin mercancía registrada</strong>
                    <p>Escanea el primer producto para comenzar.</p>
                  </td>
                </tr>
              ) : (
                productos.map((producto, index) => (
                  <tr key={`${producto.marbete}-${index}`}>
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
        placeholder="Escribe el nombre aquí..."
        autoFocus
      />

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
    </>
  )
}


export default App
