import * as XLSX from 'xlsx'

export function exportarExcel(productos, cliente) {
  const fecha = new Date()

  const dia = String(fecha.getDate()).padStart(2, '0')
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const anio = fecha.getFullYear()

  const fechaArchivo = `${dia}-${mes}-${anio}`

  const tiposManuales = [
    'sucursal_manual',
    'catalogo_manual',
    'nuevo_manual',
  ]

  const esManual = (producto) =>
    tiposManuales.includes(producto.tipoRegistro)

  const cajasEscaneadas = productos.filter(
    (producto) => !esManual(producto),
  ).length

  const capturasManuales = productos.filter(
    (producto) => esManual(producto),
  ).length

  const pesoTotal = productos.reduce(
    (total, producto) => total + Number(producto.peso || 0),
    0,
  )

  const detalle = productos.map((producto, index) => ({
    'No.': index + 1,
    'Código sucursal': producto.codigoSucursal,
    'Nombre del producto': producto.nombre,
    'Peso (KG)': Number(producto.peso || 0),
    'HU': producto.hu || '',
    'Marbete': producto.marbete || '',
    'Tipo de registro': esManual(producto)
      ? 'Captura manual'
      : 'Marbete escaneado',
  }))

  const resumen = [
    { Concepto: 'Cliente / Repartidor', Información: cliente },
    { Concepto: 'Fecha de entrega', Información: fechaArchivo },
    { Concepto: 'Productos registrados', Información: productos.length },
    { Concepto: 'Cajas escaneadas', Información: cajasEscaneadas },
    { Concepto: 'Capturas manuales', Información: capturasManuales },
    { Concepto: 'Peso total (KG)', Información: Number(pesoTotal.toFixed(2)) },
  ]

  const libro = XLSX.utils.book_new()

  const hojaResumen = XLSX.utils.json_to_sheet(resumen)
  const hojaDetalle = XLSX.utils.json_to_sheet(detalle)

  XLSX.utils.book_append_sheet(libro, hojaResumen, 'Resumen')
  XLSX.utils.book_append_sheet(libro, hojaDetalle, 'Detalle')

  const nombreSeguro = cliente
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')

  XLSX.writeFile(
    libro,
    `Entrega_${fechaArchivo}_${nombreSeguro}.xlsx`,
  )
}
