import { traducirError } from '../features/auth/errores'
import { useAvisos } from './avisos'
import type { Fila } from './mapeo'
import { supabase } from './supabase'

export type Tabla = 'cuentas' | 'gastos' | 'ingresos' | 'presupuestos' | 'recurrentes' | 'transferencias' | 'ingresos_recurrentes'

type Resultado = PromiseLike<{ error: { message: string } | null }>

// Las escrituras se hacen de a una y en orden: así una cuenta recién creada
// ya existe cuando se guarda un gasto que la usa.
let cola: Promise<unknown> = Promise.resolve()

function encolar(op: () => Resultado): Promise<string | null> {
  const p = cola.then(async () => {
    try {
      if (!supabase) return 'Supabase no está configurado.'
      const { error } = await op()
      return error ? traducirError(error.message) : null
    } catch {
      return 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'
    }
  })
  cola = p
  return p
}

// Actualiza la pantalla al instante; si la base rechaza el cambio, lo deshace y avisa
function sincronizar(promesa: Promise<string | null>, deshacer: () => void) {
  void promesa.then((error) => {
    if (!error) return
    deshacer()
    useAvisos.getState().avisar(`No pudimos guardar ese cambio y dejamos todo como estaba. ${error}`)
  })
}

export const nube = {
  insertar: (tabla: Tabla, filas: Fila | Fila[], deshacer: () => void) =>
    sincronizar(
      encolar(() => supabase!.from(tabla).insert(filas)),
      deshacer,
    ),
  actualizar: (tabla: Tabla, id: string, fila: Fila, deshacer: () => void) =>
    sincronizar(
      encolar(() => supabase!.from(tabla).update(fila).eq('id', id)),
      deshacer,
    ),
  eliminar: (tabla: Tabla, id: string, deshacer: () => void) =>
    sincronizar(
      encolar(() => supabase!.from(tabla).delete().eq('id', id)),
      deshacer,
    ),
  eliminarVarios: (tabla: Tabla, ids: string[], deshacer: () => void) =>
    sincronizar(
      encolar(() => supabase!.from(tabla).delete().in('id', ids)),
      deshacer,
    ),
  eliminarPor: (tabla: Tabla, columna: string, valor: string, deshacer: () => void) =>
    sincronizar(
      encolar(() => supabase!.from(tabla).delete().eq(columna, valor)),
      deshacer,
    ),
  // Corre una tarea propia en la misma cola (se ejecuta después de las escrituras ya pedidas)
  despues: (tarea: () => Promise<string | null>) =>
    sincronizar(
      encolar(async () => {
        const e = await tarea()
        return { error: e ? { message: e } : null }
      }),
      () => {},
    ),
}
