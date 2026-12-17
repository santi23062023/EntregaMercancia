import catalogo from '../data/catalogo.json'

import catalogoManuales from '../data/catalogo-manuales.json'

const buscarMaterial = (codigo) =>
  catalogo.base.find((item) => item.material === String(codigo))

export function buscarProductoManual(codigo) {
  const producto = catalogoManuales.productos.find(
    (item) => item.material === String(codigo).trim(),
  )

  if (!producto) return null

  return {
    codigo: producto.material,
    nombre: producto.producto,
  }
}

export function buscarProductoPorCodigo(codigo) {
  const material = buscarMaterial(codigo)

  if (!material) return null

  return {
    codigoSucursal: material.material,
    nombre: material.producto,
    unidadBase: material.unidadBase,
    unidadValoracion: material.unidadValoracion,
  }
}

const buscarEquivalencia = (codigo) =>
  catalogo.equivalencias.find(
    (item) => item.codigoOriginal === String(codigo),
  )

function extraerCodigo(marbete) {
  const a = marbete
  const n = a.length

  if (n === 1 || n === 2) return ''

  if (n === 13) {
    if (a.substring(0, 1) === '7') return a
    if (a.substring(0, 1) === '2') return a.substring(0, 7)
    return a.substring(0, 8)
  }

  if (n === 14) return a.substring(0, 7)

  if (n === 16) {
    return a.substring(0, 1) === '.'
      ? a.substring(3, 16)
      : a.substring(4, 8)
  }

  if (n === 17) {
    return a.substring(0, 1) === '.'
      ? a.substring(4, 17)
      : ''
  }

  if (n === 20) return a.substring(0, 7)
  if (n === 23) return a.substring(0, 4)
  if (n === 26) return a.substring(18, 23)

  if (n === 27 || n === 29) {
    return a.substring(5, 6) === '.'
      ? a.substring(18, 23)
      : a.substring(0, 8)
  }

  if (n === 31 || n === 39) return a.substring(4, 8)

  if (n === 41 || n === 42) return a.substring(2, 7)
  if (n === 44) return a.substring(36, 44)
  if (n === 46) return a.substring(10, 15)

  return a.substring(0, 8)
}

function extraerPeso(marbete, codigo, material) {
  const a = marbete
  const n = a.length
  const numero = (inicio, cantidad) =>
    Number(a.substring(inicio, inicio + cantidad))

  if (n === 0) return null
  if (n === 1 || n === 2) return Number(a)

  if (n === 13) {
    if (a.substring(0, 1) === '7') return 1
    if (a.substring(0, 1) === '2') return numero(7, 5) / 1000
    return numero(8, 4) / 100
  }

  if (n === 14) {
    if (material?.unidadBase?.length === 3) {
      return numero(12, 2) === 0 ? 1 : numero(12, 2)
    }
    return numero(7, 1) === 0
      ? numero(8, 4) / 100
      : numero(7, 4) / 100
  }

  if (n === 16) {
    return a.substring(0, 1) === '.'
      ? numero(1, 1)
      : numero(12, 4) / 100
  }

  if (n === 17) return numero(1, 2)

  if (n === 20) {
    return material?.unidadBase?.length === 2
      ? numero(7, 4) / 100
      : numero(11, 2)
  }

  if (n === 23) return numero(12, 4) / 100
  if (n === 26) return numero(3, 5)

  if (n === 27 || n === 29) {
    return a.substring(5, 6) === '.'
      ? numero(3, 5)
      : numero(14, 4) / 100
  }

  if (n === 31) return numero(10, 5) / 100
  if (n === 39) return numero(15, 5) / 100
  if (n === 40) return numero(14, 6) / 100
  if (n === 41) return numero(25, 3) / 100
  if (n === 42) return numero(23, 6) / 100
  if (n === 44) return numero(28, 6) / 100

  if (n === 46) return numero(23, 3) * 0.0453592
  if (n === 52) return numero(21, 5)

  return null
}

export function procesarMarbete(valor) {
  const marbete = String(valor ?? '').trim().replace(/\s/g, '')

  if (!marbete) {
    return { ok: false, mensaje: 'El marbete está vacío.' }
  }

  const codigo = extraerCodigo(marbete)

  if (!codigo) {
    return {
      ok: false,
      mensaje: 'No se pudo identificar el código del marbete.',
    }
  }

  const equivalencia = buscarEquivalencia(codigo)
  const codigoSucursal = equivalencia?.codigoSucursal || codigo

  // Se respeta el orden de búsqueda de Excel:
  // primero se utiliza el código de sucursal en la hoja Base.
  const material = buscarMaterial(codigoSucursal)
  const producto = material?.producto || ''

  if (!producto) {
    return {
      ok: false,
      mensaje: `El código ${codigoSucursal} no existe en el catálogo.`,
    }
  }

  const peso = extraerPeso(marbete, codigo, material)

  if (peso === null || !Number.isFinite(peso) || peso <= 0) {
    return {
      ok: false,
      mensaje: 'El marbete no contiene un peso válido.',
    }
  }

  const hu = marbete.length === 40
    ? marbete.substring(20, 29)
    : ''

  return {
    ok: true,
    producto: {
      marbete,
      codigo,
      codigoSucursal,
      nombre: producto,
      peso: Number(peso.toFixed(2)),
      hu,
      unidadBase: material.unidadBase,
      unidadValoracion: material.unidadValoracion,
    },
  }
}
