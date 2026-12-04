import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import { useAvisos } from '../../core/avisos'
import { CATEGORIAS_INGRESO, type IngresoRecurrente } from '../../core/models'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { mesActual, aNumero, montoParaCampo } from '../../shared/format'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useIngresosFijosStore } from './ingresosFijosStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z.object({
  descripcion: z.string().trim().min(1, 'Poné un nombre (ej. Sueldo)'),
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
  inicial?: IngresoRecurrente // si viene, edita ese ingreso fijo
  onTerminar: () => void
}

// Formulario para cargar el sueldo (o cualquier ingreso que se repite todos los meses)
export default function IngresoFijoForm({ inicial, onTerminar }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const agregar = useIngresosFijosStore((s) => s.agregar)
  const actualizar = useIngresosFijosStore((s) => s.actualizar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const editando = !!inicial

  const {
    register,
    control,
    handleSubmit,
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
          descripcion: 'Sueldo',
          monto: '',
          categoria: 'Sueldo',
          cuentaId: cuentas.length === 1 ? cuentas[0].id : '',
          dia: '1',
          desde: `${mesActual()}-01`, // desde el 1° de este mes: si ya cobraste, se anota el de este mes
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
        Para cargar tu sueldo primero necesitás al menos una cuenta (donde te depositan).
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
      useAvisos.getState().informar('Cambios guardados. Los meses anteriores no se modificaron.', undefined, 'exito')
    } else {
      agregar(datos)
      useAvisos.getState().informar('Listo, se va a anotar solo cada mes.', undefined, 'exito')
    }
    confirmar(onTerminar)
  }

  return (
    <Paper component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={SIN_CAJA}>
      <Stack spacing={2}>
        <Typography color="text.secondary">
          {editando
            ? 'Si cambió tu sueldo, poné el monto nuevo. Se aplica a los próximos cobros: los meses que ya se anotaron quedan como estaban, así tu historial no cambia. Si el de este mes ya se anotó, corregilo desde la lista de ingresos.'
            : 'Cargalo una sola vez y se anota solo cada mes en tus ingresos.'}
        </Typography>

        <TextField
          label="Nombre"
          {...register('descripcion')}
          error={!!errors.descripcion}
          helperText={errors.descripcion?.message}
        />
        <CampoMonto
          label="Monto mensual"
          {...register('monto')}
          error={!!errors.monto}
          helperText={errors.monto?.message}
        />

        <Controller
          name="categoria"
          control={control}
          render={({ field }) => (
            <TextField select label="Categoría" {...field} error={!!errors.categoria} helperText={errors.categoria?.message}>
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
              label="¿En qué cuenta te depositan?"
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
          label="Día del mes en que cobrás"
          {...register('dia')}
          error={!!errors.dia}
          helperText={errors.dia?.message ?? 'Si el mes es más corto, se usa el último día.'}
        />

        <TextField
          label={editando ? 'Desde' : 'Empezar desde'}
          type="date"
          slotProps={{ inputLabel: { shrink: true } }}
          {...register('desde')}
          error={!!errors.desde}
          helperText={
            errors.desde?.message ??
            (editando
              ? 'Ojo: poner una fecha anterior anota los meses que falten desde ahí.'
              : 'Se anotan los cobros desde esta fecha hasta hoy, y después uno por mes.')
          }
        />

        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={onTerminar} size="large">
            Cancelar
          </Button>
          <BotonGuardar hecho={hecho} size="large">
            {editando ? 'Guardar cambios' : 'Guardar'}
          </BotonGuardar>
        </Stack>
      </Stack>
    </Paper>
  )
}
