import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import { CATEGORIAS_INGRESO, type Ingreso } from '../../core/models'
import { useAvisos } from '../../core/avisos'
import { aNumero, montoParaCampo } from '../../shared/format'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useIngresosStore } from './ingresosStore'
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
})

type FormValues = z.infer<typeof schema>

const hoy = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD en hora local

interface Props {
  inicial?: Ingreso // si viene, el formulario edita ese ingreso en lugar de crear uno nuevo
  onTerminar?: () => void
  simple?: boolean // versión corta para la pantalla de Inicio: una columna, campos grandes, sin cuotas
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function IngresoForm({ inicial, onTerminar, simple = false, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const agregar = useIngresosStore((s) => s.agregar)
  const actualizar = useIngresosStore((s) => s.actualizar)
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
        }
      : { monto: '', categoria: '', cuentaId: cuentas.length === 1 ? cuentas[0].id : '', fecha: hoy(), descripcion: '' },
  })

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
        Para cargar ingresos primero necesitás al menos una cuenta.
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
    agregar(datos)
    useAvisos.getState().informar('Ingreso anotado.', undefined, 'exito')
    if (simple || dialogo) {
      confirmar(() => onTerminar?.())
      return
    }
    // Mantengo cuenta y fecha para cargar varios ingresos seguidos
    confirmar()
    reset({ monto: '', categoria: '', cuentaId: v.cuentaId, fecha: v.fecha, descripcion: '' })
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
          label="Monto"
          size={tam}
          sx={{ width: ancho(140) }}
          {...register('monto')}
          error={!!errors.monto}
          helperText={errors.monto?.message}
        />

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
              {CATEGORIAS_INGRESO.map((c) => (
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
              helperText={errors.cuentaId?.message ?? '¿Dónde entró el dinero?'}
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
          label="Fecha"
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
