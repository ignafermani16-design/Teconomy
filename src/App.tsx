import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './shared/Layout'
import LoginPage from './features/auth/LoginPage'
import RutaProtegida from './features/auth/RutaProtegida'
import CuentasPage from './features/cuentas/CuentasPage'
import InicioPage from './features/inicio/InicioPage'
import IngresosPage from './features/ingresos/IngresosPage'
import GastosPage from './features/gastos/GastosPage'
import PresupuestosPage from './features/presupuestos/PresupuestosPage'
import RecurrentesPage from './features/recurrentes/RecurrentesPage'
import RestablecerPage from './features/auth/RestablecerPage'
import TransferenciasPage from './features/transferencias/TransferenciasPage'
import ReportesPage from './features/reportes/ReportesPage'
import AsistentePage from './features/asistente/AsistentePage'
// El importador (y sus lectores de Excel, PDF y fotos) se descarga recién cuando alguien lo abre
const ImportarPage = lazy(() => import('./features/importar/ImportarPage'))
import ActualizarApp from './shared/ActualizarApp'

export default function App() {
  return (
    <>
    <ActualizarApp />
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/restablecer" element={<RestablecerPage />} />

      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/inicio" replace />} />
          <Route path="inicio" element={<InicioPage />} />
          <Route path="cuentas" element={<CuentasPage />} />
          <Route path="transferencias" element={<TransferenciasPage />} />
          <Route path="ingresos" element={<IngresosPage />} />
          <Route path="gastos" element={<GastosPage />} />
          <Route path="recurrentes" element={<RecurrentesPage />} />
          <Route path="presupuestos" element={<PresupuestosPage />} />
          <Route path="reportes" element={<ReportesPage />} />
          <Route path="importar" element={<Suspense fallback={null}><ImportarPage /></Suspense>} />
          <Route path="asistente" element={<AsistentePage />} />
        </Route>
      </Route>
    </Routes>
    </>
  )
}
