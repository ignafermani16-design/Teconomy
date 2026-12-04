import { fechaCorta } from '../../shared/dias'
import { Box, Chip, Stack, Typography } from '@mui/material'
import { hoyISO } from '../../shared/fechas'
import { moneda } from '../../shared/format'
import { useGastosConProyeccion } from '../recurrentes/proyeccion'


function Fila({ izq, der }: { izq: React.ReactNode; der: React.ReactNode }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 1, py: 0.5 }}>
      <Typography variant="body2" component="div" noWrap>
        {izq}
      </Typography>
      <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {der}
      </Typography>
    </Stack>
  )
}

// Cuotas con fecha futura y pagos que se repiten que todavía no se cobraron (próximos 45 días).
// Se usa en el panel de la derecha y, cuando el panel no se ve, en Inicio.
export default function ListaProximosPagos() {
  const { todos } = useGastosConProyeccion()
  const hoy = hoyISO()
  const dentroDe = (dias: number) => {
    const d = new Date()
    d.setDate(d.getDate() + dias)
    return d.toLocaleDateString('sv-SE')
  }
  const limite30 = dentroDe(30)
  const limite45 = dentroDe(45)
  const proximos = todos
    .filter((g) => g.fecha > hoy && g.fecha <= limite45)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
  const total30 = proximos.filter((g) => g.fecha <= limite30).reduce((acc, g) => acc + g.monto, 0)

  if (proximos.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No tenés pagos en los próximos 45 días. Las cuotas y los pagos que se repiten aparecen acá.
      </Typography>
    )
  }
  return (
    <>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        Próximos 30 días: <strong>{moneda.format(total30)}</strong>
      </Typography>
      {proximos.slice(0, 6).map((g) => (
        <Fila
          key={g.id}
          izq={
            <>
              <Box component="span" sx={{ color: 'text.secondary', mr: 1 }}>
                {fechaCorta(g.fecha)}
              </Box>
              {g.descripcion || g.categoria}
              {g.cuotaGrupo && (
                <Chip size="small" label={`${g.cuotaNro}/${g.cuotaTotal}`} sx={{ ml: 0.75, height: 18, fontSize: 11 }} />
              )}
            </>
          }
          der={moneda.format(g.monto)}
        />
      ))}
      {proximos.length > 6 && (
        <Typography variant="caption" color="text.secondary">
          y {proximos.length - 6} más
        </Typography>
      )}
    </>
  )
}
