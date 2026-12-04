import { describe, expect, it } from 'vitest'
import { buscarPregunta } from '../core/asistente'

// Frases reales de como pregunta la gente (con y sin tildes, con errores, con jerga) → qué debería entender.
// La clave puede traer varias respuestas válidas separadas por "|".
const CORPUS: Record<string, string[]> = {
  saldo: [
    'cuanta plata tengo', 'cuanto tengo en total', 'cuanta guita tengo', 'cuanto dinero tengo', 'saldo', 'mi saldo', 'ver mi saldo',
    'cuanto tengo en el banco', 'cuanto tengo en mercado pago', 'cuanto tengo en efectivo', 'cuanto hay en mis cuentas', 'cuanta plata hay',
    'cuanto tengo disponible', 'con cuanto cuento', 'cuanta plata me queda en total', 'decime mi saldo', 'mostrame mis saldos', 'que saldo tengo',
    'cuanto tengo ahorrado', 'cuantas lucas tengo', 'tengo plata', 'cuanta plata tengo ahora', 'balance de mis cuentas', 'cuanto tengo en cada cuenta',
  ],
  transferido: [
    'cuanta plata transferi', 'cuanto transferi', 'cuanto transferi este mes', 'cuanto transferi hasta ahora', 'que transferi', 'que transferi este mes',
    'cuanto transferi el mes pasado', 'cuanto transferi hoy', 'cuanto transferi esta semana', 'cuanto transferi este ano', 'cuanto transferi en total',
    'cuantas transferencias hice', 'cuantas transferencias hice este mes', 'mis transferencias', 'ver mis transferencias', 'ultimas transferencias',
    'transferencias del mes', 'transferencias que hice', 'total transferido', 'cuanto transferi a mercado pago', 'cuanto le pase a mercado pago',
    'cuanto pase de una cuenta a otra', 'cuanta plata pase entre mis cuentas', 'cuanto movi entre cuentas', 'cuanto retire del cajero',
    'cuanto saque del cajero este mes', 'cuanta plata saque del banco', 'cuanto saque en efectivo', 'cuanta plata mande a otra cuenta',
    'cuanto transferi desde siempre', 'cuanto transferi desde que uso la app', 'movimientos entre cuentas', 'que plata movi entre mis cuentas',
    'transferi algo este mes', 'cuanto transferi ayer', 'cuanto transferiste', 'cuanta guita transferi', 'cuantas lucas transferi',
  ],
  ayuda_teconomy: [
    'teconomy', 'que es teconomy', 'para que sirve teconomy', 'que hace teconomy', 'como funciona teconomy', 'explicame teconomy', 'de que trata teconomy',
    'que es esta app', 'que es esta aplicacion', 'que es esto', 'para que sirve la app', 'para que sirve esta app', 'para que sirve esto', 'que hace la app',
    'de que se trata', 'de que va la app', 'explicame la app', 'que puedo hacer con la app', 'que puedo hacer en la app', 'q es teconomy', 'que es tecomony',
    'teconomy para que sirve', 'teconomy que es',
  ],
  cuenta_mas: ['de que cuenta gasto mas', 'desde que cuenta gasto mas', 'que cuenta uso mas', 'cual es la cuenta que mas uso', 'con que cuenta pago mas'],
  ingresos: [
    'que cobre', 'que cobre este mes', 'que ingrese', 'que ingresos tuve', 'que me entro', 'cuanto cobre hasta ahora', 'cuanto ingrese este ano', 'cuanto cobre en total',
    'que me pagaron', 'cuanto recibi', 'que ingresos tengo', 'cuanto me depositaron este mes',
    'cuanto ingrese', 'cuanto ingrese este mes', 'cuanto cobre', 'cuanto cobre este mes', 'cuanto me entro', 'cuanto me pagaron', 'cuanto me depositaron',
    'cuanto gane', 'cuanto gane este mes', 'mis ingresos', 'ver mis ingresos', 'cuanta plata me entro este mes', 'cuanto cobre el mes pasado', 'cuanto me llego',
    'mi sueldo de este mes', 'cuanto sume de ingresos', 'total de ingresos',
  ],
  balance: [
    'cuanto ahorre', 'cuanto ahorre este mes', 'cuanto me sobro', 'me sobro plata', 'cuanto me sobra', 'ahorre algo este mes', 'estoy ahorrando',
    'gane o perdi plata', 'estoy en positivo', 'estoy en negativo', 'cuanto ahorre el mes pasado', 'cuanto quedo libre', 'estoy gastando mas de lo que gano',
    'gasto mas de lo que gano', 'ingresos menos gastos',
  ],
  resumen: [
    'como voy este mes', 'como voy', 'como vengo', 'como me fue este mes', 'dame un resumen', 'resumen del mes', 'resumen', 'un resumen por favor',
    'como estoy', 'como estan mis finanzas', 'como van mis finanzas', 'como ando con la plata', 'como estoy con mis gastos', 'mostrame un resumen',
    'estado general', 'como esta mi mes', 'como viene el mes',
  ],
  gasto: [
    'que gaste', 'que gaste este mes', 'cuanto gaste hasta ahora', 'cuanto gaste en total hasta ahora', 'que gastos tuve', 'que gastos hice', 'que pague este mes',
    'cuanto gaste', 'cuanto gaste este mes', 'cuanto gaste hoy', 'cuanto gaste ayer', 'cuanto gaste esta semana', 'cuanto gaste el mes pasado', 'cuanto llevo gastado',
    'cuanto gaste en comida', 'cuanto gaste en el super', 'cuanto gaste en supermercado', 'cuanto gaste en nafta', 'cuanto gaste en transporte', 'cuanto gaste en salud',
    'cuanto gaste en ropa', 'cuanto gaste en salidas', 'cuanto gaste en netflix', 'cuanto gaste en cafe', 'cuanto gaste en restaurantes', 'cuanto gaste en delivery',
    'cuanto gaste en servicios', 'cuanto gaste en luz', 'cuanto pague de luz', 'cuanto pague de alquiler', 'cuanto gaste en el colectivo', 'cuanto gaste en uber',
    'cuanto gaste en farmacia', 'cuanto gaste en taxi', 'cuanto gaste en cine', 'cuanto gaste en kiosco', 'cuanto gaste en el gimnasio', 'cuanto gaste en internet',
    'cuanto gaste en mi cumple', 'mis gastos del mes', 'ver mis gastos', 'total de gastos', 'cuanto gastamos', 'cuanta guita gaste',
    'cuantas lucas gaste', 'cuanta plata gaste', 'en cuanto gaste', 'cuanto sali este mes', 'cuanto gaste este ano', 'cuanto gaste en lo que va del ano',
    'cuanto gaste en los ultimos 30 dias', 'gastos de la semana', 'gaste mucho', 'cuanto gaste en cafe y comida', 'cuanto me gaste', 'cuanto me gaste en comida',
    'cuanto gaste en pedidosya', 'cuanto gaste en rappi', 'cuanto gaste en spotify', 'cuanto gaste en peajes', 'cuanto gaste en psicologo',
  ],
  top: [
    'en que gasto mas', 'en que se me va la plata', 'donde se me va la plata', 'en que gaste mas', 'cual es mi mayor gasto por categoria', 'que categoria gasto mas',
    'en que categoria gasto mas', 'en que estoy gastando mas', 'que es lo que mas gasto', 'cual es la categoria con mas gastos', 'donde gasto mas plata',
    'ranking de gastos', 'top de gastos', 'en que gasto la mayor parte', 'en que gasto casi todo', 'donde se va mi plata',
  ],
  comparar: [
    'compara con el mes pasado', 'comparar con el mes anterior', 'gaste mas que el mes pasado', 'gaste menos que el mes pasado', 'como me fue respecto al mes pasado',
    'estoy gastando mas que antes', 'gaste mas o menos que el mes anterior', 'diferencia con el mes pasado', 'versus el mes pasado', 'este mes contra el mes pasado',
  ],
  mayor: [
    'cual fue mi mayor gasto', 'cual fue el gasto mas grande', 'mi gasto mas grande', 'el gasto mas caro', 'que fue lo mas caro que compre', 'cual fue la compra mas cara',
    'gasto maximo', 'mi mayor gasto del mes',
  ],
  promedio: [
    'cuanto gasto por dia', 'cuanto gasto en promedio', 'promedio de gastos', 'gasto promedio diario', 'cuanto gasto en promedio por mes', 'gasto diario',
    'en promedio cuanto gasto', 'cuanto gasto por semana', 'cuanto gasto por dia en promedio',
  ],
  chicos: [
    'gastos chicos', 'gastos hormiga', 'cuanto gasto en cosas chicas', 'cuanto gasto en pavadas', 'gastos pequenos', 'los gastos chiquitos suman',
    'cuanto gasto en boludeces', 'gastos menores', 'gastos hormiga del mes', 'cuanto gasto en gastos chicos',
  ],
  cantidad: [
    'cuantos gastos anote', 'cuantas compras hice', 'cuantos movimientos tengo', 'cuantos gastos hice este mes', 'cantidad de gastos', 'cuantas veces gaste',
    'cuantas compras hice este mes',
  ],
  ultimos: [
    'ultimos movimientos', 'mis ultimos gastos', 'que anote ultimamente', 'ver ultimos gastos', 'ultimas compras', 'que fue lo ultimo que gaste', 'lo ultimo que anote',
    'mostrame los ultimos gastos', 'mis movimientos', 'ultimos ingresos', 'cuales fueron mis ultimos movimientos',
  ],
  historial: ['como vengo los ultimos meses', 'historial', 'evolucion de mis gastos', 'tendencia de mis gastos', 'meses anteriores como me fue', 'como me fue los ultimos 6 meses', 'como vengo en los ultimos meses'],
  limites: [
    'como voy con los limites', 'me pase de algun limite', 'como voy con mi presupuesto', 'cuanto me queda de mi limite', 'estoy cerca del limite', 'cuanto uso de mis limites',
    'me pase del presupuesto', 'estoy dentro del presupuesto', 'como voy con el presupuesto', 'limite de alimentos', 'cuanto me queda en alimentos',
    'cuanto me queda de limite en comida', 'mis limites', 'ver mis limites', 'tope de gastos', 'estoy por pasarme',
  ],
  restante: [
    'cuanto me queda para gastar', 'cuanto puedo gastar por dia', 'me alcanza para el mes', 'me alcanza hasta fin de mes', 'cuanto puedo gastar', 'cuanto me queda por dia',
    'cuanto me queda este mes', 'puedo gastar mas', 'cuanto me queda hasta fin de mes', 'cuanta plata me queda para gastar', 'cuanto puedo gastar hoy',
    'cuanto me queda para el resto del mes', 'me queda plata para este mes', 'hasta cuanto puedo gastar', 'alcanzo a llegar a fin de mes',
  ],
  proximos: [
    'que pagos tengo proximos', 'que tengo que pagar', 'que vence esta semana', 'que debo pagar', 'proximos pagos', 'cuando vence el alquiler', 'que pagos vienen',
    'que tengo que pagar este mes', 'tengo pagos pendientes', 'pagos pendientes', 'que me falta pagar', 'cuando tengo que pagar', 'que vence pronto',
    'que pagos se vienen', 'que me cobran este mes', 'cuando me cobran', 'que viene este mes', 'vencimientos', 'proximos vencimientos', 'que cuentas tengo que pagar',
  ],
  fijos: [
    'pagos recurrentes',
    'cuales son mis pagos fijos', 'que pagos fijos tengo', 'mis suscripciones', 'que suscripciones tengo', 'cuanto pago por mes en total', 'mis gastos fijos',
    'cuanto gasto en suscripciones', 'gastos fijos mensuales', 'cuales son mis gastos fijos', 'que pago todos los meses', 'cuanto pago de fijos', 'mis pagos mensuales',
  ],
  cuotas: [
    'tengo cuotas pendientes', 'cuantas cuotas me faltan', 'cuanto debo en cuotas', 'cuanto debo', 'tengo deudas', 'mis cuotas', 'que cuotas tengo',
    'cuanto me falta pagar de cuotas', 'compras en cuotas', 'cuanto debo de la tarjeta', 'cuando termino de pagar las cuotas', 'tengo deuda',
  ],
  ayuda_cuenta: ['que es una cuenta', 'para que sirve una cuenta', 'que son las cuentas', 'no entiendo que es una cuenta', 'que es eso de cuentas', 'para que son las cuentas', 'que cuenta tengo que crear'],
  ayuda_gasto: [
    'como anoto un gasto', 'como cargo un gasto', 'como agrego un gasto', 'quiero anotar un gasto', 'como registro un gasto', 'donde anoto un gasto', 'como cargo una compra',
    'como anoto lo que gaste', 'como pongo un gasto', 'como agrego una compra', 'donde cargo los gastos', 'anotar gasto',
  ],
  ayuda_ingreso: [
    'como anoto un ingreso', 'como cargo un ingreso', 'como agrego un ingreso', 'quiero anotar un ingreso', 'donde cargo lo que cobro', 'como anoto que cobre', 'como registro un ingreso',
    'como anoto plata que me entro',
  ],
  ayuda_sueldo: [
    'puedo cargar mi sueldo una sola vez', 'como cargo el sueldo', 'sueldo automatico', 'como cargo mi sueldo fijo', 'se puede cargar el sueldo automatico', 'cobro lo mismo todos los meses',
    'como anoto mi sueldo todos los meses', 'ingreso fijo', 'sueldo cada mes',
  ],
  ayuda_ciclo: ['puedo medir mi mes desde que cobro', 'ciclo desde que cobro', 'mi mes empieza el dia que cobro', 'cobro el 10 y quiero ver desde ahi', 'medir desde el dia de cobro'],
  ayuda_limite: [
    'como pongo un limite', 'como pongo un limite de gasto', 'quiero poner un limite', 'que es un limite', 'para que sirve el limite', 'como funciona el limite', 'como armo un presupuesto',
    'como hago un presupuesto', 'puedo poner un tope de gastos', 'como limito mis gastos', 'como crear un limite',
  ],
  ayuda_fijos: [
    'que son los pagos fijos', 'como cargo el alquiler', 'como cargo una suscripcion', 'como anoto un pago que se repite', 'como cargo un pago fijo', 'como cargo netflix todos los meses',
    'como cargo las expensas', 'como agrego un gasto fijo',
  ],
  ayuda_cuotas: ['como cargo una compra en cuotas', 'como cargo las cuotas', 'compre en cuotas como lo anoto', 'como anoto cuotas', 'como pongo una compra en cuotas', 'como cargo un gasto en cuotas'],
  ayuda_transf: [
    'para que sirven las transferencias', 'como paso plata de una cuenta a otra', 'saque plata del cajero como lo anoto', 'como anoto que saque efectivo', 'como transfiero entre mis cuentas',
    'saque efectivo del banco', 'como anoto una transferencia', 'pase plata de mi banco a mercado pago', 'como muevo plata entre cuentas', 'retire plata del cajero',
  ],
  ayuda_borrar: [
    'como corrijo un gasto', 'como borro un gasto', 'me equivoque en un gasto', 'como elimino un gasto', 'como edito un gasto', 'como cambio un gasto', 'como modifico un gasto',
    'anote mal un gasto', 'como deshago', 'quiero borrar un ingreso', 'como corrijo un monto', 'me equivoque en el monto', 'como borro algo', 'como cambio el monto de un gasto',
    'como edito un ingreso', 'puedo editar un gasto',
  ],
  ayuda_copia: [
    'como hago una copia de seguridad', 'como descargo mis datos', 'como exporto a excel', 'quiero un backup', 'como restauro mis datos', 'como bajo mis gastos en excel',
    'puedo descargar mis gastos', 'como saco una planilla', 'como guardo una copia de mis datos',
  ],
  ayuda_letra: [
    'como agrando la letra', 'quiero modo oscuro', 'como pongo el modo oscuro', 'no veo bien', 'se ve muy chico', 'como cambio el tamano de la letra', 'como subo el contraste',
    'la letra es muy chica', 'puedo cambiar el tema', 'como pongo el fondo oscuro',
  ],
  ayuda_ocultar: ['como oculto los montos', 'quiero esconder los numeros', 'como tapo los montos', 'como hago para que no se vean los montos', 'ocultar saldo', 'como oculto mi saldo'],
  ayuda_dolar: [
    'que es el dolar blue', 'que es el mep', 'que es el dolar oficial', 'cual es la diferencia entre blue y oficial', 'a cuanto esta el dolar', 'cotizacion del dolar', 'a cuanto esta el euro',
    'cuanto esta el dolar hoy', 'dolar hoy', 'como veo el dolar', 'cotizaciones', 'precio del dolar', 'a cuanto esta el blue',
  ],
  ayuda_priv: [
    'mis datos estan seguros', 'es seguro', 'quien puede ver mis datos', 'es confidencial', 'que hacen con mis datos', 'es seguro usar esta app', 'comparten mis datos',
    'mis datos son privados', 'alguien mas ve mis gastos', 'es segura la app',
  ],
  ayuda_asistente: ['que podes hacer', 'para que servis', 'ayuda', 'necesito ayuda', 'que sabes hacer', 'como funciona el asistente', 'que preguntas te puedo hacer', 'no entiendo nada', 'como se usa esto', 'como uso la app'],
  saludo: ['hola', 'buenas', 'buen dia', 'buenas tardes', 'buenas noches', 'holis', 'hola como estas', 'que tal', 'hola buenas'],
  gracias: ['gracias', 'muchas gracias', 'genial gracias', 'buenisimo', 'perfecto gracias', 'joya', 'excelente', 'mil gracias', 'te agradezco'],

  // ---- nuevas ----
  ayuda_empezar: [
    'por donde empiezo', 'como empiezo', 'primeros pasos', 'que tengo que hacer primero', 'recien empiezo que hago', 'como arranco', 'soy nuevo que hago', 'como empiezo a usar la app',
    'por donde arranco', 'que hago primero', 'paso a paso', 'guia para empezar',
  ],
  ayuda_saldo_inicial: [
    'que es el saldo inicial', 'que pongo en saldo inicial', 'que es saldo inicial', 'cuanto pongo de saldo inicial', 'para que sirve el saldo inicial', 'con cuanto empiezo una cuenta',
    'cuanto pongo al crear una cuenta', 'que pongo cuando creo la cuenta',
  ],
  ayuda_saldo_no_coincide: [
    'mi saldo no coincide con el banco', 'el saldo esta mal', 'no me da el saldo', 'el saldo no coincide', 'por que mi saldo es distinto al del banco', 'la plata que dice no es la que tengo',
    'me falta plata en la app', 'el saldo de la app es diferente', 'por que el saldo no es el real', 'el saldo esta mal calculado', 'por que no coincide el saldo', 'me muestra otro saldo',
  ],
  ayuda_no_aparece: [
    'no me aparece el gasto que cargue', 'cargue un gasto y no aparece', 'no veo el gasto que anote', 'donde esta el gasto que cargue', 'se perdio un gasto', 'desaparecio un gasto',
    'no aparece lo que anote', 'anote un ingreso y no aparece', 'no veo mi gasto', 'falta un gasto', 'se borro un gasto solo', 'mi gasto no aparece en la lista',
  ],
  ayuda_filtros: [
    'como busco un gasto', 'como filtro mis gastos', 'como busco un movimiento', 'puedo buscar gastos', 'como veo solo los gastos de comida', 'como filtro por categoria',
    'como veo los gastos de una cuenta', 'como filtrar por cuenta', 'quiero ver los gastos de otro mes', 'como veo meses anteriores', 'como veo gastos de otro mes', 'como cambio de mes',
    'buscador de gastos', 'ver gastos de un mes anterior',
  ],
  ayuda_reportes: [
    'donde veo los graficos', 'donde estan los reportes', 'que muestran los reportes', 'como veo un grafico de mis gastos', 'hay graficos', 'para que sirven los reportes',
    'quiero ver estadisticas', 'donde veo estadisticas', 'ver graficos', 'estadisticas de gastos', 'donde veo la evolucion de mi saldo', 'grafico de gastos por categoria',
  ],
  ayuda_inflacion: [
    'como afecta la inflacion', 'que es el grafico de inflacion', 'comparar mis gastos con la inflacion', 'mis gastos subieron mas que la inflacion', 'que muestra gastos vs inflacion',
    'como se compara la inflacion', 'inflacion', 'que es la inflacion', 'gastos contra inflacion',
  ],
  ayuda_categorias: [
    'puedo crear mi propia categoria', 'que categorias hay', 'como agrego una categoria', 'cuales son las categorias', 'puedo cambiar las categorias', 'puedo agregar categorias',
    'hay mas categorias', 'quiero otra categoria', 'categorias disponibles', 'que categorias de gasto hay', 'como creo una categoria nueva', 'las categorias se pueden editar',
  ],
  ayuda_tarjeta: [
    'como cargo la tarjeta de credito', 'como anoto los gastos de la tarjeta', 'como pago la tarjeta', 'como cargo el resumen de la tarjeta', 'uso tarjeta de credito como la cargo',
    'como anoto el pago de la tarjeta', 'tarjeta de credito', 'como manejo la tarjeta', 'como registro la tarjeta', 'pague el resumen de la tarjeta como lo anoto',
  ],
  ayuda_dolares: [
    'puedo tener cuentas en dolares', 'tengo dolares como los cargo', 'como cargo mis dolares', 'puedo cargar dolares', 'la app maneja dolares', 'puedo usar otra moneda',
    'tengo ahorros en dolares', 'como anoto dolares', 'cuenta en dolares', 'tengo euros como los cargo',
  ],
  ayuda_compartir: [
    'puedo compartir con mi pareja', 'se puede compartir la cuenta', 'puedo usarla con mi familia', 'cuenta compartida', 'dos personas pueden usarla', 'puedo compartir los gastos con alguien',
    'gastos compartidos', 'puedo dividir gastos con alguien', 'puedo invitar a alguien', 'se puede usar entre dos',
  ],
  ayuda_celular: [
    'hay app para el celular', 'se puede instalar en el celular', 'como la instalo en el celular', 'hay version para android', 'hay app para iphone', 'como la uso en el celu',
    'puedo usarla en el telefono', 'como pongo la app en mi pantalla de inicio', 'se descarga', 'es una app o una pagina', 'donde la descargo', 'tiene app',
  ],
  ayuda_contrasena: [
    'olvide mi contrasena', 'como cambio mi contrasena', 'no me acuerdo la contrasena', 'como recupero mi contrasena', 'perdi mi contrasena', 'quiero cambiar la clave',
    'olvide la clave', 'no puedo entrar', 'no puedo iniciar sesion', 'recuperar contrasena', 'resetear contrasena', 'me olvide la contrasena',
  ],
  ayuda_salir: ['como cierro sesion', 'como salgo de la app', 'como me deslogueo', 'cerrar sesion', 'donde cierro sesion', 'quiero salir de mi cuenta', 'como salgo', 'como me desconecto'],
  ayuda_sugerir: [
    'quiero hacer una sugerencia', 'como te mando una sugerencia', 'tengo una idea para la app', 'quiero reportar un error', 'como reporto un problema', 'quiero sugerir algo',
    'donde dejo una sugerencia', 'como contacto al creador', 'como contacto a soporte', 'quiero opinar', 'como doy mi opinion', 'tengo una queja', 'como les escribo', 'contacto',
    'quiero pedir una funcion nueva', 'les puedo pedir algo',
  ],
  ayuda_error: [
    'no me guarda', 'no me deja guardar', 'no carga', 'no anda', 'no funciona', 'se tildo', 'la app no funciona', 'me da error', 'no me deja anotar', 'esta fallando', 'se rompio',
    'no se guardan mis gastos', 'no me deja cargar un gasto', 'tira error', 'la pagina no carga', 'se colgo', 'se cuelga la app', 'no se guarda lo que cargo',
  ],
  ayuda_avisos: [
    'me avisa cuando me paso', 'tiene notificaciones', 'me manda recordatorios', 'me avisa de los vencimientos', 'como activo las notificaciones', 'me avisa por mail',
    'hay alertas', 'me recuerda los pagos', 'recordatorios de pagos', 'me avisa cuando gasto mucho',
  ],
  ayuda_panel: [
    'como oculto el panel de la derecha', 'que es el panel de la derecha', 'como saco el panel', 'para que sirve el panel de resumen', 'como muestro el panel de resumen', 'donde esta el panel de resumen',
    'panel lateral', 'como oculto el panel lateral',
  ],
  ayuda_menu: [
    'donde esta el menu', 'no encuentro el menu', 'como abro el menu', 'donde estan las opciones', 'como navego por la app', 'como voy a otra pantalla', 'donde estan las demas pantallas',
    'no veo el menu', 'como cambio de pantalla', 'donde esta ajustes', 'donde estan los ajustes', 'como entro a ajustes',
  ],
  ayuda_fecha: [
    'puedo anotar un gasto de ayer', 'como anoto un gasto de otro dia', 'puedo cambiar la fecha de un gasto', 'como pongo otra fecha', 'anote un gasto con la fecha equivocada',
    'puedo cargar un gasto de la semana pasada', 'como cargo un gasto atrasado', 'se pueden cargar gastos viejos', 'me olvide de anotar un gasto', 'como cargo un gasto de hace dias',
  ],
  ayuda_futuro: [
    'puedo anotar un gasto futuro', 'como cargo un gasto que todavia no hice', 'puedo cargar un pago de la semana que viene', 'gasto con fecha futura', 'como programo un pago',
    'puedo anotar algo para el mes que viene', 'puedo cargar pagos futuros', 'se pueden cargar gastos a futuro',
  ],
  ayuda_formato: [
    'como escribo los centavos', 'uso punto o coma', 'como pongo los decimales', 'como escribo un monto', 'que formato de numeros uso', 'como pongo 1500 con 50',
    'puedo poner centavos', 'se escribe con punto o con coma', 'como escribo mil pesos', 'como cargo un monto con decimales',
  ],
  ayuda_borrar_cuenta: [
    'como borro una cuenta', 'no me deja borrar una cuenta', 'como elimino una cuenta', 'quiero eliminar una cuenta', 'por que no puedo borrar una cuenta', 'como saco una cuenta',
    'no puedo eliminar la cuenta', 'borrar cuenta de banco', 'como cambio el nombre de una cuenta', 'como edito una cuenta', 'puedo renombrar una cuenta',
  ],
  ayuda_baja: [
    'como borro mi usuario', 'quiero eliminar mi cuenta de usuario', 'como me doy de baja', 'quiero borrar todos mis datos', 'como elimino mi perfil', 'quiero darme de baja',
    'como borro mi cuenta de teconomy', 'quiero que borren mis datos', 'como cierro mi cuenta para siempre', 'eliminar mi usuario', 'borrar mi perfil',
  ],
  ayuda_aproximado: [
    'por que dice aproximado', 'por que el restante es aproximado', 'como calcula cuanto me queda', 'por que no me da el numero exacto', 'como se calcula lo que me queda',
    'por que me muestra un numero redondeado', 'por que dice unos', 'que significa aproximado', 'por que el margen',
  ],
  ayuda_ahorrar: [
    'como ahorro mas', 'como puedo ahorrar', 'tips para ahorrar', 'quiero ahorrar', 'como gasto menos', 'como hago para gastar menos', 'consejos para ahorrar', 'como mejoro mis finanzas',
    'como organizo mi plata', 'como me organizo con la plata', 'como controlo mis gastos', 'como controlar mis gastos', 'quiero gastar menos',
    'como administro mi plata', 'ayudame a ahorrar',
  ],
  fuera_alcance: [
    'en que invierto', 'me conviene comprar dolares', 'donde invierto mi plata', 'que me recomendas comprar', 'conviene el plazo fijo', 'me conviene sacar un prestamo',
    'que accion compro', 'es buen momento para comprar dolares', 'me conviene invertir en cripto', 'a que banco me paso', 'que tarjeta me conviene', 'me conviene pagar en cuotas',
    'que hago con mis ahorros', 'deberia comprar un auto', 'puedo comprarme un celular nuevo', 'me alcanza para comprar un auto', 'conviene alquilar o comprar',
  ],
  dia_mas: [
    'que dia gaste mas', 'cual fue el dia que mas gaste', 'que dia de la semana gasto mas', 'en que dia gaste mas plata', 'dia con mas gastos', 'que dia gasto mas',
  ],
}

const todas = Object.entries(CORPUS).flatMap(([id, frases]) => frases.map((f) => [f, id] as const))

describe('asistente: corpus de frases reales', () => {
  it('tiene muchas frases', () => {
    expect(todas.length).toBeGreaterThan(600)
  })

  const fallas: string[] = []
  for (const [frase, id] of todas) {
    const r = buscarPregunta(frase)
    const validas = id.split('|')
    if (!r.pregunta || !validas.includes(r.pregunta.id)) fallas.push(`${frase}  →  ${r.pregunta?.id ?? '(nada)'}  [esperaba ${id}]`)
  }

  it('entiende todas las frases', () => {
    expect(fallas.join('\n')).toBe('')
  })
})
