import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import { CATEGORIAS_GASTO, type Gasto } from '../../core/models'
import { useAvisos } from '../../core/avisos'
import { aNumero, montoParaCampo, moneda } from '../../shared/format'
import { repartirEnCuotas } from '../../shared/fechas'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useGastosStore } from './gastosStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z.object({
  monto: z
    .string()
    .min(1, 'Ingresá un monto')
    .refine((v) => !Number.isNaN(aNumero(v)) && aNumero(v) > 0, 'El monto debe ser mayor a 0'),
  categoria: z.string().min(1, 'Elegí una categoría'),
  cuentaId: z.string().min(1, 'Elegí una cuenta'),
  fecha: z.string().min(1, 'Elegí una fecha'),
  descripcion: z.string().optional(),
  cuotas: z.string(),
})

type FormValues = z.infer<typeof schema>

const OPCIONES_CUOTAS = [1, 2, 3, 6, 9, 12, 18, 24]

const hoy = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD en hora local

interface Props {
  inicial?: Gasto // si viene, el formulario edita ese gasto en lugar de crear uno nuevo
  onTerminar?: () => void
  simple?: boolean // versión corta para la pantalla de Inicio: una columna, campos grandes, sin cuotas
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function GastoForm({ inicial, onTerminar, simple = false, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const agregar = useGastosStore((s) => s.agregar)
  const agregarCuotas = useGastosStore((s) => s.agregarCuotas)
  const actualizar = useGastosStore((s) => s.actualizar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const editando = !!inicial
  const columna = editando || simple || dialogo
  const tam = columna ? 'medium' : 'small'
  const ancho = (n: number) => (columna ? '100%' : `${n / 16}rem`)

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: inicial
      ? {
          monto: montoParaCampo(inicial.monto),
          categoria: inicial.categoria,
          cuentaId: inicial.cuentaId,
          fecha: inicial.fecha,
          descripcion: inicial.descripcion,
          cuotas: '1',
        }
      : { monto: '', categoria: '', cuentaId: cuentas.length === 1 ? cuentas[0].id : '', fecha: hoy(), descripcion: '', cuotas: '1' },
  })

  const cuotas = Number(watch('cuotas'))
  const montoNum = aNumero(watch('monto') || '')
  const detalleCuotas =
    cuotas > 1 && montoNum > 0
      ? `${cuotas} cuotas de ${moneda.format(repartirEnCuotas(montoNum, cuotas)[0])}`
      : undefined

  if (cuentas.length === 0) {
    return (
      <Alert
        severity="info"
        action={
          <Button color="inherit" size={tam} component={RouterLink} to="/cuentas">
            Crear cuenta
          </Button>
        }
      >
        Para cargar gastos primero necesitás al menos una cuenta.
      </Alert>
    )
  }

  const onSubmit = (v: FormValues) => {
    if (ocupado()) return
    const datos = {
      monto: aNumero(v.monto),
      categoria: v.categoria,
      cuentaId: v.cuentaId,
      fecha: v.fecha,
      descripcion: v.descripcion ?? '',
    }
    if (inicial) {
      actualizar(inicial.id, datos)
      useAvisos.getState().informar('Cambios guardados.', undefined, 'exito')
      confirmar(() => onTerminar?.())
      return
    }
    if (Number(v.cuotas) > 1) agregarCuotas(datos, datos.monto, Number(v.cuotas))
    else agregar(datos)
    useAvisos.getState().informar('Gasto anotado.', undefined, 'exito')
    if (simple || dialogo) {
      confirmar(() => onTerminar?.())
      return
    }
    // Mantengo cuenta y fecha para cargar varios gastos seguidos
    confirmar()
    reset({
      monto: '',
      categoria: '',
      cuentaId: v.cuentaId,
      fecha: v.fecha,
      descripcion: '',
      cuotas: '1',
    })
  }

  return (
    <Paper
      component="form"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      sx={columna ? SIN_CAJA : { p: 2 }}
    >
      <Stack
        direction={columna ? 'column' : 'row'}
        spacing={2}
        useFlexGap
        sx={{ flexWrap: 'wrap' }}
      >
        <CampoMonto
          label={cuotas > 1 ? 'Monto total' : 'Monto'}
          size={tam}
          sx={{ width: ancho(140) }}
          {...register('monto')}
          error={!!errors.monto}
          helperText={errors.monto?.message ?? detalleCuotas}
        />

        {!(editando || simple) && (
          <Controller
            name="cuotas"
            control={control}
            render={({ field }) => (
              <TextField select label="Cuotas" size={tam} sx={{ width: ancho(130) }} {...field}>
                {OPCIONES_CUOTAS.map((n) => (
                  <MenuItem key={n} value={String(n)}>
                    {n === 1 ? 'Sin cuotas' : `${n} cuotas`}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        )}

        <Controller
          name="categoria"
          control={control}
          render={({ field }) => (
            <TextField
              select
              label="Categoría"
              size={tam}
              sx={{ width: ancho(180) }}
              {...field}
              error={!!errors.categoria}
              helperText={errors.categoria?.message}
            >
              {CATEGORIAS_GASTO.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
          )}
        />

        <Controller
          name="cuentaId"
          control={control}
          render={({ field }) => (
            <TextField
              select
              label="Cuenta"
              size={tam}
              sx={{ width: ancho(200) }}
              {...field}
              error={!!errors.cuentaId}
              helperText={errors.cuentaId?.message ?? '¿De dónde salió el dinero?'}
            >
              {cuentas.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nombre}
                </MenuItem>
              ))}
            </TextField>
          )}
        />

        <TextField
          label={cuotas > 1 ? 'Fecha 1ª cuota' : 'Fecha'}
          type="date"
          size={tam}
          sx={{ width: ancho(170) }}
          slotProps={{ inputLabel: { shrink: true } }}
          {...register('fecha')}
          error={!!errors.fecha}
          helperText={errors.fecha?.message}
        />

        <TextField
          label="Descripción"
          size={tam}
          sx={{ flexGrow: 1, minWidth: columna ? 0 : '12.5rem' }}
          {...register('descripcion')}
        />

        {columna ? (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button onClick={onTerminar} size="large">
              Cancelar
            </Button>
            <BotonGuardar hecho={hecho} size="large">
              {editando ? 'Guardar cambios' : 'Guardar'}
            </BotonGuardar>
          </Stack>
        ) : (
          <BotonGuardar hecho={hecho} sx={{ minHeight: 40 }}>
            Agregar
          </BotonGuardar>
        )}
      </Stack>
    </Paper>
  )
}
