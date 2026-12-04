// Respuestas de ayuda del asistente (cómo se usa la app, problemas, dudas frecuentes).
// En "claves": cada texto es un comienzo de palabra, sin tildes. Con "&" se piden varias palabras en cualquier orden
// (ej. "olvid&contras" entiende "olvidé mi contraseña" y "me olvidé la contraseña").
export type GrupoAyuda = 'Cómo se usa' | 'Problemas y dudas'

export interface AyudaDato {
  id: string
  grupo: GrupoAyuda
  texto: string
  claves: string[]
  parrafos: string[]
  enlace?: { texto: string; ruta: string }
  sugerencias?: string[]
  oculta?: boolean
}

export const AYUDAS_EXTRA: AyudaDato[] = [
  {
    id: 'ayuda_empezar', grupo: 'Cómo se usa', texto: '¿Por dónde empiezo?',
    claves: ['hago al empezar!', 'al empezar!', 'que hago&empez!', 'por donde empiezo', 'por donde arranco', 'como empiezo', 'como arranco', 'primeros pasos', 'que hago primero', 'que tengo que hacer primero', 'recien empiezo', 'soy nuevo', 'paso a paso', 'guia', 'empezar&usar', 'empiezo&app', 'que hago&primero'],
    parrafos: [
      'Son cuatro pasos y el último es opcional:',
      '1) Creá una cuenta con lo que tenés hoy (efectivo, banco o billetera). 2) Cargá tu sueldo una sola vez para que se anote solo cada mes. 3) Anotá tu primer gasto. 4) Si querés, ponete un límite en la categoría que más pesa.',
      'En Inicio también ves "Primeros pasos", con tu avance.',
    ],
    enlace: { texto: 'Crear mi primera cuenta', ruta: '/cuentas' }, sugerencias: ['ayuda_cuenta', 'ayuda_gasto'],
  },
  {
    id: 'ayuda_saldo_inicial', grupo: 'Cómo se usa', texto: '¿Qué es el saldo inicial?',
    claves: ['saldo inicial', 'saldo&inicial', 'con cuanto empiezo', 'cuanto pongo al crear', 'que pongo&crear&cuenta', 'que pongo cuando creo', 'cuanto pongo de saldo', 'pongo&crear&cuenta!', 'cuanto pongo!', 'que pongo&cuenta!'],
    parrafos: [
      'Es el dinero que ya tenías en esa cuenta el día que empezás a usar la app. Desde ahí, cada ingreso suma y cada gasto resta.',
      'Por ejemplo: si hoy tenés $50.000 en el banco, ponelo como saldo inicial y listo. No hace falta cargar nada del pasado.',
    ],
    enlace: { texto: 'Ir a Cuentas', ruta: '/cuentas' }, sugerencias: ['ayuda_saldo_no_coincide'],
  },
  {
    id: 'ayuda_categorias', grupo: 'Cómo se usa', texto: '¿Puedo crear mis propias categorías?',
    claves: ['categorias hay', 'que categorias', 'cuales son las categorias', 'categorias disponibles', 'crear&categoria', 'agrego&categoria', 'agregar&categoria', 'nueva&categoria', 'otra categoria', 'mas categorias', 'propia categoria', 'cambiar&categorias', 'editar&categorias', 'categorias&editar', 'categorias&agregar'],
    parrafos: [
      'Por ahora las categorías son fijas. En gastos: Alimentos, Transporte, Vivienda, Servicios, Salud, Educación, Ocio, Ropa y Otros. En ingresos: Sueldo, Freelance, Ventas, Inversiones, Regalos y Otros.',
      'Para lo que no encaje, usá "Otros" y escribí el detalle en la descripción. Si te gustaría crear las tuyas, contanos desde Ajustes → Sugerencias.',
    ],
  },
  {
    id: 'ayuda_tarjeta', grupo: 'Cómo se usa', texto: '¿Cómo manejo una tarjeta de crédito?',
    claves: ['tarjeta de credito', 'tarjeta&resumen', 'tarjeta&pago', 'tarjeta&cargo', 'tarjeta&anoto', 'tarjeta&registro', 'pagar&tarjeta', 'pago&tarjeta', 'cargo&tarjeta', 'manejo&tarjeta', 'uso&tarjeta', 'resumen de la tarjeta', 'gastos de la tarjeta'],
    parrafos: [
      'Creá una cuenta de tipo "Tarjeta de crédito" y anotá las compras con esa cuenta: su saldo queda en negativo, que es lo que debés.',
      'Cuando pagás el resumen, anotá una transferencia desde tu banco hacia la tarjeta: el saldo vuelve hacia cero y no cuenta como un gasto más (la compra ya la anotaste antes).',
      'Si comprás en cuotas, cargalas indicando la cantidad de cuotas y se reparten mes a mes.',
    ],
    enlace: { texto: 'Ir a Cuentas', ruta: '/cuentas' }, sugerencias: ['ayuda_cuotas', 'ayuda_transf'],
  },
  {
    id: 'ayuda_dolares', grupo: 'Cómo se usa', texto: '¿Puedo cargar dólares?',
    claves: ['ahorros en dolares!', 'ahorros&dolares!', 'pongo&dolares!', 'dolares&como los pongo!', 'dolares como los!', 'cuenta&dolares', 'cuentas&dolares', 'tengo dolares', 'tengo euros', 'cargo&dolares', 'cargar&dolares', 'anoto&dolares', 'maneja&dolares', 'otra moneda', 'ahorros en dolares', 'dolares&cuenta', 'euros&cargo', 'usar&dolares'],
    parrafos: [
      'Hoy las cuentas de la app llevan pesos. Las cotizaciones del dólar, el euro y otras monedas las ves como referencia (en el panel de la derecha, o en Inicio si estás en el celular), pero no se cargan como cuenta aparte.',
      'Una opción es crear una cuenta "Dólares" y poner lo que valen en pesos; ojo que ese valor no se actualiza solo con la cotización. Si te gustaría tener cuentas en otras monedas, contanos desde Ajustes → Sugerencias.',
    ],
    sugerencias: ['ayuda_dolar'],
  },
  {
    id: 'ayuda_compartir', grupo: 'Cómo se usa', texto: '¿Puedo compartir mis gastos con otra persona?',
    claves: ['compartir', 'compartida', 'compartido', 'compartidos', 'compartan', 'con mi pareja', 'con mi familia', 'dos personas', 'invitar', 'entre dos', 'dividir&gastos', 'dividir&alguien', 'otra persona&usar', 'compart!', 'con mi pareja!', 'dividir&gastos!'],
    parrafos: [
      'Cada usuario tiene sus propios datos y nadie más puede verlos. Compartir una cuenta o los gastos entre dos personas todavía no está disponible.',
      'Si te sirve, contanos desde Ajustes → Sugerencias cómo lo usarías.',
    ],
  },
  {
    id: 'ayuda_celular', grupo: 'Cómo se usa', texto: '¿Hay app para el celular?',
    claves: ['app para el celu', 'app para android', 'app para iphone', 'app para ios', 'version para', 'instalar', 'instalo', 'descargar la app', 'descargo la app', 'donde la descargo', 'se descarga', 'play store', 'app store', 'tiene app', 'es una app', 'pantalla de inicio', 'en el celu', 'en el telefono', 'en el celular&usar', 'usarla&celular'],
    parrafos: [
      'Sí: Teconomy se puede instalar como app, sin pasar por la tienda. Queda con su ícono y se abre en su propia ventana, en el celular o en la computadora.',
      'Andá a Ajustes (la tuerca) y tocá «Instalar Teconomy». En iPhone: botón Compartir → «Agregar a inicio». Tus datos son los mismos que en la web.',
    ],
  },
  {
    id: 'ayuda_importar', grupo: 'Cómo se usa', texto: '¿Puedo cargar los movimientos de mi banco de una vez?',
    claves: ['importar!', 'importo!', 'importacion!', 'subir&archivo', 'cargar&archivo', 'subir&excel', 'cargar&excel', 'importar&excel', 'subir&csv', 'resumen&banco', 'resumen&tarjeta', 'movimientos&banco', 'movimientos&mercado pago', 'automatic&carg', 'carga automatica', 'cargar todo junto', 'cargar todos&juntos', 'pdf&resumen', 'foto&resumen', 'extracto!'],
    parrafos: [
      'Sí, con el plan Pro. En el menú entrá a «Importar» y elegí el archivo que descargás de tu banco o de Mercado Pago: Excel, CSV, PDF del resumen, OFX o una foto clara.',
      'Teconomy reconoce las fechas, los montos y la categoría de cada movimiento, y te muestra todo antes de guardar. Los que ya estaban anotados quedan sin marcar para que no se dupliquen, y si algo no quedó bien podés tocar «Deshacer».',
      'El archivo se lee en tu dispositivo: no se sube a ningún lado.',
    ],
  },
  {
    id: 'ayuda_fecha', grupo: 'Cómo se usa', texto: '¿Puedo anotar un gasto de otro día?',
    claves: ['ayer&anot!', 'ayer&carg!', 'otro dia&anot!', 'otro dia&carg!', 'otra fecha!', 'fecha&cambi!', 'fecha&equivoc!', 'fecha&mal!', 'atrasado!', 'gastos viejos!', 'gasto viejo!', 'hace dias&carg!', 'hace dias&anot!', 'semana pasada&carg!', 'semana pasada&anot!', 'olvide&anot!', 'olvide&carg!', 'olvide&gasto!', 'anotar&ayer!', 'cargar&ayer!', 'de ayer&puedo!', 'gasto de ayer&puedo!'],
    parrafos: [
      'Sí. Al anotar un gasto o un ingreso hay un campo "Fecha": por defecto es hoy, pero podés elegir cualquier día, incluso de hace semanas. Es útil si te olvidaste de anotar algo.',
      'Si ya lo anotaste con otra fecha, tocá el movimiento para editarlo y corregila.',
    ],
    sugerencias: ['ayuda_borrar'],
  },
  {
    id: 'ayuda_futuro', grupo: 'Cómo se usa', texto: '¿Puedo cargar un pago futuro?',
    claves: ['gasto futuro!', 'pago futuro!', 'pagos futuros!', 'fecha futura!', 'a futuro!', 'todavia no hice!', 'todavia no pague!', 'futur&anot!', 'futur&carg!', 'futur&pon!', 'futur&agreg!', 'programar&pago!', 'programo!', 'mes que viene&carg!', 'mes que viene&anot!', 'semana que viene&carg!', 'semana que viene&anot!', 'adelantado!'],
    parrafos: [
      'Sí: ponele una fecha futura. No mueve tu saldo hasta ese día y aparece en "Próximos pagos" para que no se te pase.',
      'Si se repite todos los meses (alquiler, internet), conviene cargarlo en "Pagos fijos" y la app lo anota sola.',
    ],
    sugerencias: ['ayuda_fijos', 'proximos'],
  },
  {
    id: 'ayuda_formato', grupo: 'Cómo se usa', texto: '¿Cómo escribo los montos y los centavos?',
    claves: ['centavos', 'decimales', 'punto o coma', 'coma o punto', 'con punto', 'con coma', 'formato&numero', 'formato&monto', 'escribo&monto', 'pongo&monto', 'escribo&numero', 'escribo mil', 'monto con decimales', 'montos con decimales', '[0-9]+ con [0-9]+!', 'centavos!', 'decimales!', 'punto o coma!', 'coma o punto!'],
    parrafos: [
      'Como se usa en Argentina: punto para los miles y coma para los centavos. Por ejemplo, 1.500,50.',
      'Mientras escribís, la app va poniendo los puntos sola. También podés pegar un número copiado de otra planilla.',
    ],
  },
  {
    id: 'ayuda_filtros', grupo: 'Cómo se usa', texto: '¿Cómo busco o filtro movimientos?',
    claves: ['busco&gasto', 'buscar&gasto', 'busco&movimiento', 'buscar&movimiento', 'buscador', 'filtro', 'filtrar', 'filtros', 'solo los gastos de', 'por categoria&ver', 'por cuenta&ver', 'ver&otro mes', 'meses anteriores', 'mes anterior&ver', 'cambio de mes', 'cambiar de mes', 'cambio el mes', 'ver gastos de un mes', 'ver ingresos de un mes', 'gastos de otro mes', 'veo&gastos&cuenta!', 'veo&gastos&categoria!', 'veo&gastos&mes!', 'veo&gastos&otro!', 'ver&gastos&mes anterior!', 'ver&gastos&otro mes!', 'gastos de otro mes!', 'filtr!', 'buscador!'],
    parrafos: [
      'En Gastos y en Ingresos, arriba de la lista tenés: el buscador (para encontrar algo por su descripción), los selectores de Categoría y de Cuenta, y el selector de mes para ver meses anteriores.',
      'Si algo no aparece, revisá que los filtros estén en "Todas" y que estés en el mes correcto.',
    ],
    enlace: { texto: 'Ir a Gastos', ruta: '/gastos' }, sugerencias: ['ayuda_no_aparece'],
  },
  {
    id: 'ayuda_plan', grupo: 'Cómo se usa', texto: '¿Qué diferencia hay entre Gratis y Pro?',
    claves: ['que es pro', 'que incluye pro', 'plan pro', 'version pro', 'suscripcion!', 'suscribirme', 'premium!', 'plan gratis', 'version gratis', 'gratis&pro', 'cuanto cuesta', 'tengo que pagar', 'hay que pagar', 'es gratis', 'mi plan!', 'cambiar de plan', 'activar pro'],
    parrafos: [
      'Con Gratis anotás y ordenás tu dinero: cuentas, gastos, ingresos, pagos fijos, límites, el resumen del mes y tus gastos por categoría.',
      'Pro suma herramientas para entenderlo y cargar más rápido: importar movimientos de tu banco, la comparación con la inflación, los últimos 6 meses, la evolución del saldo, los gastos chicos y el conversor de monedas.',
      'Por ahora es una demostración: no se cobra nada y podés volver a Gratis cuando quieras, sin perder datos.',
    ],
    enlace: { texto: 'Ver los planes', ruta: '/suscripcion' },
  },
  {
    id: 'ayuda_reportes', grupo: 'Cómo se usa', texto: '¿Dónde veo los gráficos y estadísticas?',
    claves: ['grafico', 'graficos', 'reporte', 'reportes', 'estadistica', 'estadisticas', 'evolucion de mi saldo', 'evolucion del saldo', 'ver&grafico', 'torta', 'diagrama', 'grafico!', 'graficos!', 'estadistica!', 'estadisticas!', 'evolucion de mi saldo!', 'evolucion del saldo!'],
    parrafos: [
      'En "Reportes" (en el menú) tenés el resumen del mes y tus gastos por categoría. Con Pro se suman los ingresos contra gastos mes a mes, cómo evolucionó tu saldo, los gastos chicos y la comparación con la inflación.',
      'Cada gráfico se puede ver también como tabla, por si te resulta más cómodo.',
    ],
    enlace: { texto: 'Ir a Reportes', ruta: '/reportes' }, sugerencias: ['top', 'chicos'],
  },
  {
    id: 'ayuda_inflacion', grupo: 'Cómo se usa', texto: '¿Qué muestra la comparación con la inflación?',
    claves: ['inflacion', 'inflacionaria', 'gastos vs inflacion', 'contra la inflacion', 'comparar&inflacion', 'aumentaron&inflacion', 'subieron&inflacion', 'afecta la inflacion', 'ipc', 'indec', 'inflacion!', 'grafico&inflacion!'],
    parrafos: [
      'En Reportes (con el plan Pro), el gráfico "Gastos vs inflación" compara cuánto subieron tus gastos mes a mes contra la inflación mensual oficial (INDEC).',
      'La inflación se publica con unos días de retraso, por eso el último mes puede aparecer recién cuando sale el dato.',
    ],
    enlace: { texto: 'Ir a Reportes', ruta: '/reportes' },
  },
  {
    id: 'ayuda_panel', grupo: 'Cómo se usa', texto: '¿Qué es el panel de la derecha?',
    claves: ['panel', 'panel de la derecha', 'panel lateral', 'panel de resumen', 'columna de la derecha', 'barra de la derecha', 'lo de la derecha'],
    parrafos: [
      'En la compu, a la derecha ves un resumen siempre a mano: tu saldo, los próximos pagos y las cotizaciones.',
      'Podés ocultarlo o mostrarlo desde Ajustes → "Mostrar el panel de resumen", o con la flechita al costado. En el celular esos datos están en Inicio.',
    ],
  },
  {
    id: 'ayuda_menu', grupo: 'Cómo se usa', texto: '¿Dónde está el menú?',
    claves: ['llego a ajustes!', 'llego&ajustes!', 'llego a!', 'como llego!', 'donde esta el menu', 'no encuentro el menu', 'no veo el menu', 'abro el menu', 'menu&donde', 'menu&encuentro', 'donde estan las opciones', 'otras opciones', 'otra pantalla', 'cambiar de pantalla', 'cambio de pantalla', 'como navego', 'navegar', 'demas pantallas', 'donde esta ajustes', 'donde estan los ajustes', 'entro a ajustes', 'abro ajustes', 'ajustes&donde', 'tuerca', 'otra pantalla!', 'otras pantallas!', 'demas pantallas!'],
    parrafos: [
      'En el celular: abajo tenés la barra con Inicio, Gastos, Ingresos y Cuentas, y el botón "Menú" (también arriba a la izquierda) abre el resto de las pantallas.',
      'En la compu, el menú está siempre a la izquierda. Los Ajustes (tamaño de letra, modo oscuro, copias de tus datos) se abren con la tuerca.',
    ],
  },
  {
    id: 'ayuda_ahorrar', grupo: 'Cómo se usa', texto: '¿Cómo puedo ahorrar más?',
    claves: ['ahorro mas', 'ahorrar mas', 'puedo ahorrar', 'como ahorrar', 'como ahorro', 'quiero ahorrar', 'tips', 'consejos', 'gasto menos', 'gastar menos', 'mejorar&finanzas', 'mejoro&finanzas', 'organizo&plata', 'organizarme', 'me organizo', 'controlo&gastos', 'controlar&gastos', 'administro&plata', 'administrar&plata', 'ayudame&ahorrar', 'ahorr&tip!', 'ahorr&consej!', 'consejos!', 'tips!', 'control&gastos!', 'control&plata!', 'como&ahorr!', 'como ahorro!', 'ahorrar mas!'],
    parrafos: [
      'No puedo darte consejos personalizados, pero la app te ayuda a ver con claridad dónde está tu dinero, que es el primer paso:',
      '1) Mirá en qué categoría gastás más. 2) Revisá tus gastos chicos: sumados pesan más de lo que parece. 3) Ponete un límite en esa categoría, como una guía. 4) Mirá cómo cerrás cada mes en el balance.',
      'Sin presión: ir de a poco funciona mejor que querer cambiarlo todo de golpe.',
    ],
    sugerencias: ['top', 'chicos', 'ayuda_limite', 'balance'],
  },
  {
    id: 'fuera_alcance', grupo: 'Cómo se usa', texto: 'Consejos de inversión o compra',
    claves: ['invierto', 'invertir', 'inversion', 'inversiones', 'conviene', 'me recomendas', 'que compro', 'comprar dolares', 'plazo fijo', 'cripto', 'bitcoin', 'acciones', 'bonos', 'prestamo', 'que banco', 'que tarjeta', 'deberia comprar', 'puedo comprarme', 'me alcanza&comprar', 'que hago con mis ahorros', 'momento para comprar', 'conviene!', 'deberia comprar!', 'puedo comprarme!', 'me alcanza&comprar!', 'alquilar o comprar!', 'accion!', 'acciones!', 'invers!', 'prestamo!', 'plazo fijo!', 'cripto!', 'bitcoin!', 'conviene&cuota!', 'conviene&pagar!'],
    parrafos: [
      'No doy consejos de inversión ni de compra: son decisiones que dependen de tu situación y conviene hablarlas con un profesional.',
      'Lo que sí puedo es mostrarte tus números reales (cuánto ahorraste, cuánto te queda) para que decidas con tranquilidad.',
    ],
    sugerencias: ['balance', 'restante'], oculta: true,
  },

  // ===== Problemas y dudas =====
  {
    id: 'ayuda_saldo_no_coincide', grupo: 'Problemas y dudas', texto: '¿Por qué mi saldo no coincide con el banco?',
    claves: ['no me da con', 'no me da&banco!', 'saldo&no me da!', 'no me da&saldo!', 'saldo&coincide', 'no coincide', 'no me da el saldo', 'saldo&mal', 'saldo&distinto', 'saldo&diferente', 'saldo&no es el real', 'saldo&incorrecto', 'saldo&equivocado', 'falta plata', 'me falta plata', 'plata&no es la que tengo', 'otro saldo', 'saldo&no me cierra', 'no me cierra', 'no cierra', 'saldo&distint!', 'saldo&diferent!', 'saldo&mal!', 'saldo&incorrect!', 'saldo&no es el real!', 'saldo&coincid!'],
    parrafos: [
      'Casi siempre es una de estas cuatro cosas:',
      '1) El saldo inicial de la cuenta no era lo que tenías el día que empezaste: se corrige tocando la cuenta y editándolo. 2) Falta anotar algún gasto o ingreso. 3) Hay movimientos con fecha futura: todavía no cuentan hasta ese día. 4) Una transferencia entre cuentas quedó sin anotar.',
      'Repasá la lista de movimientos de esa cuenta contra tu resumen del banco y vas a encontrar la diferencia.',
    ],
    enlace: { texto: 'Ir a Cuentas', ruta: '/cuentas' }, sugerencias: ['ayuda_saldo_inicial', 'ayuda_transf'],
  },
  {
    id: 'ayuda_no_aparece', grupo: 'Problemas y dudas', texto: 'No veo un gasto que cargué',
    claves: ['no lo veo!', 'y no lo veo!', 'quedo el gasto!', 'donde quedo!', 'no aparece', 'no me aparece', 'no veo&gasto', 'no veo&ingreso', 'no veo&anote', 'no veo&cargue', 'donde esta&gasto', 'donde esta&cargue', 'se perdio', 'desaparecio', 'desaparecieron', 'falta un gasto', 'falta un ingreso', 'se borro', 'se borraron', 'no esta en la lista', 'no figura', 'cargue&no aparece', 'anote&no aparece', 'no aparece!', 'no me aparece!', 'no veo&gasto!', 'no veo&ingreso!', 'no veo&anote!', 'no veo&cargue!', 'se perdio!', 'desaparecio!', 'falta un gasto!', 'falta un ingreso!', 'se borro!'],
    parrafos: [
      'Revisá estas cosas, casi siempre es alguna:',
      '1) El selector de mes: se muestra el mes elegido. 2) Los filtros de Categoría y Cuenta: ponelos en "Todas". 3) El buscador: que esté vacío. 4) La fecha: si la pusiste en otro mes o en el futuro, aparece donde corresponde.',
      'Si algo no se llegó a guardar, la app te lo avisa y lo deja como estaba: tus datos no se pierden en silencio.',
    ],
    enlace: { texto: 'Ir a Gastos', ruta: '/gastos' }, sugerencias: ['ayuda_filtros'],
  },
  {
    id: 'ayuda_error', grupo: 'Problemas y dudas', texto: 'No me guarda o no funciona algo',
    claves: ['no me guarda', 'no guarda', 'no se guarda', 'no se guardan', 'no me deja guardar', 'no deja guardar', 'no carga', 'no cargan', 'no anda', 'no funciona', 'no funcionan', 'se tilda', 'se tildo', 'se cuelga', 'se colgo', 'se rompio', 'se trabo', 'esta fallando', 'fallando', 'tira error', 'da error', 'me da error', 'me tira error', 'error', 'no me deja anotar', 'no me deja cargar', 'no me deja agregar', 'no me deja', 'no puedo cargar', 'no puedo anotar', 'no puedo guardar', 'problema', 'bug', 'pantalla en blanco', 'no me deja!', 'no me deja guardar!', 'no me guarda!', 'no se guarda!'],
    parrafos: [
      'Probá en este orden:',
      '1) Fijate que tengas internet: sin conexión no se puede guardar. 2) Recargá la página. 3) Si sale un mensaje de error, leelo: suele decir qué pasó. 4) Si sigue, contanos desde Ajustes → Sugerencias qué estabas haciendo.',
      'Quedate tranquilo: lo que no se guarda vuelve a como estaba, no se pierde lo que ya tenías.',
    ],
    sugerencias: ['ayuda_sugerir', 'ayuda_copia'],
  },
  {
    id: 'ayuda_contrasena', grupo: 'Problemas y dudas', texto: 'Olvidé mi contraseña',
    claves: ['recupero&clave!', 'recupero mi clave!', 'recupero&contrasena!', 'recuperar&clave!', 'olvid&contras', 'olvid&clave', 'acuerdo&contras', 'acuerdo&clave', 'perdi&contras', 'perdi&clave', 'cambio&contras', 'cambiar&contras', 'cambio&clave', 'cambiar&clave', 'recupero&contras', 'recuperar&contras', 'resetear', 'restablecer', 'contrasena', 'no puedo entrar', 'no puedo ingresar', 'no puedo iniciar', 'no me deja entrar', 'no me deja ingresar', 'no entra', 'iniciar sesion'],
    parrafos: [
      'En la pantalla de ingreso tocá "¿Olvidaste tu contraseña?", poné tu email y te mandamos un enlace para elegir una nueva. Mirá también en la carpeta de spam.',
      'Si te registraste con Google, entrá con el botón "Continuar con Google". Estando adentro de la app, por ahora no hay una opción para cambiar la contraseña: se hace con el enlace de recuperación.',
    ],
  },
  {
    id: 'ayuda_salir', grupo: 'Problemas y dudas', texto: '¿Cómo cierro sesión?',
    claves: ['cierro sesion', 'cerrar sesion', 'cierre de sesion', 'salgo de', 'salir de', 'me deslogueo', 'desloguear', 'logout', 'desconectar', 'me desconecto', 'salir&cuenta', 'salgo&app', 'salir&app', 'como salgo!', 'salgo!', 'cierro sesion!', 'cerrar sesion!'],
    parrafos: ['Abrí Ajustes (la tuerca) y, al final, en "Mi cuenta", tocá "Cerrar sesión". Después, para volver a entrar, vas a necesitar tu email y contraseña (o Google).'],
  },
  {
    id: 'ayuda_borrar_cuenta', grupo: 'Problemas y dudas', texto: '¿Cómo borro o cambio el nombre de una cuenta?',
    claves: ['borro&cuenta', 'borrar&cuenta', 'elimino&cuenta', 'eliminar&cuenta', 'saco&cuenta', 'sacar&cuenta', 'quitar&cuenta', 'no puedo borrar&cuenta', 'no puedo eliminar&cuenta', 'no me deja&cuenta', 'nombre&cuenta', 'renombrar', 'renombro', 'edito&cuenta', 'editar&cuenta', 'cambio&cuenta', 'borr&cuenta!', 'elimin&cuenta!', 'no me deja&borrar!', 'no me deja&eliminar!'],
    parrafos: [
      'Para cambiar el nombre, el tipo o el saldo inicial, tocá la cuenta en "Cuentas" y elegí Editar.',
      'Eliminar solo se puede si la cuenta no tiene movimientos: así no se pierde tu historial. Si ya tiene, editá esos movimientos y pasalos a otra cuenta; después podés eliminarla.',
    ],
    enlace: { texto: 'Ir a Cuentas', ruta: '/cuentas' },
  },
  {
    id: 'ayuda_baja', grupo: 'Problemas y dudas', texto: 'Quiero eliminar mi usuario y mis datos',
    claves: ['borro&usuario', 'borrar&usuario', 'elimino&usuario', 'eliminar&usuario', 'borro&perfil', 'borrar&perfil', 'eliminar&perfil', 'me doy de baja', 'darme de baja', 'dar de baja', 'baja&cuenta', 'borrar&datos', 'borren&datos', 'eliminar&datos', 'borro&todos', 'cierro mi cuenta', 'cerrar mi cuenta', 'eliminar mi cuenta', 'borrar mi cuenta', 'borro mi cuenta', 'elimino mi cuenta', 'borrar&teconomy', 'cuenta&para siempre', 'borr&datos!', 'elimin&datos!', 'borr&usuario!', 'elimin&usuario!', 'elimin&perfil!', 'borr&perfil!', 'darme de baja!', 'dar de baja!', 'me doy de baja!', 'baja&cuenta!', 'borren&datos!', 'borr&teconomy!', 'elimin&teconomy!', 'cuenta&teconomy!'],
    parrafos: [
      'Todavía no hay un botón para eliminar el usuario desde la app. Podés pedirlo desde Ajustes → Sugerencias, dejando tu correo, y nos ocupamos.',
      'Antes, si querés, descargá una copia de tus datos en Ajustes → "Mis datos".',
    ],
    sugerencias: ['ayuda_copia', 'ayuda_sugerir'],
  },
  {
    id: 'ayuda_sugerir', grupo: 'Problemas y dudas', texto: 'Quiero hacer una sugerencia',
    claves: ['sugerencia', 'sugerencias', 'sugerir', 'sugiero', 'reportar', 'reporto', 'idea', 'ideas', 'queja', 'reclamo', 'opinar', 'opinion', 'feedback', 'contacto', 'contactar', 'contacto&creador', 'soporte', 'escribirles', 'les escribo', 'pedir&funcion', 'funcion nueva', 'funcionalidad', 'mejorar la app', 'comentario', 'les puedo pedir!', 'sugerencia!', 'sugerir!', 'sugiero!', 'opinar!', 'queja!', 'reportar!', 'reporto!', 'reportarles!'],
    parrafos: ['En Ajustes (la tuerca) → "Sugerencias" podés escribirnos lo que quieras: una idea, algo que no se entiende o un problema. Si dejás tu correo, te respondemos. Leemos todo.'],
  },
  {
    id: 'ayuda_avisos', grupo: 'Problemas y dudas', texto: '¿Me avisa de los vencimientos?',
    claves: ['me avisa&vence!', 'avisa cuando!', 'me avisa!', 'notificacion', 'notificaciones', 'avisa', 'avisos', 'alerta', 'alertas', 'recordatorio', 'recordatorios', 'me recuerda', 'recordar', 'recuerdan', 'por mail&aviso', 'push'],
    parrafos: [
      'Por ahora no manda notificaciones al celular ni correos. Adentro de la app, en Inicio ves "Próximos pagos" y avisos suaves cuando te acercás a un límite.',
      'Si te gustaría recibir recordatorios, contanos desde Ajustes → Sugerencias.',
    ],
    enlace: { texto: 'Ir a Inicio', ruta: '/inicio' }, sugerencias: ['proximos'],
  },
  {
    id: 'ayuda_aproximado', grupo: 'Problemas y dudas', texto: '¿Por qué el restante es aproximado?',
    claves: ['aproximado', 'aproximada', 'aproximadamente', 'redondeado', 'redondea', 'exacto', 'exacta', 'por que dice unos', 'por que unos', 'margen', 'como calcula&queda', 'se calcula&queda', 'como se calcula', 'como calcula!', 'se calcula!', 'como se calcula!', 'calcula&queda!', 'aproximado!', 'aproximada!'],
    parrafos: [
      'Para no darte una falsa sensación de exactitud, redondeamos hacia abajo y dejamos un pequeño margen (5 %) a tu favor: así nunca ves más dinero de la que realmente te queda.',
      'El número "por día" reparte lo que queda entre los días que faltan del mes, contando hoy.',
    ],
    sugerencias: ['restante'],
  },
]
