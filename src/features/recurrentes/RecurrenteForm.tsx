import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import { CATEGORIAS_GASTO, type Recurrente } from '../../core/models'
import { hoyISO } from '../../shared/fechas'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { aNumero, montoParaCampo } from '../../shared/format'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useRecurrentesStore } from './recurrentesStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z.object({
  descripcion: z.string().trim().min(1, 'Poné un nombre (ej. Netflix)'),
  monto: z
    .string()
    .min(1, 'Ingresá un monto')
    .refine((v) => !Number.isNaN(aNumero(v)) && aNumero(v) > 0, 'El monto debe ser mayor a 0'),
  categoria: z.string().min(1, 'Elegí una categoría'),
  cuentaId: z.string().min(1, 'Elegí una cuenta'),
  dia: z
    .string()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 31, 'Un día entre 1 y 31'),
  desde: z.string().min(1, 'Elegí una fecha'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  inicial?: Recurrente // si viene, el formulario edita esa suscripción
  onTerminar?: () => void
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function RecurrenteForm({ inicial, onTerminar, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const agregar = useRecurrentesStore((s) => s.agregar)
  const actualizar = useRecurrentesStore((s) => s.actualizar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const editando = !!inicial
  const columna = editando || dialogo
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
          descripcion: inicial.descripcion,
          monto: montoParaCampo(inicial.monto),
          categoria: inicial.categoria,
          cuentaId: inicial.cuentaId,
          dia: String(inicial.dia),
          desde: inicial.desde,
        }
      : {
          descripcion: '',
          monto: '',
          categoria: '',
          cuentaId: cuentas.length === 1 ? cuentas[0].id : '',
          dia: String(new Date().getDate()),
          desde: hoyISO(),
        },
  })

  if (cuentas.length === 0) {
    return (
      <Alert
        severity="info"
        action={
          <Button color="inherit" size="small" component={RouterLink} to="/cuentas">
            Crear cuenta
          </Button>
        }
      >
        Para cargar pagos que se repiten primero necesitás al menos una cuenta.
      </Alert>
    )
  }

  const onSubmit = (v: FormValues) => {
    if (ocupado()) return
    const datos = {
      descripcion: v.descripcion.trim(),
      monto: aNumero(v.monto),
      categoria: v.categoria,
      cuentaId: v.cuentaId,
      dia: Number(v.dia),
      desde: v.desde,
      activa: inicial?.activa ?? true,
    }
    if (inicial) {
      actualizar(inicial.id, datos)
      confirmar(() => onTerminar?.())
      return
    }
    agregar(datos)
    if (dialogo) {
      confirmar(() => onTerminar?.())
      return
    }
    confirmar()
    reset({
      descripcion: '',
      monto: '',
      categoria: '',
      cuentaId: v.cuentaId,
      dia: String(new Date().getDate()),
      desde: hoyISO(),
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
        <TextField
          label="Nombre"
          size={tam}
          sx={{ width: ancho(180) }}
          {...register('descripcion')}
          error={!!errors.descripcion}
          helperText={errors.descripcion?.message}
        />
        <CampoMonto
          label="Monto mensual"
          size={tam}
          sx={{ width: ancho(160) }}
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
              sx={{ width: ancho(170) }}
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
              sx={{ width: ancho(190) }}
              {...field}
              error={!!errors.cuentaId}
              helperText={errors.cuentaId?.message}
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
          label="Día del mes"
          size={tam}
          sx={{ width: ancho(120) }}
          {...register('dia')}
          error={!!errors.dia}
          helperText={errors.dia?.message}
        />

        <TextField
          label="Desde"
          type="date"
          size={tam}
          sx={{ width: ancho(170) }}
          slotProps={{ inputLabel: { shrink: true } }}
          {...register('desde')}
          error={!!errors.desde}
          helperText={errors.desde?.message}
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
