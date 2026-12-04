import type { ChangeEvent } from 'react'
import { InputAdornment, TextField, type TextFieldProps } from '@mui/material'
import { formatearMontoInput } from './format'

type Props = Omit<TextFieldProps, 'onChange' | 'type'> & {
  onChange: (e: ChangeEvent<HTMLInputElement>) => unknown
  negativo?: boolean // permite un "-" al principio (saldos)
}

// Campo de plata: lleva "$", pone los puntos de miles mientras escribís y abre el teclado numérico en el celular.
// Se usa igual que un TextField: <CampoMonto label="Monto" {...register('monto')} />
export default function CampoMonto({ onChange, negativo = false, slotProps, ...resto }: Props) {
  return (
    <TextField
      {...resto}
      onChange={(e) => {
        const input = e.target as HTMLInputElement
        input.value = formatearMontoInput(input.value, negativo)
        void onChange(e as ChangeEvent<HTMLInputElement>)
      }}
      slotProps={{
        ...slotProps,
        input: {
          startAdornment: <InputAdornment position="start">$</InputAdornment>,
        },
        htmlInput: { inputMode: negativo ? 'text' : 'decimal', autoComplete: 'off' },
      }}
    />
  )
}
