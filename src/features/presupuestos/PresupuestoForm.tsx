import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { CATEGORIAS_GASTO, type Presupuesto } from '../../core/models'
import { aNumero, montoParaCampo } from '../../shared/format'
import CampoMonto from '../../shared/CampoMonto'
import { SIN_CAJA } from '../../shared/estilos'
import { usePresupuestosStore } from './presupuestosStore'
import BotonGuardar, { useGuardado } from '../../shared/BotonGuardar'

const schema = z.object({
  categoria: z.string().min(1, 'Elegí una categoría'),
  limite: z
    .string()
    .min(1, 'Ingresá un límite')
    .refine((v) => !Number.isNaN(aNumero(v)) && aNumero(v) > 0, 'El límite debe ser mayor a 0'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  inicial?: Presupuesto // si viene, el formulario edita ese presupuesto en lugar de crear uno nuevo
  onTerminar?: () => void
  dialogo?: boolean // se muestra dentro de una ventana para crear uno nuevo
}

export default function PresupuestoForm({ inicial, onTerminar, dialogo = false }: Props) {
  const { hecho, confirmar, ocupado } = useGuardado()
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const agregar = usePresupuestosStore((s) => s.agregar)
  const actualizar = usePresupuestosStore((s) => s.actualizar)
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
      ? { categoria: inicial.categoria, limite: montoParaCampo(inicial.limite) }
      : { categoria: '', limite: '' },
  })

  // Una categoría solo puede tener un presupuesto (al editar, se permite la propia)
  const usadas = new Set(presupuestos.map((p) => p.categoria))
  const disponibles = CATEGORIAS_GASTO.filter((c) => !usadas.has(c) || c === inicial?.categoria)

  if (!editando && disponibles.length === 0) {
    return <Alert severity="info">Ya definiste un límite para todas las categorías.</Alert>
  }

  const onSubmit = (v: FormValues) => {
    if (ocupado()) return
    const datos = { categoria: v.categoria, limite: aNumero(v.limite) }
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
    reset({ categoria: '', limite: '' })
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
        <Controller
          name="categoria"
          control={control}
          render={({ field }) => (
            <TextField
              select
              label="Categoría"
              size={tam}
              sx={{ width: ancho(220) }}
              {...field}
              error={!!errors.categoria}
              helperText={errors.categoria?.message}
            >
              {disponibles.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
          )}
        />

        <CampoMonto
          label="Límite mensual"
          size={tam}
          sx={{ width: ancho(180) }}
          {...register('limite')}
          error={!!errors.limite}
          helperText={errors.limite?.message}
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
            Crear límite
          </BotonGuardar>
        )}
      </Stack>
    </Paper>
  )
}
