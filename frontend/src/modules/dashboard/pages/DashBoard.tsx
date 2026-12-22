//import AdminDashboard from '../DashboardRouter/AdminDashboard';
import { lazy } from 'react'
import { env } from '@/config/env'
import PreviewScreen from '@/components/shared/PreviewScreen'
import HomeDashboard from './HomeDashboard'

// The figures on this dashboard have no backend yet
const TenantAdminDashBoard = lazy(() => import('./DashboardRouter/TenantAdminDashBoard'))

function DashBoard() {

  if (!env.useMocks) return <HomeDashboard />

  return (
    <PreviewScreen title="Dashboard">
      <TenantAdminDashBoard />
    </PreviewScreen>
  )


  ///Don't delete future use

  //   const user = localStorage.getItem('user') || {} 
  // switch(user.role){
  //   case 'SUPER_ADMIN':
  //   return <AdminDashboard/>

  //   case 'TENANT_ADMIN':
  //       return <TenantAdminDashBoard/>

  //       case 'STORE_MAnager':
  //       return <TenantAdminDashBoard />


  //         default:
  //     return (
  //       <div className="rounded-xl bg-white p-6 shadow-sm">
  //         <h1 className="text-xl font-semibold text-red-600">
  //           Unauthorized Dashboard
  //         </h1>
  //       </div>
  //     );
//  }
}

export default DashBoard
