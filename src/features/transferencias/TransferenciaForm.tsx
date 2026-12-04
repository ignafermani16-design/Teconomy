import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import type { Transferencia } from '../../core/models'
import { hoyISO } from '../../shared/fechas'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { aNumero, montoParaCampo } from '../../shared/format'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useTransferenciasStore } from './transferenciasStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z
  .object({
    origenId: z.string().min(1, 'Elegí la cuenta de origen'),
    destinoId: z.string().min(1, 'Elegí la cuenta de destino'),
    monto: z
      .string()
      .min(1, 'Ingresá un monto')
      .refine((v) => !Number.isNaN(aNumero(v)) && aNumero(v) > 0, 'El monto debe ser mayor a 0'),
    fecha: z.string().min(1, 'Elegí una fecha'),
    descripcion: z.string().optional(),
  })
  .refine((v) => !v.origenId || !v.destinoId || v.origenId !== v.destinoId, {
    message: 'Tiene que ser una cuenta distinta a la de origen',
    path: ['destinoId'],
  })

type FormValues = z.infer<typeof schema>

interface Props {
  inicial?: Transferencia // si viene, el formulario edita esa transferencia
  onTerminar?: () => void
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function TransferenciaForm({ inicial, onTerminar, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const agregar = useTransferenciasStore((s) => s.agregar)
  const actualizar = useTransferenciasStore((s) => s.actualizar)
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
          origenId: inicial.origenId,
          destinoId: inicial.destinoId,
          monto: montoParaCampo(inicial.monto),
          fecha: inicial.fecha,
          descripcion: inicial.descripcion,
        }
      : { origenId: '', destinoId: '', monto: '', fecha: hoyISO(), descripcion: '' },
  })

  if (cuentas.length < 2) {
    return (
      <Alert
        severity="info"
        action={
          <Button color="inherit" size="small" component={RouterLink} to="/cuentas">
            Ir a Cuentas
          </Button>
        }
      >
        Para transferir necesitás al menos dos cuentas.
      </Alert>
    )
  }

  const onSubmit = (v: FormValues) => {
    if (ocupado()) return
    const datos = {
      origenId: v.origenId,
      destinoId: v.destinoId,
      monto: aNumero(v.monto),
      fecha: v.fecha,
      descripcion: v.descripcion ?? '',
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
    reset({ origenId: v.origenId, destinoId: v.destinoId, monto: '', fecha: v.fecha, descripcion: '' })
  }

  const selectorCuenta = (name: 'origenId' | 'destinoId', label: string) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          select
          label={label}
          size={tam}
          sx={{ width: ancho(190) }}
          {...field}
          error={!!errors[name]}
          helperText={errors[name]?.message}
        >
          {cuentas.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.nombre}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )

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
        {selectorCuenta('origenId', 'Desde')}
        {selectorCuenta('destinoId', 'Hacia')}

        <CampoMonto
          label="Monto"
          size={tam}
          sx={{ width: ancho(140) }}
          {...register('monto')}
          error={!!errors.monto}
          helperText={errors.monto?.message}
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
            Transferir
          </BotonGuardar>
        )}
      </Stack>
    </Paper>
  )
}
