import { Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { TIPOS_CUENTA, type Cuenta, type TipoCuenta } from '../../core/models'
import { aNumero, montoParaCampo } from '../../shared/format'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { useCuentasStore } from './cuentasStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá un nombre'),
  tipo: z.string().min(1, 'Elegí un tipo'),
  saldoInicial: z
    .string()
    .min(1, 'Ingresá un saldo (0 si arranca vacía)')
    .refine((v) => !Number.isNaN(aNumero(v)), 'Ingresá un número válido'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  inicial?: Cuenta // si viene, el formulario edita esa cuenta en lugar de crear una nueva
  onTerminar?: () => void
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function CuentaForm({ inicial, onTerminar, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const cuentas = useCuentasStore((s) => s.cuentas)
  const agregar = useCuentasStore((s) => s.agregar)
  const actualizar = useCuentasStore((s) => s.actualizar)
  const editando = !!inicial
  const columna = editando || dialogo
  const tam = columna ? 'medium' : 'small'
  const ancho = (n: number) => (columna ? '100%' : `${n / 16}rem`)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: inicial
      ? {
          nombre: inicial.nombre,
          tipo: inicial.tipo,
          saldoInicial: montoParaCampo(inicial.saldoInicial, true),
        }
      : { nombre: '', tipo: '', saldoInicial: '' },
  })

  const onSubmit = (v: FormValues) => {
    if (ocupado()) return
    const nombre = v.nombre.trim()
    const repetida = cuentas.some(
      (c) => c.id !== inicial?.id && c.nombre.toLowerCase() === nombre.toLowerCase(),
    )
    if (repetida) {
      setError('nombre', { message: 'Ya existe una cuenta con ese nombre' })
      return
    }
    const datos = { nombre, tipo: v.tipo as TipoCuenta, saldoInicial: aNumero(v.saldoInicial) }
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
    reset({ nombre: '', tipo: '', saldoInicial: '' })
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
          sx={{ flexGrow: 1, minWidth: columna ? 0 : '12.5rem' }}
          {...register('nombre')}
          error={!!errors.nombre}
          helperText={errors.nombre?.message}
        />

        <Controller
          name="tipo"
          control={control}
          render={({ field }) => (
            <TextField
              select
              label="Tipo"
              size={tam}
              sx={{ width: ancho(200) }}
              {...field}
              error={!!errors.tipo}
              helperText={errors.tipo?.message}
            >
              {TIPOS_CUENTA.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </TextField>
          )}
        />

        <CampoMonto
          label="Saldo inicial"
          size={tam}
          sx={{ width: ancho(170) }}
          negativo
          {...register('saldoInicial')}
          error={!!errors.saldoInicial}
          helperText={errors.saldoInicial?.message}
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
            Crear cuenta
          </BotonGuardar>
        )}
      </Stack>
    </Paper>
  )
}
