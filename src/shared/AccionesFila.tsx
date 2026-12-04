import { useState } from 'react'
import { Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Tooltip } from '@mui/material'
import { useAccesibilidad } from './accesibilidadContext'
import { ANCHO_MIN_PANEL, useAjustes } from './ajustesStore'
import { IconoEditar, IconoEliminar, IconoMasOpciones } from './Iconos'

interface Props {
  onEditar: () => void
  onEliminar: () => void
  eliminarDeshabilitado?: boolean
  ayudaEliminar?: string // por qué no se puede eliminar
  compacta?: boolean // celular: un solo botón ⋮ (la tarjeta entera abre la edición) para que la tarjeta ocupe menos
}

const tactil = { minHeight: 36, px: 1.25, whiteSpace: 'nowrap' }

// "Editar" a la vista; "Eliminar" dentro del menú "Más" para no llenar la tabla de botones rojos
export default function AccionesFila({ onEditar, onEliminar, eliminarDeshabilitado, ayudaEliminar, compacta }: Props) {
  const [ancla, setAncla] = useState<HTMLElement | null>(null)
  const { escala } = useAccesibilidad()
  const panelVisible = useAjustes((a) => a.panelVisible)
  // pantallas medianas con el panel de resumen abierto: la tabla queda angosta, solo íconos
  const compacto = panelVisible
    ? {
        [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px) and (max-width: 1399px)`]: {
          '& .etq': { display: 'none' },
          '& .MuiButton-startIcon': { m: 0 },
          '& .MuiButton-root': { minWidth: 44 },
        },
      }
    : {}
  const soloIcono = escala === 'muygrande' // con letra muy grande no entra el texto "Más"

  const menu = (
    <Menu anchorEl={ancla} open={!!ancla} onClose={() => setAncla(null)}>
      {compacta && (
        <MenuItem
          onClick={() => {
            setAncla(null)
            onEditar()
          }}
          sx={{ minHeight: 44 }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <IconoEditar fontSize="small" />
          </ListItemIcon>
          <ListItemText>Editar</ListItemText>
        </MenuItem>
      )}
      <Tooltip title={eliminarDeshabilitado ? (ayudaEliminar ?? '') : ''} placement="left">
        <span>
          <MenuItem
            disabled={eliminarDeshabilitado}
            onClick={() => {
              setAncla(null)
              onEliminar()
            }}
            sx={{ color: 'error.main', minHeight: 44 }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <IconoEliminar fontSize="small" />
            </ListItemIcon>
            <ListItemText>Eliminar</ListItemText>
          </MenuItem>
        </span>
      </Tooltip>
    </Menu>
  )

  if (compacta) {
    return (
      <>
        <IconButton aria-label="Más opciones" aria-haspopup="menu" aria-expanded={!!ancla} onClick={(e) => setAncla(e.currentTarget)} sx={{ color: 'text.secondary' }}>
          <IconoMasOpciones />
        </IconButton>
        {menu}
      </>
    )
  }

  return (
    <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'center', ...compacto }}>
      <Button size="small" aria-label="Editar" startIcon={<IconoEditar />} onClick={onEditar} sx={tactil}>
        <span className="etq">Editar</span>
      </Button>
      <Button
        size="small"
        color="inherit"
        aria-label="Más opciones"
        aria-haspopup="menu"
        aria-expanded={!!ancla}
        onClick={(e) => setAncla(e.currentTarget)}
        startIcon={soloIcono ? undefined : <IconoMasOpciones />}
        sx={{ ...tactil, color: 'text.secondary', minWidth: soloIcono ? 44 : undefined }}
      >
        {soloIcono ? <IconoMasOpciones /> : <span className="etq">Más</span>}
      </Button>
      {menu}
    </Stack>
  )
}
