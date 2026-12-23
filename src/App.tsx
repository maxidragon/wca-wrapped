import { useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { StartPage } from './screens/StartPage.tsx'
import { YearPage } from './screens/YearPage.tsx'

export function App() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <Routes>
      <Route path="/:personId/:year?" element={<YearPage />} />
      <Route path="*" element={<StartPage />} />
    </Routes>
  )
}
