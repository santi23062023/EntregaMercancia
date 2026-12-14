import * as XLSX from 'xlsx'

export function exportarExcel(productos, cliente) {
  const fecha = new Date()

  const dia = String(fecha.getDate()).padStart(2, '0')
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const anio = fecha.getFullYear()

  const fechaArchivo = `${dia}-${mes}-${anio}`

  const detalle = productos.map((producto, index) => ({
    'No.': index + 1,
    'Código sucursal': producto.codigoSucursal,
    'Nombre del producto': producto.nombre,
    'Peso (KG)': producto.peso,
    'HU': producto.hu,
    'Marbete': producto.marbete,
  }))

  const resumen = [
    { Concepto: 'Cliente / Repartidor', Información: cliente },
    { Concepto: 'Fecha de entrega', Información: fechaArchivo },
    { Concepto: 'Productos registrados', Información: productos.length },
    {
      Concepto: 'Peso total (KG)',
      Información: productos.reduce((total, producto) => total + producto.peso, 0),
    },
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
