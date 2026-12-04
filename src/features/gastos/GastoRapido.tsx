import { useMemo, useState } from 'react'
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useAvisos } from '../../core/avisos'
import { CATEGORIAS_GASTO } from '../../core/models'
import CampoMonto from '../../shared/CampoMonto'
import { hoyISO } from '../../shared/fechas'
import { aNumero } from '../../shared/format'
import { useCuentasStore } from '../cuentas/cuentasStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'
import { useGastosStore } from './gastosStore'

const CLAVE_CUENTA = 'teconomy-ultima-cuenta'
const CLAVE_CATEGORIA = 'teconomy-ultima-categoria'

const leer = (k: string) => {
  try {
    return localStorage.getItem(k) ?? ''
  } catch {
    return ''
  }
}
const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* no se recuerda */
  }
}

// Anotar un gasto en pocos segundos: monto, categoría y listo.
// Recuerda la última cuenta y categoría que usaste.
export default function GastoRapido({ onTerminar }: { onTerminar: () => void }) {
  const cuentas = useCuentasStore((s) => s.cuentas)
  const gastos = useGastosStore((s) => s.gastos)
  const agregar = useGastosStore((s) => s.agregar)

  // Categorías ordenadas por las que más usás
  const categorias = useMemo(() => {
    const cuenta = new Map<string, number>()
    for (const g of gastos) cuenta.set(g.categoria, (cuenta.get(g.categoria) ?? 0) + 1)
    return [...CATEGORIAS_GASTO].sort((a, b) => (cuenta.get(b) ?? 0) - (cuenta.get(a) ?? 0))
  }, [gastos])

  const cuentaInicial = () => {
    const ultima = leer(CLAVE_CUENTA)
    if (cuentas.some((c) => c.id === ultima)) return ultima
    return cuentas.length === 1 ? cuentas[0].id : ''
  }
  const categoriaInicial = () => {
    const ultima = leer(CLAVE_CATEGORIA)
    return categorias.includes(ultima) ? ultima : ''
  }

  const [monto, setMonto] = useState('')
  const [categoria, setCategoria] = useState(categoriaInicial)
  const [cuentaId, setCuentaId] = useState(cuentaInicial)
  const [descripcion, setDescripcion] = useState('')
  const [intento, setIntento] = useState(false)
  const { hecho, confirmar, ocupado } = useGuardado()

  if (cuentas.length === 0) {
    return (
      <Alert
        severity="info"
        action={
          <Button color="inherit" size="small" component={RouterLink} to="/cuentas" onClick={onTerminar}>
            Crear cuenta
          </Button>
        }
      >
        Para anotar un gasto primero necesitás al menos una cuenta.
      </Alert>
    )
  }

  const valor = aNumero(monto)
  const montoOk = monto !== '' && !Number.isNaN(valor) && valor > 0

  const guardarGasto = () => {
    if (ocupado()) return
    setIntento(true)
    if (!montoOk || !categoria || !cuentaId) return
    agregar({ monto: valor, categoria, cuentaId, fecha: hoyISO(), descripcion: descripcion.trim() })
    guardar(CLAVE_CUENTA, cuentaId)
    guardar(CLAVE_CATEGORIA, categoria)
    useAvisos.getState().informar('Gasto anotado.', undefined, 'exito')
    confirmar(onTerminar)
  }

  return (
    <Stack
      component="form"
      spacing={2}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        guardarGasto()
      }}
    >
      <CampoMonto
        label="¿Cuánto gastaste?"
        autoFocus
        value={monto}
        onChange={(e) => setMonto(e.target.value)}
        error={intento && !montoOk}
        helperText={intento && !montoOk ? 'Ingresá un monto mayor a 0' : undefined}
      />
      <TextField
        select
        label="¿En qué?"
        value={categoria}
        onChange={(e) => setCategoria(e.target.value)}
        error={intento && !categoria}
        helperText={intento && !categoria ? 'Elegí una categoría' : undefined}
      >
        {categorias.map((c) => (
          <MenuItem key={c} value={c}>
            {c}
          </MenuItem>
        ))}
      </TextField>
      {cuentas.length > 1 && (
        <TextField
          select
          label="¿Con qué cuenta?"
          value={cuentaId}
          onChange={(e) => setCuentaId(e.target.value)}
          error={intento && !cuentaId}
          helperText={intento && !cuentaId ? 'Elegí una cuenta' : undefined}
        >
          {cuentas.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.nombre}
            </MenuItem>
          ))}
        </TextField>
      )}
      <TextField
        label="Detalle (opcional)"
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button onClick={onTerminar} size="large">
          Cancelar
        </Button>
        <BotonGuardar hecho={hecho} size="large">
          Guardar
        </BotonGuardar>
      </Stack>
    </Stack>
  )
}
